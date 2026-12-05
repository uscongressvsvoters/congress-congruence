"""AP VoteCast (conducted by NORC at the University of Chicago), from AP-NORC's public use file.

    python -m congress_congruence.ingest.votecast link 2024   # which roll call answers each item
    python -m congress_congruence.ingest.votecast load 2024   # link + estimate each state's opinion

AP VoteCast surveys registered voters in all 50 states in the days before and on Election Day. Used
under AP-NORC's written permission of Dec 5, 2026 (Jennifer Benz, AP-NORC Center), with the
conditions in docs/DATA_SOURCES.md (section 8) and config/votecast_<year>_items.yaml.

The file is not in this repository and is never downloaded by this code: NORC's terms don't allow
redistributing it (they name GitHub) or downloading it automatically. Download the public use ZIP by
hand from AP-NORC's page and copy it to RAW_DATA_DIR/votecast/AP_VOTECAST_<year>_GENERAL.zip (or the
CSV inside it, AP_VOTECAST_<year>_GENERAL.csv, to the same folder).

The CSV has one row per respondent. Answers are text with the code in brackets: "(1) Strongly
favor", "(2) Somewhat favor", "(3) Somewhat oppose", "(4) Strongly oppose", "(99) DON'T KNOW...";
a question not put to a respondent is empty (the policy questions went to about a quarter of the
sample). Favor = support; don't know and not asked are left out, as for every survey. P_STATE is
"(TX) Texas". Weights: the item file's weight_column (FINALVOTE_STATE_WEIGHT, the state weights
after the vote count).

States only: VoteCast has no congressional district, so its items are compared with senators'
votes, and each state's figure is pulled toward the national one as for every other survey
(opinion.estimate with no districts).
"""

import json
import logging
import re
import sys
import zipfile
from pathlib import Path

from .. import config, opinion
from . import ces

log = logging.getLogger(__name__)

STATE_RE = re.compile(r"^\(([A-Z]{2})\)")
ANSWER_RE = re.compile(r"^\((\d+)\)\s*(.*)$")


def load_config(year: int) -> dict:
    import yaml
    path = config.PROJECT_ROOT / "config" / f"votecast_{year}_items.yaml"
    if not path.exists():
        raise FileNotFoundError(f"No item list for {year}: create {path}")
    cfg = yaml.safe_load(path.read_text())
    for var, item in cfg["items"].items():
        if "house" in (item.get("votes") or {}):
            raise ValueError(f"{var}: VoteCast has no districts, so it's compared with Senate votes only")
    return cfg


def raw_dir() -> Path:
    return config.raw_data_dir() / "votecast"


def data_file(year: int) -> Path:
    """The CSV if it's been unpacked, else the ZIP AP-NORC publishes."""
    folder = raw_dir()
    for name in (f"AP_VOTECAST_{year}_GENERAL.csv", f"AP_VOTECAST_{year}_GENERAL.zip"):
        if (folder / name).exists():
            return folder / name
    raise FileNotFoundError(
        f"No AP_VOTECAST_{year}_GENERAL.zip or .csv in {folder}. Download it by hand from AP-NORC "
        f"(see config/votecast_{year}_items.yaml) and copy it there; this code never downloads it.")


def read_data(path: Path, columns: list[str]):
    """The columns asked for, from the CSV or the CSV inside the ZIP."""
    import pandas as pd
    wanted = set(columns)
    if path.suffix.lower() == ".zip":
        with zipfile.ZipFile(path) as z:
            csvs = [n for n in z.namelist() if n.lower().endswith(".csv") and not n.startswith("__MACOSX")]
            if len(csvs) != 1:
                raise ValueError(f"Expected one CSV in {path.name}, found {csvs}")
            with z.open(csvs[0]) as f:
                df = pd.read_csv(f, usecols=lambda c: c in wanted, low_memory=False)
    else:
        df = pd.read_csv(path, usecols=lambda c: c in wanted, low_memory=False)
    missing = sorted(wanted - set(df.columns))
    if missing:
        raise ValueError(f"Columns not in {path.name}: {missing}; check the item file against the codebook")
    return df


