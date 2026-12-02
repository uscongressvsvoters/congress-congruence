"""Yale Climate Opinion Maps (Yale Program on Climate Change Communication), from YPCCC's workbook.

    python -m congress_congruence.ingest.yale link 2025   # which roll call answers each item
    python -m congress_congruence.ingest.yale load 2025   # link + store each state's and district's estimate

YPCCC publishes model-based estimates, not respondent data: the share of adults in each state and
congressional district who support a policy, from its national surveys combined with Census,
political and other data (Howe et al. 2015). Used under YPCCC's written permission of Dec 1, 2026,
with conditions recorded in docs/DATA_SOURCES.md (section 8) and config/yale_<year>_items.yaml.

The workbook is not in this repository (YPCCC's terms don't allow redistributing it). After signing
up on YPCCC's download page, put the file it sends at RAW_DATA_DIR/yale/YCOM_<year>_publicdata.xlsx.
Its YCOM*_<year> sheet has one row per area (GeoType national/state/county/cbsa/cd, GeoID, GeoName)
and, per question, a support column and a "<column>Oppose" column, in percent.

How a row becomes an estimate (each area's own figure; nothing is pooled or combined):
  support = Support / (Support + Oppose)       (adults who took a side)
  range   = support +/- MOE * (Z90 / 1.96) / (Support + Oppose)
where MOE is YPCCC's stated margin of error, 7 points for states and 9 for districts (their README:
"plus or minus seven to nine percentage points depending on the geographic layer"), read as a 95%
margin and converted to the 90% level used for every other source.

GeoIDs: a state is its 2-digit FIPS code; a district is the state's FIPS code then the 2-digit
district number (00 for an at-large seat), as drawn for the 119th Congress. DC (no voting seat, no
senators) is left out, as for every other source.
"""

import logging
import re
import sys
from pathlib import Path

from .. import config, opinion
from . import ces

log = logging.getLogger(__name__)

METHOD = "published-model-estimates-v1"


def load_config(year: int) -> dict:
    import yaml
    path = config.PROJECT_ROOT / "config" / f"yale_{year}_items.yaml"
    if not path.exists():
        raise FileNotFoundError(f"No item list for {year}: create {path}")
    cfg = yaml.safe_load(path.read_text())
    for var, item in cfg["items"].items():
        if item.get("match", "same") != "related" or any(
                r.get("match", "related") != "related" for r in item.get("votes", {}).values()):
            raise ValueError(f"{var}: every Yale comparison must be `related` (the permission's terms)")
    return cfg


def workbook_path(year: int) -> Path:
    return config.raw_data_dir() / "yale" / f"YCOM_{year}_publicdata.xlsx"


def read_rows(path: Path, year: int) -> list[dict]:
    """Every row of the workbook's YCOM*_<year> sheet, as {column: value}."""
    import openpyxl
    if not path.exists():
        raise FileNotFoundError(
            f"No workbook at {path}. Download it from YPCCC (see config/yale_{year}_items.yaml) and copy it there.")
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    try:
        # e.g. YCOM9_2025 (one row per area); not YCOM_2010_2025 (every year, one row per area and question)
        names = [n for n in wb.sheetnames if re.fullmatch(rf"YCOM\d*_{year}", n.strip(), re.I)]
        if len(names) != 1:
            raise ValueError(f"Expected one sheet named YCOM*_{year} in {path.name}, found {names or wb.sheetnames}")
        rows = wb[names[0]].iter_rows(values_only=True)
        header = [str(h).strip() if h is not None else "" for h in next(rows)]
        return [dict(zip(header, r)) for r in rows if r and r[0] is not None]
    finally:
        wb.close()


