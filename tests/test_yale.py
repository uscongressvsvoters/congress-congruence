"""Tests for the Yale Climate Opinion Maps reader, on a made-up workbook laid out like YPCCC's.

The figures here are invented: YPCCC's data may not be redistributed, so none of it is in this
repository (config/yale_2025_items.yaml says where the real file goes on the server).
"""

import os

import pytest

from congress_congruence import opinion
from congress_congruence.ingest import ces, yale

COLUMNS = ["fundrenewables", "rebates", "drillfossilfuel", "drillanwr"]


def workbook(path, states=None, extra_sheet=True):
    """A workbook with YPCCC's layout: README, YCOM9_<year> (one row per area) and the long-format
    YCOM_2010_<year> sheet the reader must ignore."""
    import openpyxl
    wb = openpyxl.Workbook()
    wb.active.title = "README"
    ws = wb.create_sheet("YCOM9_2025")
    ws.append(["GeoType", "GeoID", "GeoName", "Population"] + [c + s for c in COLUMNS for s in ("", "Oppose")])
    ws.append(["national", "9999", "US", 1] + [60, 40] * 4)
    fips = {st: f for f, st in ces.STATE_FIPS.items()}
    for st in states or [s for s in fips if s != "DC"]:
        ws.append(["state", f"{fips[st]:02d}", st, 1] + [70, 30, 55, 45, 48, 52, 20, 60])
    ws.append(["state", "11", "District of Columbia", 1] + [80, 20] * 4)
    ws.append(["cd", "0200", "Congressional District (At Large) (119th Congress), Alaska", 1] + [51, 49] * 4)
    ws.append(["cd", "1901", "Congressional District 1 (119th Congress), Iowa", 1] + [70, 30] * 4)
    ws.append(["cd", "1999", "Not a seat", 1] + [70, 30] * 4)
    ws.append(["cd", "1198", "Delegate District (At Large) (119th Congress), District of Columbia", 1] + [90, 10] * 4)
    ws.append(["county", "01001", "Autauga County", 1] + [50, 50] * 4)
    if extra_sheet:
        wb.create_sheet("YCOM_2010_2025").append(["GeoID", "GeoName", "GeoType", "Variable", "x2025"])
    wb.save(path)
    return path


def test_areas_from_geo_ids():
    assert yale.area_of("state", "01") == ("AL", None)
    assert yale.area_of("cd", "0200") == ("AK", 0)           # at-large seat
    assert yale.area_of("cd", "4812") == ("TX", 12)
    assert yale.area_of("state", "11") is None               # DC: no senators
    assert yale.area_of("cd", "1198") is None                # DC's delegate
    assert yale.area_of("county", "01001") is None
    assert yale.area_of("national", "9999") is None


def test_estimate_uses_the_stated_margin_at_the_90_percent_level():
    a = yale.estimate(60, 40, 9, "IA", 1)
    assert a.support == pytest.approx(0.60)
    half = 0.09 * opinion.Z90 / 1.96
    assert (a.low, a.high) == (pytest.approx(0.60 - half), pytest.approx(0.60 + half))
    assert a.majority == "support"                           # 60% +/- ~7.6 points at 90%: still above 50
    assert yale.estimate(55, 45, 9, "IA", 1).majority == "too_close"   # 55% +/- ~7.6 points crosses 50
    assert yale.estimate(70, 30, 7, "IA", None).majority == "support"
    assert a.respondents == 0                                # modelled: nobody counted in the area
    # Undecided people aren't in the share: 54 / (54 + 36) = 60%.
    assert yale.estimate(54, 36, 7, "IA", None).support == pytest.approx(0.60)


def test_reads_the_one_row_per_area_sheet_and_skips_the_long_one(tmp_path):
    rows = yale.read_rows(workbook(tmp_path / "y.xlsx"), 2025)
    assert rows[0]["GeoType"] == "national" and "fundrenewablesOppose" in rows[0]
    with pytest.raises(FileNotFoundError):
        yale.read_rows(tmp_path / "missing.xlsx", 2025)


def test_area_estimates_cover_states_and_seats_only(tmp_path):
    cfg = yale.load_config(2025)
    rows = yale.read_rows(workbook(tmp_path / "y.xlsx"), 2025)
    est = yale.area_estimates(rows, cfg, {"AK": [0], "IA": [1, 2, 3, 4]})
    areas = {(a.state, a.district) for _, a in est}
    assert len({st for st, d in areas if d is None}) == 50
    assert ("AK", 0) in areas and ("IA", 1) in areas
    assert ("IA", 99) not in areas and not any(st == "DC" for st, _ in areas)
    by = {(v, a.state, a.district): a for v, a in est}
    assert by[("drillanwr", "AL", None)].support == pytest.approx(0.25)   # 20 / (20 + 60)
    half_state = 0.07 * opinion.Z90 / 1.96 / 0.80
    assert by[("drillanwr", "AL", None)].high == pytest.approx(0.25 + half_state)
    assert by[("fundrenewables", "IA", 1)].high - by[("fundrenewables", "IA", 1)].support == pytest.approx(
        0.09 * opinion.Z90 / 1.96)                           # districts use the wider margin


