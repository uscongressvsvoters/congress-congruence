# Data sources and how they are retrieved

This is the reference for a public "About this data" page. For each source, it records
where the data comes from, how it is fetched, every special case found along the way, and
how the panel's figures are calculated. When the handling of a source changes, update this
file in the same commit.

Principles that apply to every source:

- **Public data only.** Nothing about visitors is collected or stored. An address is used
  only to find the member, and any opinions a visitor enters stay in their browser.
- **Originals kept.** Every downloaded file is saved unchanged under `data/raw/` before it is
  read, so results can be rebuilt and checked without downloading again.
- **Checked before stored.** A record that doesn't add up is skipped and logged, never
  loaded half-right.
- **Sources side by side, never blended.** Each survey organization gets its own score line.
- **Only like-for-like comparisons are scored.** A vote is compared with a survey question
  only when both are about the same proposal. Close but different matches are shown,
  labelled "Related vote", and never counted.

---

## 1. Members of Congress

| | |
|---|---|
| Source | [`unitedstates/congress-legislators`](https://github.com/unitedstates/congress-legislators) (public domain, community-maintained) |
| Fetched | `git pull` of the repository, daily at 06:10 UTC (`members` job) |
| Code | `src/congress_congruence/ingest/members.py` |

- **One key per member.** Bioguide ID (the Congress's own biographical directory ID) is the
  master key. Other ID systems are translated through `core.member_external_id`:
  - Senate vote files use LIS IDs.
  - Voteview uses ICPSR IDs.
  - FEC candidate IDs (one per office sought) are used only to link each member's page to their
    official campaign finance records at fec.gov. No FEC data is downloaded or shown (DECISIONS 21).
- **Terms.** Each term (chamber, state, district, party, dates) is stored separately. Every
  comparison uses the seat the member held **on the day of the vote**. That matters when
  districts are redrawn or a member moves between chambers.
- **Appointed senators.** The list ends an appointment on the day of the special election
  (e.g. Jon Husted, Ohio, "until Nov 3, 2026"), but an appointee serves until the winner is
  sworn in, weeks later. While the list has no later term in that seat, the loader keeps the
  appointment running to the seat's regular end (Jan 3 of 2025/2027/2029 + 6n for classes 1/2/3)
  and keeps the list's date in `term.listed_end_date`. Once the list adds the successor, the
  next daily refresh uses the list's own date again (sql/009).
- **Party and caucus.** Independents count with the party they caucus with (for "voted with
  party majority"). A party switch in the middle of a term isn't reflected yet.
- **Contact details.** The latest term's `url`, `contact_form`, `phone` and `address` go to
  `core.member_contact`, and `legislators-district-offices.yaml` to `core.member_office`, both
  replaced on every run (sql/016). The API shows them for serving members only. In Nov 2026 every
  current member had a website, phone and address; only 88 (mostly senators) had a contact form.
- **ZIP codes.** `ingest/zip_districts.py` loads the Census relationship file between congressional
  districts and 2020 ZCTAs (`tab20_cd<congress>20_zcta520_natl.txt`, pipe-delimited) into
  `core.zip_district`, keeping each district with at least 1% of a ZCTA's land (or its largest). The
  site build writes it to `members/zip-districts.json(.gz)` and the reader's browser does the lookup.
  A weekly job (`zip-districts`, Mondays) loads the next Congress's file as soon as the Census
  Bureau publishes it; the API serves a Congress's lines from January 3 of its first year.
- **Known gaps.**
  - About 300 members who started in 2020 or later have no ICPSR ID in this dataset; the
    Voteview member file, which lists Bioguide IDs, fills the gap.
  - On the first load, the dataset showed 98 senators and 433 voting House members.

## 2. House votes

| | |
|---|---|
| Source | Office of the Clerk, U.S. House: one XML file per roll call, `clerk.house.gov/evs/<year>/roll<NNN>.xml` |
| Fetched | Every 2 hours at :17 (`house` job). Walks from vote 1 of the current session and fills any gaps. Pauses 1 second between requests and identifies itself with a User-Agent that names this project. |
| Code | `ingest/vote_parsers.py`, `ingest/votes.py` |

- **IDs.** Each vote is stored as `h-<congress>-<session>-<roll>` (e.g. `h-119-1-362`).
- **Validation.** The member rows must add up to the Clerk's published Yea, Nay, Present and
  Not Voting totals. No member may appear twice.
- **Holes in a finished session's list.** Loading stops at the first vote number with no file,
  which is right for the session in progress (the next vote isn't posted yet). But a finished
  session can have a hole: 2007 has no file for vote 1000 and 2020 none for vote 254, and the
  first backfill stopped there, missing 2007's votes 1000–1186 and 2020's 254 onward. For past
  sessions the loader now looks up to 5 numbers ahead before deciding the list has ended, and
  logs the hole. 2007's votes 1000–1186 turned out not to be fetchable from the Clerk's XML address at
  all (four-digit numbers), so they come from Voteview's House file instead
  (`voteview house 110`), which uses the Clerk's roll numbers and never overwrites a vote
  already loaded from the Clerk. Of those 186, 172 loaded; 13 were refused because Voteview's member
  list doesn't add up to its own published totals (by 1–4 votes, e.g. h-110-1-1031), so they're
  left out rather than guessed. They're Nov–Dec 2007 votes; none is linked to a survey question.
- **Vacated votes.** A vote vacated by unanimous consent keeps its roll number, but its file
  lists nobody and every total is zero (e.g. h-114-1-300, June 4, 2015; also h-114-2-44,
  h-113-2-275, h-112-1-484, h-112-2-327). These are noted as vacated and skipped, not loaded and
  not counted as failures.
- **Members missing from the member list.** The first House vote of the 117th Congress (h-117-1-1)
  lists L000555, who isn't in congress-legislators (it lists people who served; a member-elect who
  never took the seat isn't there). Rather than drop the vote, the loader adds such a person to
  `core.member` under the name the Clerk's file prints, with no term, so they're never shown as
  holding a seat. A later member refresh fills in the rest if the list ever includes them. A
  missing member with no name in the file still stops the vote from loading.
- **"Error sanitizing file".** The Clerk's server sometimes returns this text instead of XML.
  The loader retries twice, then treats the vote as not yet published (the end of the list).
  An unrecognized file stops the run cleanly rather than loading bad data.
- **Raw files by session.** Raw files are saved under `<source>/<congress>/<session>/`,
  because roll numbers restart each session. Without this, an early version let one
  session's files overwrite another's, and the House data was reloaded. A changed file
  replaces the stored copy.
- **Schedule.** The Congress and session are worked out from the date (`current`), so the
  schedule needs no edits each January.

## 3. Senate votes

| | |
|---|---|
| Official source | Senate LIS XML, `senate.gov/legislative/LIS/roll_call_votes/...` |
| Sources used | The official files (`senate` job, daily 06:20 UTC), and [Voteview](https://voteview.com) (UCLA) for any vote not yet loaded from them (`senate-voteview` job, daily 06:40 UTC) |
| Code | `ingest/votes.py` (official files), `ingest/voteview.py`; Voteview never overwrites an official row |

- **Official files since Nov 10, 2026.**
  - senate.gov refused downloads from the server (HTTP 403, every request) until the Senate
    webmaster (webmaster@sec.senate.gov) allowed it, Nov 10, 2026.
  - Its bot protection still refuses a server that asks too fast: ~97 files at one a second
    worked, then 403. So the `senate` job waits 6 seconds between files and takes at most 60 per
    run (`SENATE_PAUSE_SECONDS`, `SENATE_MAX_PER_RUN`); a 403 ends that day's run, keeping what
    loaded, and the next run carries on. Until the official files catch up, Voteview fills the rest.
- **Voteview** stays as the fallback, and for earlier Congresses.
  - Voteview lags the official record by days to weeks. When first checked (7 Nov 2026), its
    Senate files were last updated 1 Oct 2026.
- **Same IDs as the official files.** Voteview rows reuse the official session and roll
  number (`s-119-1-77`), so the two never duplicate each other. They are stored with
  `source = 'voteview'`. An official file is never overwritten by Voteview, and an official
  file loaded later replaces the Voteview copy.
- **The President's position is excluded.** Voteview's member file includes the President
  (chamber "President"), whose announced position appears on some Senate roll calls.
  Counting it made 145 votes fail validation, so those rows are dropped.
- **Paired and announced positions.** These aren't in the official tally. They are stored as
  "not voting", and the original wording is kept in `raw_position`. Voteview's published
  totals may or may not include pairs; validation accepts either convention and nothing else.
- **No times.** Voteview has dates but no times of day.
- **Decimal IDs.** The 114th Congress Senate votes file writes ICPSR IDs as `14009.0` while its
  member file writes `14009`, so all 502 votes first failed to match anyone. ID and code columns
  are now read as plain whole numbers. Members whose Voteview row lacks a Bioguide ID are matched
  through the ICPSR IDs in the member list.

## 3b. Earlier Congresses

| | |
|---|---|
| Sources | The same as the current Congress: the House Clerk's files and Voteview's Senate files |
| Loaded by | `python -m congress_congruence.ingest.backfill <first> <last> [house\|senate]`, run by hand, newest Congress first |
| Code | `ingest/backfill.py` (a loop over `votes.sync` and `voteview.run`) |

- **How far back.** The Clerk's XML files start with the 2nd session of the 101st Congress
  (1990), so the House can't go further back from this source. Voteview goes back to 1789 for
  the Senate, but the site only loads what it can also load for the House.
- **Resumable.** House votes already loaded are skipped and Voteview reloads are idempotent, so
  a stopped run is simply started again. Each chamber, Congress and session is its own
  `core.ingest_run` row (`backfill_house_<congress>_<session>`, `backfill_senate_<congress>`).
- **Members.** No extra step: the member list already includes `legislators-historical.yaml`,
  so every former member and every past term is there before their votes arrive.
- **Seat history.** Each member's seats come from that member list, so they cover the whole
  career even before the votes loaded here. The panel merges back-to-back terms in the same
  seat and party into one spell (a change of district after redistricting, chamber or party
  starts a new one) and says which Congress the site's votes start with when a career began
  earlier.
- **Former members** are anyone with a recorded vote here and no current term, so loading
  earlier Congresses adds them automatically to the picker and search.
- **Bills.** The daily `bills` job picks up the newly voted-on bills on its own; with thousands
  to fetch it runs for hours (Congress.gov allows 5,000 requests an hour).
- **Not loaded for earlier Congresses:** residents per district (the Census figures cover the
  118th and 119th Congress lines). Survey comparisons need a survey from those years (the CES
  runs every year since 2006), which is separate work.

## 3a. Bill titles, policy areas and subjects: Congress.gov

| | |
|---|---|
| Source | [Congress.gov API](https://api.congress.gov/) (Library of Congress), `GET /v3/bill/{congress}/{type}/{number}` and `.../subjects` |
| Fetched | Daily at 07:05 UTC (`bills` job): every bill with a recorded vote that is new, has had a vote since its last check, or was last checked over 30 days ago |
| Code | `ingest/bills.py`; tables `core.bill`, `core.bill_subject` |

- **Why.** Vote titles are official names ("Laken Riley Act") that often lack the words people search
  for. The Library of Congress tags each bill with one policy area and many legislative subjects. Search
  matches votes on those too, and survey questions through the bills of the votes they're linked to.
- **Key.** Needs a free api.data.gov key as `CONGRESS_API_KEY` in `.env` (5,000 requests an hour; two per
  bill; the loader pauses 0.4 s between requests and waits a minute on HTTP 429). A missing or refused key
  stops the run with a clear message; the key never appears in logs or errors.
- **Raw copies.** Each bill's responses are kept as `RAW_DATA_DIR/congress_gov/bills/<congress>/<type><number>.json`.
- **Subjects are paged.** The subjects list is followed through every page (`pagination.next`).
- **Not found.** A bill Congress.gov doesn't know is recorded as checked, so it isn't asked again every day.
- **Nominations and procedural votes** have no bill, so they get no subjects.

## 4. Constituent opinion: Cooperative Election Study (CES)

| | |
|---|---|
| Source | [Cooperative Election Study](https://cces.gov.harvard.edu/) (Harvard / Tufts), on Harvard Dataverse |
| Loaded | CES 2025 (DOI 10.7910/DVN/DFUGJR, about 17,000 respondents, November 2025) and CES 2024 (DOI 10.7910/DVN/X11EP6, about 60,000 respondents, fall 2024 before the election). Files back to 2006 are available. |
| Fetched | `ces inspect / link / load <year>`, run by hand after review |
| Code | `ingest/ces.py`, `opinion.py`; item lists in `config/ces_<year>_items.yaml` |

**What is used.** The data has one row per respondent, with the state (`inputstate`), the
House district (`cdid119` for 2025, `cdid118` for 2024), survey weights, and answers
(1 = Support, 2 = Oppose) to questions about specific actions of Congress.
- Weights: 2025 prefers `commonpostweight` and falls back to `commonweight`. 2024 uses
  `commonweight`, because its 300-series questions were asked in the pre-election wave.
- Districts are as respondents lived in them at the time, so 2024 answers use 118th
  Congress lines.

**Matching a survey question to a vote.**
- The rule is the last decisive floor vote in each chamber that matches: final passage,
  agreeing to the other chamber's version, or confirmation. `ces link` prints every match
  for review.
- A Yea vote is the "support" side, unless marked otherwise (see the Program for Public
  Consultation, section 5).
- **Notes are per chamber.** A note shows only on that chamber's panels. Example: the
  Senate's only vote on the Born-Alive bill was on cloture (whether to proceed), and it
  failed.
- **The Senate's only vote was procedural.** Born-Alive (2025) and the Right to
  Contraception Act (2024) are compared on their cloture votes, with a note saying so.
- **Self-executing rule.** The 2025 Rescissions Act (H.R. 4) cleared the House through a
  rule (H.Res. 590) that agreed to the Senate's version, so no separate concurrence vote
  exists. The House comparison uses the vote on that rule (h-119-1-203).
- **Suspension of the rules.** The 2024 TikTok bill (H.R. 7521) passed under suspension of
  the rules, so its final vote is recorded as "On Motion to Suspend the Rules and Pass".
- **Nominations** have no bill number and are matched by name in the vote description.
- **Left out on purpose.**
  - 2024: access to abortion services (no matching 118th Congress floor vote).
  - 2024: Respect for Marriage Act (passed in the 117th Congress, which isn't loaded).
  - 2024: general policy questions not tied to a vote.
- The TikTok ban became law inside a larger foreign-aid package, so senators aren't compared
  on it.

**Estimates** (`opinion.py`, method `partial-pooling-v1.1`).
- Each district has only about 40 respondents in 2025, too few for raw percentages, so each
  district is pulled toward its state and each state toward the nation. The pull is stronger
  the fewer respondents an area has (partial pooling).
- The effective sample size accounts for unequal weights: n_eff = (Σw)² / Σw².
- How hard to pull is learned from how much areas really differ. A floor assumes areas can
  differ by at least about 5 points (MIN_TAU2 = 0.0025). Without it, ranges came out
  unrealistically narrow.
- Each estimate gets a 90% range, using a multiplier of 1.9 rather than the textbook 1.645.
  In simulated surveys with known answers, 1.645 covered the truth only 84–87% of the time;
  1.9 covered it 91–96% of the time, and about 1% of clear calls were wrong. Pooling cut
  district error by about a third.
- If the range crosses 50%, the area is "too close to call" and isn't scored.
- Senators are compared with their whole state.
- Results: in CES 2025, 59% of district calls were too close to call; in CES 2024, 27%.
- This is simpler than full MRP (multilevel regression with poststratification), which
  would also use district demographics and past election results.

**Who answered** (sex, age, race, education beside the Census): computed at load; see 6b.

**Exact wording.** "See the exact question" links to the survey guide on Dataverse, which
the loader finds automatically. Readers search it for the item's code (e.g. `CC25_340a`).

**Earlier years (2008–2023).** Prepared with `watch --draft`, then matched by hand in
`config/ces_<year>_items.yaml`. What differs from year to year:
- **Column names.** District columns are `cdid` (2012: 112th lines; 2014: 113th; 2015: 114th)
  or `cdid<congress>`; weights are `weight_vv` (2012), `weight` (2013–2015), `weights_common`
  (2017) and `commonweight` (2016, 2018–2023). Answers are Support/Oppose or For/Against, coded
  1/2 in every year.
- **Which lines.** A redistricting year's file carries both the old and new lines (e.g. 2016:
  `cdid113` for the 113th/114th, `cdid115` for the lines drawn after); the item file uses the lines
  of the Congress whose votes are compared.
- **Votes from an earlier Congress.** Surveys often ask about bills passed years before (CES 2023
  asks about the 2021 infrastructure law). A rule can name `congress:`. For the House that's
  allowed only when the survey's district lines are the same as that Congress's
  (`district_lines_also`, e.g. the 111th and 112th both used the 2002 lines); otherwise the item
  is compared with senators only. The loader refuses a House rule that crosses lines.
- **Amendment and procedural votes** (e.g. the 2012 Blunt amendment, tabled 51–48; the 2017
  Senate repeal amendment, 45–55) have no bill of their own in the record, so their rules name
  the date and the tally (`expect`), and a wrong guess finds nothing rather than the wrong vote.
- **Left out:** questions with no floor vote (e.g. Merrick Garland, Cuba relations, a $15 minimum
  wage in 2016), general policy questions, and items where several votes could be meant; each
  file lists its omissions and why.
- **2008–2011** use numbered column names (e.g. 2008: V201 weight, V206 state, V250 district);
  **2007** is published only as an SPSS file, which the loader doesn't read.

## 5. Constituent opinion: Program for Public Consultation (PPC)

| | |
|---|---|
| Source | Program for Public Consultation, University of Maryland: [Common Ground in the Battlegrounds 2026](https://publicconsultation.org/about-the-common-ground-in-the-battlegrounds-survey-series/), results at [vop.org/battlegrounds-aggregate](https://vop.org/battlegrounds-aggregate/) |
| Coverage | 11 competitive states and 28 competitive House districts. Fielded May to August 2026, about 20,000 adults per wave. |
| Fetched | `ppc fetch / link / load 2026`, run by hand. `fetch` writes `logs/ppc_2026_review.txt` for checking before anything is loaded. |
| Code | `ingest/ppc.py`; item list in `config/ppc_2026_items.yaml` |

**Why it was chosen.** It was the second independent source with questions on specific
proposals and results by state and district. America's Political Pulse was considered and
rejected, because it asks about attitudes (partisan feelings, norms, political violence),
not bills, and reports states only.

**Method differences from CES (stated on the panel).**
- Respondents come from online opt-in panels (Cint, Dynata, Prodege), weighted to Census
  figures on age, race, ethnicity, gender, education, income and home ownership.
- Each proposal comes with brief background before people answer.

**No respondent data, so the loader reads the published PDFs.**
- PPC publishes one questionnaire PDF per topic for each state. Each PDF has the exact
  wording, a Favor / Oppose / Ref-DK table for the state and its surveyed districts, and
  each sample's size and confidence interval.
- `fetch` reads each state's page, picks the topic's questionnaire PDF by words in its file
  name (punctuation ignored), downloads it, and extracts the text with pypdf in layout mode.
- The reader was designed from PDFs saved in a browser, then run on the server, which
  downloads every state's PDFs itself.

**Special handling in the PDF reader.** Each case is covered by a test in `tests/test_ppc.py`.
- **Party rows are skipped** (Republicans, Democrats, Independents); only whole-area rows are
  used.
- **Area labels come in several forms:** "Texas (Statewide)", "State of Texas", "Iowa CD2",
  "IA-1", "District 2", "3rd District", "AK At-Large".
- **"(Statewide)" alone on a line.** Some PDFs wrap the state name onto the line above. The
  reader takes the state from the PDF's title ("- STATE OF GEORGIA and NATIONAL -").
- **Header labels without a colon, or with the value on the next line.** Examples: Maine's
  "State of Maine +/- 6.6%", Michigan's "Michigan CD4+/-6.7%", and "Michigan CD8:" with
  "+/-6.6%" on the following line. The header is read as one stream of "place, then number"
  pairs, so line breaks and colons don't matter.
- **Several areas per header line.** Example: "State of Iowa: 2000   Iowa CD1: 500   Iowa
  CD2: 500". Every label-value pair is read.
- **One interval shared by several districts, given as a range.** Example: "Iowa CD1, Iowa
  CD2, Iowa CD3, Iowa CD4: +/-5.5-6.0%". The larger end is used for each, so the range shown
  is never narrower than the survey supports.
- **A short question that relies on the paragraph before it.** "Q10. Members of Congress"
  only makes sense with the lead-in, which asks about prohibiting officials from trading
  stocks in individual companies. The paragraph between one question's table and the next
  question is attached to that next question for matching.
- **Methodology pages are ignored.** Questions are read only up to the "Methodology"
  heading.
- **Unrecognized labels are never guessed.** Any row label that isn't a recognized place,
  and any area without a sample size or interval, is listed under PROBLEMS in the review
  file and left out.
- **At-large states.** A state with one House seat (e.g. Alaska) uses its statewide figure
  for the district too, unless the district is reported separately.

**Estimates** (method `published-results-v1`). There is no pooling, because each area is its
own sample of roughly 400 to 2,000 people.
- support = Favor ÷ (Favor + Oppose), i.e. among people who answered either way.
- range = support ± CI × (1.9 ÷ 1.96) ÷ (Favor + Oppose).
- CI is PPC's published 95% confidence interval for that sample, which already includes
  the effect of weighting: PPC's formula is CI = √((1 + weight variance) / n). It is
  converted to the same 90% level and the same 1.9 multiplier used for CES.
- Effective sample size is stored as 1 / CI².
- "See the exact question" links to that state's questionnaire PDF.

**Items and the votes they're compared with (119th Congress).**

| Item | Vote | Handling |
|---|---|---|
| Renew the expired enhanced ACA subsidies | House: passage, 8 Jan 2026, 230–196 (h-119-2-11). Senate: cloture on S. 3385, 11 Dec 2025, 51–48 (s-119-1-644). | Scored. The Senate note explains that cloture failed short of 60. The House bill's title is "Breaking the Gridlock Act". |
| Continue U.S. military aid to Ukraine | House: Greene amendment to the FY2026 defense policy bill (H.R. 3838) to prohibit Ukraine aid, 10 Sep 2025, 60–372 (h-119-1-255) | Scored, with **Nay on the support side** (`support_side: nay`). The member's mark is drawn at the end their vote supported. |
| Ban members of Congress from trading individual stocks | House: Stop Insider Trading Act, 22 Jul 2026, 232–198 (h-119-2-280) | **Related, not scored.** The bill barred buying new stocks but let members keep existing holdings, and many who voted against it said they wanted a complete ban. |

- **Vote rules double-check the tally.** They can name an exact roll call (`roll_call`) or a
  date (`date`), and `expect: "Yea-Nay"` accepts only a vote with that tally, so a rule can't
  quietly pick up a different vote.
- **Considered and left out.**
  - Medicaid spending: the only vote, H.R. 1 in 2025, bundled many other changes.
  - War powers: the survey asked about a 60-day automatic funding cutoff, which no vote
    addressed.
  - Other proposals had no 119th Congress floor vote.
- **Coverage.** Only senators from surveyed states and representatives from surveyed
  districts get PPC comparisons. Texas was surveyed statewide, with no Texas districts.

## 5a. Constituent opinion: state ballot measures

| | |
| --- | --- |
| Source | Certified statewide results, as compiled by [Ballotpedia](https://ballotpedia.org/2024_ballot_measure_election_results); each measure links to its own page |
| What it is | Votes actually cast by a state's voters on a measure (e.g. a constitutional amendment). Not a survey: no sample, no margin of error |
| Fetched by | Hand-entered in `config/ballot_<year>_items.yaml` (measure name, Yes and No counts, link); `python -m congress_congruence.ingest.ballots link|load <year>` |
| Stored as | `core.survey` with `kind = 'ballot'` (organization "State ballot measures"); one `core.opinion_estimate` row per state, method `certified-results-v1` |

How the figures are calculated:

- **Support** = Yes ÷ (Yes + No). Blank or undervoted ballots aren't counted, the same way surveys
  leave out people who didn't answer.
- **No range.** `support_low = support_high = support`. The majority is the side that won; only an
  exact tie is "too close to call".
- **respondents = effective_n = votes cast** on the measure, so code that reads sample size still
  works; the panel says "votes cast", never "people surveyed", and ballot rows are left out of the
  "People surveyed" line.
- **area_note** holds the state's own measure name (e.g. "Idaho HJR 5"), shown on the panel and the
  Surveyed votes page; **source_url** is the measure's page.

Special handling:

- **Who is compared.** A statewide result is compared only with members who represent the whole
  state: senators (district null) and the representative of a one-district state (the loader copies
  the row to district 0, using the House seats in place on November 15 of the measure's year).
  Representatives of states with several districts aren't compared: a statewide result doesn't say
  what their district voted. The 2024 citizenship and voter-ID measures were in no one-district
  state, so the 2024 file links Senate votes only: the vote to take up the SAVE America Act (s-119-2-57) for the citizenship measures, and cloture on the photo-ID amendment (s-119-2-73) for Nevada. The Senate never voted on passage; a House rule is kept for 2026 (Alaska, South Dakota).
- **Always related.** No measure asks exactly what a bill in Congress does (the state amendments say
  only citizens may vote; the SAVE America Act would also require documents proving citizenship to
  register and photo ID to vote), so every 2024 item is `match: related`: shown, never counted.
- **Bundled measures** are named with what else they did, e.g. "Missouri Amendment 7 (also banned
  ranked-choice voting)" and "Iowa Amendment 1 (also let 17-year-olds vote in primaries)", because a
  Yes vote was for the whole package.
- **Left out:** 2024 measures with no matching floor vote in the 119th Congress (abortion, minimum
  wage, marijuana and others).
- **YAML keys.** Counts are `yes_votes` and `no_votes`: a bare `yes`/`no` key reads as true/false in YAML.
- **2026 measures** are in `config/ballot_2026_items.yaml`, all `match: related`: citizenship (AK, AR,
  KS, SD, WV; AK and SD also compared with their at-large representative on the House's SAVE
  America Act vote), voter ID (AZ, CA, CO Amendment 84, NV, NC, OH, OK in August; senators on the
  photo-ID cloture vote), and Colorado Amendment 81 on police cooperation with immigration
  authorities (senators on the Laken Riley Act). Each result stays `pending: true` until its state
  certifies; load skips pending results, so states are added as they certify. Left out: abortion
  (ID, MO, NV, VA), marijuana, redistricting, ranked-choice and other measures with no matching vote.
- **Official proclamations as the source.** Arkansas publishes its certified measure results as the
  Governor's proclamation, based on the Secretary of State's certified tabulation (Ark. Code Ann.
  § 7-9-119(d)(1)(A)). For Arkansas Issue 1 (2026) the counts come from that proclamation (signed
  Nov 24, 2026) and its `url` points there, not to Ballotpedia, so the link shows the exact figures.
  Each run of the weekly certification check (and any results added by hand) is recorded in
  docs/ballot_task_log.md.

## 5b. Constituent opinion: Democracy Fund + UCLA Nationscape

- **What:** a weekly online survey, July 2019 to February 2021: 85 weeks, about 6,250 interviews a
  week, 494,796 in all. Respondents agree or disagree with specific policy proposals.
- **Where:** Harvard Dataverse, doi:10.7910/DVN/CQFP3Z (also the Voter Study Group's download form).
  One Stata file per week, named like `ns20190718.dta`, possibly inside a zip.
- **License:** CC0 1.0 (public domain), per the Dataverse release (version 1.0, Oct 3, 2023). Credited
  anyway, on the Sources page.
- **Files (checked Nov 10, 2026):** 80 weekly `.dta` files, 2019-07-18 to 2021-01-21, 494,532 interviews.
  Three weeks also have a `_parallel` file: a separate sample asked extra questions (DC statehood,
  police, impeach-and-convict), weighted the same way; pooled like any other week. Columns: `state`
  (postal code), `congress_district` (like `TX07`), `weight`. Codes 1 Agree, 2 Disagree, 999 Not sure,
  888 Not asked.
- **Code:** `ingest/nationscape.py` (`inspect`, `link`, `load`), item file `config/nationscape_items.yaml`.
- **Who answered** (sex, age, race, education beside the Census, 2019): computed at load from the
  weeks read; see 6b.
  Downloading, vote matching and the estimates reuse the CES loader and `opinion.estimate`.
- **Loaded as one survey**, "Nationscape 2019-2021", pooling every week a question was asked
  (`asked_from` / `asked_to` in the item file can narrow that).
- **Answer codes** come from each question's value labels: Agree = support, Disagree = oppose; "Not
  sure" and skips are dropped. `answers: {support, oppose}` in the item file overrides that.
- **District lines:** 116th Congress. The 117th used the same lines except North Carolina (new map for
  2020), so items compared with 117th House votes set `skip_district_states: [NC]`: NC answers count
  toward the state, but NC districts get no estimate for those items.
- **Same question, two votes:** an item may name another item's data column (`column:`), e.g. background
  checks compared with the House's 2019 and 2021 votes on H.R. 8.
- **Matches** (see the item file): same proposal: impeachment Article I (2019), background checks
  (2019, 2021), $15 minimum wage, Dream Act (2019, 2021), marijuana (MORE Act), assault weapons ban
  (2022), impeach and convict (House Jan 13 and Senate Feb 13, 2021), DC statehood (2020, 2021).
  Related only: transgender service (non-binding resolution; decision pending), magazine limit,
  Muslim-country entry ban (NO BAN Act, Nay side), right to work (PRO Act, Nay side), carbon cap
  (Paris agreement bill), border wall (ending the 2019 emergency, Nay side), chokeholds (Justice in
  Policing Act, 2020).

## 5c. Constituent opinion: University of Texas / Texas Politics Project (TPP)

- **What:** polls of ~1,200 registered Texas voters, several a year, online by YouGov, weighted.
  Statewide only, so compared with Texas's senators only (never House members).
- **Terms (checked Nov 15, 2026):** the polling data archive says the project makes its results and data
  available for public use; no licence or credit terms stated. Credited on the Sources page and footer,
  and each question links to its topline. A note describing the use is to be sent to the project (draft Nov 15, 2026).
- **What's used:** the published topline PDFs, not the respondent files. favor / oppose are the summed
  approve / disapprove (or the two answer options); neither and don't know are dropped.
- **Estimate** (`published-topline-v1`): support = favor / (favor + oppose); range = support +/- MOE *
  (Z90 / 1.96) / (favor + oppose), MOE being the poll's weighting-adjusted margin; effective n =
  (0.98 / MOE)^2. Same arithmetic as PPC.
- **Code:** `ingest/statepolls.py` (`link tpp`, `load tpp`; `ingest/tpp.py` still works), item file `config/tpp_items.yaml`; each poll is its own
  survey ("Texas Politics Project, Aug 2025"), all under the organization "Texas Politics Project".
  Load fails, storing nothing, if any question has no matching vote.
- **Questions loaded (approved Nov 15, 2026):**
  - Aug 2025 Q28, approve of the One Big Beautiful Bill Act: same; Senate passage of H.R. 1, July 1, 2025.
  - Jun 2026 Q36, approve of U.S. military actions against Iran: related, Nay side; Senate Iran war
    powers resolution passed 50-48 on June 23, 2026.
  - Aug 2026 Q33, end the conflict with Iran now: related, Yea side; same vote.
- **Reviewed and left out:** tariffs (expected effects, not support), SAVE America Act (awareness only),
  immigration enforcement, troops in cities, Venezuela, Greenland (no matching floor vote). Not yet
  reviewed: Feb 2025, Oct 2025, Apr 2026, Oct 2026 polls.

## 5d. Constituent opinion: University of New Hampshire Survey Center (UNH)

- **What:** Granite State Poll (NH), Pine Tree State Poll (ME), Green Mountain State Poll (VT), Bay State
  Poll (MA). Probability-based web panels of each state's adults, weighted to ACS and 2024 results.
  `asked: adults`: no registered-only figures (their "Undeclared/Not registered" group combines both).
- **Where:** release PDFs (narrative + statewide crosstabs) at https://scholars.unh.edu/survey_center_polls/;
  public, credited on Sources, footer and each question's link. Figures read from the STATEWIDE crosstab
  row (two answers per side summed). The shell can't download them (allowlist); John attaches the PDFs.
- **Design effect:** releases say margins are "not adjusted for design effect" and give it ("2.1%",
  read as a ratio); `design_effect` in the item file widens the range by its square root.
- **Code:** `ingest/statepolls.py` (`link unh`, `load unh`), item file `config/unh_items.yaml`. A poll
  with `at_large: true` (Vermont) may have House rules; its statewide row is copied to district 0.
- **Questions loaded (approved Nov 15, 2026):** June 2025 NH/ME/VT: want Congress to pass OBBBA (same;
  Senate passage July 1, 2025; VT House July 3, 218-214), 10-year ban on state AI rules (same; Senate
  99-1 amendment to strike, Nay side). Nov 2025 NH/MA: shutdown deal (same; Senate Nov 10, 60-40), ACA
  subsidies (related: Senate Dec 11, 2025, 51-48 needing 60), boat strikes (related, Nay: Oct 8, 48-51),
  military removal of Maduro (related, Nay: Nov 6, 49-51). Jan 2026 NH/VT: ACA subsidies (Senate as
  above; VT House Jan 8, 2026, 230-196, same).
- **Added Nov 16, 2026 (2026 polls; CT and RI added):** Jan NH/VT: capture of Maduro (related, Nay) and
  notifying Congress before further action (related, Yea), both vs the Senate's 52-47 vote of Jan 8, 2026
  to take up a Venezuela war powers resolution. Mar six-state States of Opinion poll (no design effect
  given): support the attack on Iran (Nay), should have asked Congress (Yea). Apr NH/MA/RI/CT: proof of
  citizenship to register, photo ID to vote (Yea), vs the Senate's June 4, 2026 48-50 vote to add the SAVE
  America Act to the immigration funding bill. Jun NH/VT/MA/CT/RI: going to war was the right decision
  (Nay). Sep NH/VT/ME/MA/CT/RI: conflict worthwhile (Nay). All related. Every Iran question uses the
  June 23, 2026 vote (50-48, the one that passed), as do the TPP's (John, Nov 16, 2026). Article numbers
  are the poll's repository number + 999.
- **Reviewed, not used:** other provisions of OBBBA (tips/overtime, Medicaid work requirements, EV
  credits, 2017 tax cuts: no separate floor vote), backpay for federal workers.

## 6a. District profiles: Census Bureau (for district opinion estimates)

| | |
| --- | --- |
| Source | American Community Survey 1-year estimates, api.census.gov (same key as population) |
| Loaded by | `python -m congress_congruence.ingest.district_profile 2007 2024` (2020 isn't released) |
| Stored as | `core.district_profile`, one row per district per Congress's lines; the latest ACS year wins |
| Labels | The Census names a new Congress only when lines change: ACS 2012 is already "113th", ACS 2021 still "116th" (the 117th kept the 116th's lines). A Congress with no rows uses the latest earlier one |

Figures: bachelor's degree or more among adults 25+ (B15002), median household income (B19013),
non-Hispanic white, non-Hispanic Black and Hispanic shares (B03002), median age (B01002).

**How they're used** (`opinion.py`, method `partial-pooling-v2-census`). States are pooled toward
the nation as before. For districts, the loader first fits, across every district with respondents,
a weighted ridge regression of (raw district share − state estimate) on the district's profile,
expressed as differences from its state's average district and standardized. Each district is then
pulled toward state estimate + its predicted difference instead of the state estimate alone; the
prediction's own uncertainty is added to the range. With fewer than 60 districts with respondents
(10 per figure), or any district missing a profile, it falls back to v1.1 (state only). A figure
the Census left blank counts as the state's average for that district (ACS 2013, 2015 and 2017
leave the race and ethnicity counts blank for 1–4 districts); more than 2% blank also falls back.

**Why.** v1.1 pulled small district samples so hard toward the state that districts in one state
came out nearly alike: on party-line bills, Democratic- and Republican-held districts averaged only
~5 points apart. Election results would predict better, but the complete district-level tables
come from a partisan-branded publisher, so the official, nonpartisan Census profile was chosen.
In simulation (435 districts, 40 or 130 respondents each): where the profile explains differences,
district error fell from 4.5–7.4 points to 3.4–4.6, coverage of the 90% range rose from 91–93% to
96%, clear calls rose (e.g. 29% → 48%) and wrong clear calls fell (1.4% → 0.4%); where it explains
nothing, results matched v1.1.

## 6. Residents per area: Census Bureau

| | |
|---|---|
| Source | American Community Survey 1-year estimates, table B01003 (total population), via `api.census.gov` (needs a free key, `CENSUS_API_KEY`) |
| Loaded | ACS 2024 (119th Congress district lines) and ACS 2023 (118th Congress lines) |
| Fetched | `population <year>` by hand. The monthly survey watcher loads each new release automatically (usually published in September). |
| Code | `ingest/population.py` |

- **District lines.** Each release reports districts as drawn for one Congress, and names
  it in the district names ("… (119th Congress), Texas"). Rows are filed under that
  Congress, so survey answers are paired with the matching lines.
- **District codes.** 00 (at-large) and 98 (non-voting delegate) are both stored as
  district 0.
- **Territories.** Guam, the Virgin Islands, American Samoa and the Northern Mariana Islands
  aren't in the ACS, so their delegates show no population.
- **Senators** use the latest statewide figure. A state's population doesn't depend on
  district lines.
- **Context shown.** The panel compares each district with the average House district, and
  each state with the smallest and largest states. DC and Puerto Rico are left out of both.
- **Key problems.** A missing or rejected key is reported as a clear error, not a confusing
  redirect.

## 6b. Who answered each survey: respondents beside Census adults

Readers asked how we know the people who answered a survey are like the people who live where they
do. For the two sources with respondent files, the site shows who answered, group by group, beside
the Census. For the others, Sources says how they found people and links to their own tables.

| | |
|---|---|
| Respondents | Computed by `ces load` and `nationscape load` from each person's answers (`respondents.py`), stored in `core.survey_respondent_profile` (sql/017) |
| Census | ACS 1-year, tables B15001 (sex by age by education, 18+) and B01001H/B/D/I (adults by race and ethnicity), `ingest/adult_profile.py`, stored in `core.adult_profile` |
| Fetched | `adult_profile <year>` (or a range) by hand; afterwards the monthly watcher loads each new release with the population |
| Shown | `/v1/respondents?area=US` (Sources page, nationwide) and `/v1/states/{code}` (`respondent_profiles`, on each state page) |

- **Groups.** Sex (female, male; "other" answers such as non-binary are shown with no Census figure),
  age (18-34, 35-44, 45-64, 65+), race and ethnicity (Hispanic of any race, then white, Black, Asian
  and other, each not Hispanic), and education (high school or less, some college or an associate
  degree, bachelor's or more).
- **Read from value labels**, not codes: "Woman", "4-year", "Asian (Chinese)", "Not Hispanic" and so on
  are sorted by the label text, so the code works across CES years and Nationscape. Skipped, refused and
  "not asked" answers are left out of that group's shares. Anyone who said they are Hispanic is
  counted as Hispanic, whatever race they chose. Age comes from the birth year (CES: survey year minus
  `birthyr`) or the `age` column (Nationscape).
- **Columns** are found by name (`birthyr`/`age`, `gender4`/`gender`, `race`/`race_ethnicity`,
  `hispanic`, `educ`/`education`); an item file can name others under `demographics:` (e.g. for the
  2006-2011 CES files, whose columns are numbered, which aren't set yet). A missing column is logged and
  that group is left out. People with no usable weight are left out.
- **Three figures per group:** respondents counted once (`raw_share`, with the count), after the
  survey's weights (`weighted_share`), and the group's share of the area's adults (Census).
- **Census year:** the survey's year (an item file can set `census_year`; Nationscape uses 2019). The
  API uses the latest ACS year loaded that isn't later, else the earliest loaded. No 2020 release.
- **Census caveats.** "Other" race is all adults minus the four groups. The Census's Black and Asian
  counts include the few people who are also Hispanic, whom the surveys count as Hispanic, so the
  Census "other" share can be slightly low (never below zero). The page says so. A cell the Census
  withholds (blank or a negative code) is never read as zero: an area missing a race table cell gets no
  race rows, and one missing a B15001 cell gets no sex, age or education rows (logged).
- **States and the nation only.** Survey weights are built for the nation and states, and districts
  have a few dozen CES respondents each, so there are no district tables.
- **Not counted in anything.** These tables are context, not an adjustment: they change no estimate
  or score.
- **How each source found people** (opt-in or random recruitment, incentives, weighting targets) is
  on the Sources page, with links to each source's methodology: CES (Tufts methodology page and
  FAQ), PPC (publicconsultation.org/methodology), Nationscape (2021 methodology and
  representativeness report; it doesn't say how respondents were rewarded), Texas Politics Project
  (each poll's page and crosstabs in its archive), UNH (panel FAQ; release PDFs).

## 7. Keeping sources current

- **Survey watcher.** The `survey-watch` job runs on the 1st of each month.
  - **CES:** it watches Dataverse for new releases. Cumulative, panel and module releases
    are ignored. A new year is downloaded and inspected, and a draft item list with
    candidate votes is written for review; it is never loaded automatically. A new version
    of a year already loaded is flagged.
  - **Census:** new releases load automatically, because population figures need no
    judgment. The watcher reports them as updates.
  - **Notifications:** the watcher writes `logs/review_needed.txt` and can notify a phone
    (`NOTIFY_URL`).
- **Monitoring.** Each scheduled job can report to healthchecks.io, which emails when a job
  fails or doesn't run on time.
- **Backups.** A nightly database dump is checked for readability and kept for 14 days.

## 8. Candidate sources not yet added

- **AP VoteCast.** Every state, election years only. Its terms allow non-commercial research use and
  forbid using the data "to ground, augment, retrieve, or otherwise support responses generated by AI
  systems". Permission requested Nov 10, 2026 (info@apnorc.org): asked whether the use is allowed,
  whether AI-assisted coding falls under that clause (offering to process the files without any AI
  tool if so), and what credit line to use. Followed up Dec 4, 2026.
  - **Permission given Dec 5, 2026** by Jennifer Benz, Director, AP-NORC Center (benz-jenny@norc.org),
    replying to that email: "Yes, your use case is covered by our Terms. We have no concerns. You can
    use the public use data file for this purpose." The maintainer reads this as covering everything
    the Nov 10 request described, including preparing the data with an AI coding assistant (clause
    4C) and the public use files of other election years under the same use. Settled: don't ask
    AP-NORC to confirm again.
  - **Attribution, as she gave it** (2024 file): "AP VoteCast conducted by NORC at the University of
    Chicago. 2024 General Election." linked to
    https://apnorc.org/projects/ap-votecast-2024-general-election/ . Shown wherever its figures are.
  - **Scope:** the 2024 General Election public use file (139,938 registered voters, all 50 states;
    https://apnorc.org/wp-content/uploads/2025/03/AP_VOTECAST_2024_GENERAL.zip) first. The 2018, 2020
    and 2022 files may follow under the same use, each credited with its own year. As proposed: questions about
    specific proposals Congress voted on, state estimates beside each state's senators, shown on their
    own and never combined, the data files not redistributed. Every match approved by the maintainer.
  - **Loaded (code Dec 5, 2026):** `ingest/votecast.py`, `config/votecast_2024_items.yaml`. Three FAVOP
    items, matches approved by the maintainer Dec 5, 2026, all `related`, Senate only: STUDDEBT vs
    s-118-1-135 (H.J.Res. 45, 52-46, Nay supports), ISRAELAID vs s-118-2-292 (motion to discharge
    S.J.Res. 111, 18-79, Nay supports), TARIFFS vs s-119-1-225 (S.J.Res. 49, 49-49, Nay supports).
    UKRAINEAID left out (only the bundled H.R. 815 vote). Answers: "(1)/(2) ... favor" = support,
    "(3)/(4) ... oppose" = oppose, "(99)" and not asked dropped; P_STATE "(TX) Texas"; weight
    FINALVOTE_STATE_WEIGHT; all registered voters (likely voters and nonvoters). About 37,600 asked;
    smallest state about 155-185 per item. States pooled toward the nation (opinion.estimate, no
    districts), method partial-pooling-v1.1. `area_table: false`: figures beside senators and on state
    pages, no 50-state table on a question's page (keeps clear of the terms' no-competing-database and
    no-redistribution clauses). No who-answered table yet. The loader reads the ZIP in place and never
    downloads (terms 4E). Its figures are left out of the site's CSV downloads (DECISIONS 25).
- **NORC Civic Health & Elections Project (2026 midterm).** Offered in the same reply. 50-state survey
  of registered voters fielded the week before the Nov 3, 2026 election (85,000+ planned; reported as
  110,000+), state-level, public use dataset at https://civichealth.norc.org/ . Attribution she gave:
  "NORC Civic Health & Elections Project 2026 Midterm Election. NORC at the University of Chicago.
  https://civichealth.norc.org/". Being looked into: its questions and terms need the download.
- **Yale Climate Opinion Maps (YPCCC).** State and 119th-Congress district estimates (MRP from a national
  survey) on climate and energy policies. License: research, internal business or personal
  non-commercial use; no reproducing or distributing the data "in whole or in part"; Howe et al. (2015)
  citation and the legend "The YPCCC bears no responsibility for the analyses or interpretations of the
  data presented here" required. Permission requested Nov 15, 2026 (climatechange@yale.edu), proposing:
  policy-support items only, only beside a closely related floor vote, always `related`, no dataset
  download, credit line + citation + legend.
  - **Permission given Dec 1, 2026.** Reply from YPCCC (climatechange@yale.edu, signed Emily): "You are
    welcome to include our data using the credit and citations you outlined." The permission covers
    the use proposed on Nov 15, so keep to it exactly: policy-support items only, each beside a
    closely related floor vote and always `related` (never counted in a score), no download or
    republished table of their estimates, and on every page that shows a figure the credit line, the
    Howe et al. (2015) citation and the legend above. Anything beyond that (other items, a download,
    scored matches) needs a new request. The maintainer keeps both emails.
  - **Terms agreed (from the Nov 15, 2026 request, sent from contact@uscongressvsvoters.org):**
    1. *Which figures:* only the policy-support estimates for states and 119th-Congress districts, and
       only where Congress held a recorded floor vote on a closely related question (example given:
       "Provide tax rebates for people who purchase energy-efficient vehicles or solar panels" beside a
       vote that changed those credits). Questions with no matching vote (such as the carbon tax) are
       not used. The dataset is not republished or offered for download.
    2. *How shown:* on a member's page, the estimated share supporting the policy in their state or
       district, beside how the member voted; every comparison labelled `related` and never counted in
       a score; always shown separately, never blended with other surveys.
    3. *Credit:*
       - Sources page: a section describing the maps as model-based estimates from YPCCC's national
         surveys, linking to https://climatecommunication.yale.edu/visualizations-data/ycom-us
       - Beside each figure, linked to the maps: "Source: Yale Climate Opinion Maps 2025, Yale Program
         on Climate Change Communication" (if a newer edition is used, change the year to match).
       - Citation: Howe, P. D., Mildenberger, M., Marlon, J. R., & Leiserowitz, A. (2015). Geographic
         variation in opinions on climate change at state and local scales in the USA. Nature Climate
         Change. doi:10.1038/nclimate2583
       - Legend wherever the figures appear: "The YPCCC bears no responsibility for the analyses or
         interpretations of the data presented here."
  - **Data email (Dec 1, 2026, after signing up on the download page).** It names the file "Yale Climate
    Opinion Map & Climate Opinion Over Time data (2010-2025)" and asks any work using it to cite both:
    Marlon, J. R., Wang, X., Bergquist, P., Howe, P., Leiserowitz, A., Maibach, E., Mildenberger, M.,
    and Rosenthal, S. (2022). "Change in US state-level public opinion about climate change: 2008-2020."
    Environmental Research Letters 17(12), 124046; and Howe et al. (2015) above. Show both citations
    wherever the figures are credited. The email repeats the standard non-commercial terms; the
    written permission of Dec 1, 2026 is what allows the agreed figures to be shown.
  - **Loaded on the server Dec 2, 2026** (1,932 area rows: TX-18 and TN-7 were vacant in Nov 2025 and
    are skipped; no House vote used was cast in them). `ingest/yale.py`, `config/yale_2025_items.yaml`. Four items, matches
    approved by the maintainer on Dec 1: fundrenewables (House h-119-1-236, cut all EERE funding, Nay
    supports), rebates (Senate s-119-1-365, Hickenlooper amendment to keep the home solar credit, Yea
    supports), drillfossilfuel (H.J.Res. 105, North Dakota land-use plan: House h-119-1-226, Senate
    s-119-1-556, Yea supports drilling and mining), drillanwr (H.J.Res. 131: House h-119-1-295, Senate
    s-119-1-632, Yea supports). The maintainer approved the drilling item as "oppose drilling and mining,
    Nay supports"; it's loaded from YPCCC's support column (drillfossilfuel, "drilling and mining for
    fossil fuels on public land"), so Yea supports. Same comparison, seen from the other side.
  - **Display.** sql/018_survey_credit.sql: `credit` (line, url, legend, citations) appears on every page
    that shows a figure: beside each figure on member pages (interactive panel and static) and question
    cards; once below each table on state and compare pages (legend and citations with it). The
    interactive member panel had no credit until Dec 5, 2026 (gap found while adding AP VoteCast);
    `area_table = false` keeps per-area figures off the all-members question page (no table of their
    estimates) and, with it, keeps the figures out of CSV downloads (DECISIONS 25). Estimates: support = Support / (Support + Oppose); range = YPCCC's stated margin (7
    points states, 9 districts, from the workbook's README), as 95%, converted to 90%. Respondents 0.
  - **The workbook** (YCOM_2025_publicdata.xlsx, last updated May 2026) stays out of the repository:
    `data/raw/yale/` on the server. Tests use an invented workbook.
- **Being looked into** (reviewed Nov 15, 2026; the public list is on sources.html#not-used):
  - Statewide university polls (Marist, Quinnipiac, Siena, Marquette, ...): case by case, only where a
    question clearly matches a floor vote. Reviewed Nov 15, 2026: Quinnipiac PA (Sept 2025, Feb and Jul
    2026: nothing usable), Siena NY Jun 2025 and Marquette WI Jun 2025 (effects, not support). Possible:
    Marquette WI Oct 2025, extend ACA subsidies 58-41 (topline wording to check). Glengariff (Michigan,
    commercial, for WDIV/Detroit News) Canada tariffs 29-64: not used. Decided Nov 16, 2026:
    newspaper and TV station polls are left out as a group (John: too subjective).
- **Not used:** national-only surveys (ANES, GSS, Pew, Gallup, KFF: too few respondents per area);
  America's Political Pulse and the VOTER Survey (attitudes, not bills); polls sponsored by campaigns,
  parties or advocacy groups (independence); paid subscription trackers (can't be published or checked).