def area_of(geo_type: str, geo_id) -> tuple[str, int | None] | None:
    """(state, district) for a state or district row; None for anything else (national, county, DC...)."""
    gid = str(geo_id).strip()
    if geo_type == "state" and len(gid) == 2 and gid.isdigit():
        st = ces.STATE_FIPS.get(int(gid))
        return (st, None) if st and st != "DC" else None
    if geo_type == "cd" and len(gid) == 4 and gid.isdigit():
        st = ces.STATE_FIPS.get(int(gid[:2]))
        return (st, int(gid[2:])) if st and st != "DC" else None
    return None


def estimate(support_pct: float, oppose_pct: float, moe_pts: float, state: str, district: int | None) -> opinion.Area:
    answered = (support_pct + oppose_pct) / 100
    if answered <= 0:
        raise ValueError(f"{state}-{district}: no support or oppose share")
    support = (support_pct / 100) / answered
    half = (moe_pts / 100) * (opinion.Z90 / 1.96) / answered
    # Modelled estimates: no respondents in the area to count, so respondents and effective_n are 0
    # (pages don't show a sample size for this source).
    return opinion.Area(state=state, district=district, respondents=0, effective_n=0.0,
                        raw_support=support, support=support,
                        low=max(0.0, support - half), high=min(1.0, support + half))


def area_estimates(rows: list[dict], cfg: dict, seats: dict[str, list[int]]) -> list[tuple[str, opinion.Area]]:
    """(item, estimate) for every state, and every district that is a voting House seat."""
    moe = cfg.get("margin_of_error") or {}
    if not moe.get("state") or not moe.get("district"):
        raise ValueError("margin_of_error needs state and district (YPCCC's README gives 7 to 9 points)")
    missing = [f"{c}{s}" for c in (i["column"] for i in cfg["items"].values()) for s in ("", "Oppose")
               if rows and f"{c}{s}" not in rows[0]]
    if missing:
        raise ValueError(f"Columns not in the workbook: {missing}")
    out, seen = [], set()
    for r in rows:
        where = area_of(str(r.get("GeoType") or "").strip(), r.get("GeoID"))
        if not where:
            continue
        st, d = where
        if d is not None and d not in seats.get(st, []):
            log.warning("Skipping %s-%s: not a voting House seat", st, d)
            continue
        for var, item in cfg["items"].items():
            s, o = r.get(item["column"]), r.get(f"{item['column']}Oppose")
            if s is None or o is None:
                continue
            out.append((var, estimate(float(s), float(o), moe["district" if d is not None else "state"], st, d)))
            seen.add((st, d))
    states = {st for st, d in seen if d is None}
    if len(states) != 50:
        raise ValueError(f"Expected all 50 states, found {len(states)}")
    return out


def load(conn, year: int) -> dict:
    cfg = load_config(year)
    rows = read_rows(workbook_path(year), year)
    seats = ces.house_seats(conn, year)
    estimates = area_estimates(rows, cfg, seats)
    links = ces.link(conn, year, cfg)
    conn.commit()     # close the lookups' transaction so the block below is a real transaction
    survey, src = cfg["survey"], cfg["source"]
    url = (src.get("credit") or {}).get("url") or src.get("about_url")
    counts = {"support": 0, "oppose": 0, "too_close": 0}
    with conn.transaction(), conn.cursor() as cur:
        ces.save_items(cur, survey, src, None, [(v, cfg["items"][v], cfg["items"][v]["column"]) for v in cfg["items"]],
                       links)
        for var, a in estimates:
            cur.execute(
                """insert into core.opinion_estimate (survey, variable, state, district, respondents, effective_n,
                       raw_support, support, support_low, support_high, majority, method, source_url)
                   values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
                (survey, var, a.state, a.district, a.respondents, a.effective_n, a.raw_support, a.support,
                 a.low, a.high, a.majority, METHOD, url))
            counts[a.majority] += 1
    return {"items": len(cfg["items"]), "votes_linked": len(links), "area_rows": len(estimates), "calls": counts}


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
            ces.link(conn, year, load_config(year))
        else:
            print(record_run(conn, f"yale_{year}", lambda: load(conn, year)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
