"""Tests for the AP VoteCast reader, on a made-up file laid out like AP-NORC's public use CSV.

The answers here are invented: NORC's terms don't allow redistributing the data, so none of it is in
this repository (config/votecast_2024_items.yaml says where the real file goes on the server).
"""

import csv
import os
import zipfile

import pytest

from congress_congruence.ingest import ces, votecast

NAMES = {"AL": "Alabama", "IA": "Iowa", "RI": "Rhode Island"}
HEADER = ["SU_ID", "FINALVOTE_STATE_WEIGHT", "P_STATE", "STUDDEBT", "ISRAELAID", "TARIFFS", "PRESVOTE"]
FAVOR, OPPOSE = "(2) Somewhat favor", "(4) Strongly oppose"
DONT_KNOW = "(99) DON'T KNOW/SKIPPED ON WEB/REFUSED (VOL)"


def states():
    return sorted(st for st in ces.STATE_FIPS.values() if st != "DC")


def rows(only=None):
    """Ten answers per state: 7 favor and 3 oppose on every question (IA: 2 favor, 8 oppose), plus a
    don't know, a person not asked, a zero weight and a DC row, none of which may count."""
    out, i = [], 0
    for st in only or states():
        fav = 2 if st == "IA" else 7
        for k in range(10):
            ans = FAVOR if k < fav else OPPOSE
            i += 1
            out.append([i, 1.0, f"({st}) {NAMES.get(st, st)}", ans, ans, ans, "(1) Harris"])
        out.append([i + 1, 1.0, f"({st}) x", DONT_KNOW, DONT_KNOW, DONT_KNOW, ""])
        out.append([i + 2, 1.0, f"({st}) x", "", "", "", ""])
        out.append([i + 3, 0.0, f"({st}) x", FAVOR, FAVOR, FAVOR, ""])
        i += 3
    out.append([i + 1, 1.0, "(DC) District of Columbia", FAVOR, FAVOR, FAVOR, ""])
    return out