def test_missing_states_or_columns_are_refused(tmp_path):
    cfg = yale.load_config(2025)
    rows = yale.read_rows(workbook(tmp_path / "few.xlsx", states=["AL", "AK"]), 2025)
    with pytest.raises(ValueError, match="50 states"):
        yale.area_estimates(rows, cfg, {})
    bad = {**cfg, "items": {"x": {"column": "nosuchcolumn", "question": "q", "match": "related"}}}
    with pytest.raises(ValueError, match="nosuchcolumn"):
        yale.area_estimates(yale.read_rows(workbook(tmp_path / "y.xlsx"), 2025), bad, {})


def test_items_file_keeps_to_the_permission():
    cfg = yale.load_config(2025)
    src = cfg["source"]
    assert src["area_table"] is False
    assert src["credit"]["line"] == ("Source: Yale Climate Opinion Maps 2025, "
                                     "Yale Program on Climate Change Communication")
    assert src["credit"]["legend"] == ("The YPCCC bears no responsibility for the analyses or "
                                       "interpretations of the data presented here.")
    assert any("nclimate2583" in c for c in src["credit"]["citations"])
    assert any("124046" in c for c in src["credit"]["citations"])
    assert set(cfg["items"]) == set(COLUMNS)
    for item in cfg["items"].values():
        assert item["match"] == "related"
        for rule in item["votes"].values():
            assert rule["roll_call"] and rule["expect"]


def test_a_same_match_is_refused(monkeypatch, tmp_path):
    import yaml
    cfg = yale.load_config(2025)
    cfg["items"]["rebates"]["match"] = "same"
    path = tmp_path / "config" / "yale_2025_items.yaml"
    path.parent.mkdir()
    path.write_text(yaml.safe_dump(cfg))
    monkeypatch.setattr(yale.config, "PROJECT_ROOT", tmp_path)
    with pytest.raises(ValueError, match="related"):
        yale.load_config(2025)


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
            cur.execute("insert into core.member (bioguide_id, first_name, last_name) values ('A000001', 'T', 'Rep')")
            cur.execute("""insert into core.term (bioguide_id, chamber, state, district, party, start_date, end_date)
                           values ('A000001', 'house', 'IA', 1, 'Republican', '2025-01-03', '2027-01-03')""")
            cur.execute("""insert into core.roll_call (roll_call_id, chamber, congress, session, roll_number,
                           vote_date, question, result, yea_total, nay_total, source)
                           values ('h-119-1-236', 'house', 119, 1, 236, '2025-09-04', 'On Agreeing to the Amendment',
                                   'Failed', 127, 297, 'house_clerk')""")
            cur.execute("insert into core.member_vote (roll_call_id, bioguide_id, position, raw_position) "
                        "values ('h-119-1-236', 'A000001', 'nay', 'nay')")
        c.commit()
        yield c


def test_load_credit_and_member_page_only_figures(conn, monkeypatch, tmp_path):
    from fastapi.testclient import TestClient

    from congress_congruence.api import app as api
    cfg = yale.load_config(2025)
    cfg["items"] = {"fundrenewables": cfg["items"]["fundrenewables"]}
    monkeypatch.setattr(yale, "load_config", lambda year: cfg)
    monkeypatch.setattr(yale, "workbook_path", lambda year: workbook(tmp_path / "y.xlsx"))
    result = yale.load(conn, 2025)
    assert result["votes_linked"] == 1 and result["area_rows"] == 51        # 50 states + IA-1

    monkeypatch.setenv("API_DATABASE_URL", os.environ["TEST_DATABASE_URL"])
    with TestClient(api.app) as client:
        mine = client.get("/v1/members/A000001/opinion").json()
        detail = client.get("/v1/surveyed/detail", params={"survey": "YCOM 2025", "item": "fundrenewables"}).json()
        sources = client.get("/v1/surveys").json()["surveys"]
        state = client.get("/v1/states/IA").json()
    item = mine["items"][0]
    # On the member's page: the figure, the credit, related (never scored), no sample size.
    assert item["constituents"]["support_pct"] == 70.0 and item["match"] == "related"
    assert item["credit"]["url"].startswith("https://climatecommunication.yale.edu/")
    assert mine["summary"]["related_votes"] == 1 and mine["summary"]["clear_majority"] == 0
    assert mine["samples"] == []
    # On the question's page: the card carries the credit, but no area's figure is listed.
    assert detail["source"]["credit"]["legend"].startswith("The YPCCC bears no responsibility")
    assert detail["source"]["area_table"] is False
    member = detail["votes"][0]["member_votes"][0]
    assert member["area"] == {"on_member_page": True, "majority": "support"}
    assert sources[0]["credit"]["citations"]
    assert state["opinion"][0]["source"]["credit"]["line"].startswith("Source: Yale Climate Opinion Maps")


def test_static_pages_show_the_credit_once_with_legend_and_citations():
    import importlib.util
    from pathlib import Path
    path = Path(__file__).resolve().parents[1] / "scripts" / "build_profiles.py"
    spec = importlib.util.spec_from_file_location("build_profiles_yale", path)
    bp = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(bp)
    credit = yale.load_config(2025)["source"]["credit"]
    assert bp.credit_link(credit).startswith('<a href="https://climatecommunication.yale.edu/')
    assert bp.credit_link(None) == ""
    notes = bp.credit_notes([credit, None, credit])
    assert notes.count('class="meta credit"') == 1
    assert "bears no responsibility" in notes and "nclimate2583" in notes and "124046" in notes