def state_code(value) -> str | None:
    """'(TX) Texas' -> 'TX'. DC and anything unreadable -> None."""
    if not isinstance(value, str):
        return None
    m = STATE_RE.match(value.strip())
    st = m.group(1) if m else None
    return st if st in ces.STATE_FIPS.values() and st != "DC" else None


def side(answer) -> int | None:
    """'(1) Strongly favor' / '(2) Somewhat favor' -> 1; '(3) Somewhat oppose' / '(4) Strongly
    oppose' -> 0; don't know, refused or not asked -> None. Read from the label's words, so a
    reordered code can't flip a side."""
    if not isinstance(answer, str):
        return None
    m = ANSWER_RE.match(answer.strip())
    words = (m.group(2) if m else answer).strip().lower()
    if words.endswith("oppose"):
        return 0
    if words.endswith("favor"):
        return 1
    return None


def responses(df, column: str, cfg: dict) -> list[tuple]:
    """(state, None, 1/0, weight) for each usable answer to one question."""
    out = []
    for st_raw, ans, w in zip(df[cfg["state_column"]], df[column], df[cfg["weight_column"]]):
        y = side(ans)
        st = state_code(st_raw)
        if y is None or st is None or w is None or w != w or w <= 0:
            continue
        out.append((st, None, y, float(w)))
    return out


def state_estimates(df, cfg: dict) -> list[tuple[str, opinion.Area]]:
    """(item, state estimate) for every item and all 50 states."""
    states = {st: [] for st in ces.STATE_FIPS.values() if st != "DC"}
    out = []
    for var, item in cfg["items"].items():
        resp = responses(df, item.get("column") or var, cfg)
        found = {st for st, *_ in resp}
        if len(found) != 50:
            raise ValueError(f"{var}: expected answers from all 50 states, found {len(found)}")
        areas, _ = opinion.estimate(resp, states)
        out += [(var, a) for a in areas]
    return out


def first_year(congress: int) -> int:
    return 2 * congress + 1787


def link(conn, cfg: dict) -> list[tuple]:
    """The CES linker does the matching (same rules); each vote's own Congress is in its rule."""
    return ces.link(conn, first_year(int(cfg["congress"])), cfg)


def load(conn, year: int) -> dict:
    cfg = load_config(year)
    columns = [cfg["state_column"], cfg["weight_column"]] + [it.get("column") or v for v, it in cfg["items"].items()]
    path = data_file(year)
    df = read_data(path, columns)
    estimates = state_estimates(df, cfg)
    links = link(conn, cfg)
    conn.commit()     # close the lookups' transaction so the block below is a real transaction
    survey, src = cfg["survey"], cfg["source"]
    counts = {"support": 0, "oppose": 0, "too_close": 0}
    with conn.transaction(), conn.cursor() as cur:
        ces.save_items(cur, survey, src, len(df),
                       [(v, it, it.get("column") or v) for v, it in cfg["items"].items()], links)
        for var, a in estimates:
            cur.execute(
                """insert into core.opinion_estimate (survey, variable, state, district, respondents, effective_n,
                       raw_support, support, support_low, support_high, majority, method, source_url)
                   values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
                (survey, var, a.state, a.district, a.respondents, a.effective_n, a.raw_support, a.support,
                 a.low, a.high, a.majority, opinion.METHOD, src["credit"]["url"]))
            counts[a.majority] += 1
    return {"file": path.name, "respondents": len(df), "items": len(cfg["items"]), "votes_linked": len(links),
            "state_rows": len(estimates), "calls": counts}


def main(argv: list[str]) -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    args = argv[1:]
    if len(args) != 2 or args[0] not in ("link", "load") or not args[1].isdigit():
        print(__doc__)
        return 2
    cmd, year = args[0], int(args[1])
    from .. import db
    from .votes import record_run
    with db.connect() as conn:
        if cmd == "link":
            link(conn, load_config(year))
        else:
            print(json.dumps(record_run(conn, f"votecast_{year}", lambda: load(conn, year)), default=str))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