def write_csv(path, only=None):
    with open(path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(HEADER)
        w.writerows(rows(only))
    return path


def test_answers_and_states():
    assert votecast.side("(1) Strongly favor") == 1 and votecast.side("(2) Somewhat favor") == 1
    assert votecast.side("(3) Somewhat oppose") == 0 and votecast.side(OPPOSE) == 0
    assert votecast.side(DONT_KNOW) is None and votecast.side(float("nan")) is None
    assert votecast.state_code("(RI) Rhode Island") == "RI"
    assert votecast.state_code("(DC) District of Columbia") is None and votecast.state_code(None) is None


def test_items_file_keeps_to_the_permission():
    cfg = votecast.load_config(2024)
    src = cfg["source"]
    assert src["credit"]["line"] == "AP VoteCast conducted by NORC at the University of Chicago. 2024 General Election."
    assert src["credit"]["url"] == "https://apnorc.org/projects/ap-votecast-2024-general-election/"
    assert src["area_table"] is False and src["asked"] == "registered_voters"
    assert set(cfg["items"]) == {"studdebt", "israelaid", "tariffs"}          # Ukraine left out
    for item in cfg["items"].values():
        assert item["match"] == "related" and list(item["votes"]) == ["senate"]
        rule = item["votes"]["senate"]
        assert rule["roll_call"] and rule["expect"] and rule["support_side"] == "nay"


def test_a_house_vote_is_refused(monkeypatch, tmp_path):
    import yaml
    cfg = votecast.load_config(2024)
    cfg["items"]["tariffs"]["votes"]["house"] = {"roll_call": "h-119-1-1"}
    path = tmp_path / "config" / "votecast_2024_items.yaml"
    path.parent.mkdir()
    path.write_text(yaml.safe_dump(cfg))
    monkeypatch.setattr(votecast.config, "PROJECT_ROOT", tmp_path)
    with pytest.raises(ValueError, match="Senate votes only"):
        votecast.load_config(2024)


def test_reads_the_csv_or_the_zip_and_never_downloads(tmp_path, monkeypatch):
    monkeypatch.setattr(votecast, "raw_dir", lambda: tmp_path)
    with pytest.raises(FileNotFoundError, match="never downloads"):
        votecast.data_file(2024)
    csv_path = write_csv(tmp_path / "inside.csv")
    with zipfile.ZipFile(tmp_path / "AP_VOTECAST_2024_GENERAL.zip", "w") as z:
        z.write(csv_path, "AP_VOTECAST_2024_GENERAL.csv")
    csv_path.unlink()
    path = votecast.data_file(2024)
    assert path.suffix == ".zip"
    df = votecast.read_data(path, ["P_STATE", "FINALVOTE_STATE_WEIGHT", "STUDDEBT"])
    assert list(df.columns) == ["FINALVOTE_STATE_WEIGHT", "P_STATE", "STUDDEBT"]       # only what's needed
    with pytest.raises(ValueError, match="NOSUCH"):
        votecast.read_data(path, ["P_STATE", "NOSUCH"])


def test_state_estimates_pool_toward_the_nation(tmp_path):
    cfg = votecast.load_config(2024)
    df = votecast.read_data(write_csv(tmp_path / "v.csv"), ["P_STATE", "FINALVOTE_STATE_WEIGHT", "STUDDEBT",
                                                             "ISRAELAID", "TARIFFS"])
    est = votecast.state_estimates(df, cfg)
    assert len(est) == 150                                                   # 3 items x 50 states, no DC
    by = {(v, a.state): a for v, a in est}
    al, ia = by[("studdebt", "AL")], by[("studdebt", "IA")]
    assert al.district is None and al.respondents == 10                      # don't know, not asked, 0 weight out
    assert al.raw_support == pytest.approx(0.7) and ia.raw_support == pytest.approx(0.2)
    assert ia.raw_support < ia.support < 0.7                                 # pulled toward the nation


def test_a_missing_state_is_refused(tmp_path):
    cfg = votecast.load_config(2024)
    df = votecast.read_data(write_csv(tmp_path / "few.csv", only=["AL", "IA"]),
                            ["P_STATE", "FINALVOTE_STATE_WEIGHT", "STUDDEBT", "ISRAELAID", "TARIFFS"])
    with pytest.raises(ValueError, match="all 50 states"):
        votecast.state_estimates(df, cfg)


# ---------------------------------------------------------------- loading, through the API

@pytest.fixture
def conn():
    from congress_congruence import db
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        pytest.skip("TEST_DATABASE_URL not set")
    with db.connect(url) as c:
        with c.cursor() as cur:
            cur.execute("drop schema if exists core, history cascade")
        c.commit()
        db.migrate(c)
        with c.cursor() as cur:
            cur.execute("insert into core.member (bioguide_id, first_name, last_name) values ('S000001', 'T', 'Sen')")
            cur.execute("""insert into core.term (bioguide_id, chamber, state, district, party, start_date, end_date)
                           values ('S000001', 'senate', 'IA', null, 'Republican', '2021-01-03', '2027-01-03')""")
            cur.execute("""insert into core.roll_call (roll_call_id, chamber, congress, session, roll_number,
                           vote_date, question, result, yea_total, nay_total, source)
                           values ('s-119-1-225', 'senate', 119, 1, 225, '2025-04-30', 'On the Joint Resolution',
                                   'Joint Resolution Failed', 49, 49, 'senate')""")
            cur.execute("insert into core.member_vote (roll_call_id, bioguide_id, position, raw_position) "
                        "values ('s-119-1-225', 'S000001', 'nay', 'Nay')")
        c.commit()
        yield c


def test_load_credit_and_senator_page_figures(conn, monkeypatch, tmp_path):
    from fastapi.testclient import TestClient

    from congress_congruence.api import app as api
    cfg = votecast.load_config(2024)
    cfg["items"] = {"tariffs": cfg["items"]["tariffs"]}
    monkeypatch.setattr(votecast, "load_config", lambda year: cfg)
    monkeypatch.setattr(votecast, "raw_dir", lambda: tmp_path)
    write_csv(tmp_path / "AP_VOTECAST_2024_GENERAL.csv")
    result = votecast.load(conn, 2024)
    assert result["votes_linked"] == 1 and result["state_rows"] == 50

    monkeypatch.setenv("API_DATABASE_URL", os.environ["TEST_DATABASE_URL"])
    with TestClient(api.app) as client:
        mine = client.get("/v1/members/S000001/opinion").json()
        detail = client.get("/v1/surveyed/detail", params={"survey": "AP VoteCast 2024", "item": "tariffs"}).json()
        state = client.get("/v1/states/IA").json()
    item = mine["items"][0]
    assert item["match"] == "related" and item["credit"]["line"].startswith("AP VoteCast conducted by NORC")
    assert mine["summary"]["related_votes"] == 1 and mine["summary"]["clear_majority"] == 0
    assert detail["source"]["area_table"] is False
    assert detail["votes"][0]["member_votes"][0]["area"]["on_member_page"] is True
    assert state["opinion"][0]["source"]["credit"]["url"].startswith("https://apnorc.org/")
    # Downloads leave this source's figures out: every page's data says so (area_table false).
    assert item["area_table"] is False and mine["surveys"][0]["area_table"] is False
    assert state["opinion"][0]["source"]["area_table"] is False


def test_member_votes_page_through_for_downloads(conn, monkeypatch):
    from fastapi.testclient import TestClient

    from congress_congruence.api import app as api
    with conn.cursor() as cur:
        for n in range(1, 4):
            cur.execute("""insert into core.roll_call (roll_call_id, chamber, congress, session, roll_number, vote_date,
                           question, result, yea_total, nay_total, source)
                           values (%s, 'senate', 119, 1, %s, %s, 'On Passage', 'Passed', 60, 40, 'senate')""",
                        (f"s-119-1-{n}", n, f"2025-02-0{n}"))
            cur.execute("insert into core.member_vote (roll_call_id, bioguide_id, position, raw_position) "
                        "values (%s, 'S000001', 'yea', 'Yea')", (f"s-119-1-{n}",))
    conn.commit()
    monkeypatch.setenv("API_DATABASE_URL", os.environ["TEST_DATABASE_URL"])
    with TestClient(api.app) as client:
        first = client.get("/v1/members/S000001/votes?limit=2").json()["votes"]
        rest = client.get("/v1/members/S000001/votes?limit=2&offset=2").json()["votes"]
    ids = [v["roll_call_id"] for v in first + rest]
    assert len(ids) == 4 and len(set(ids)) == 4                 # the tariff vote and three more, no repeats
