# Ballot measure task: run log

One entry per run of the weekly scheduled task "Weekly check: 2026 ballot measure certifications"
(Mondays 1:23 pm Central), and of anyone filling in results by hand. Newest first. Each entry says
whether repository access worked, what happened to each pending measure, which pages couldn't be read,
and what was committed. The scheduled tasks list in Claude also keeps each run's full transcript.

A run that can't reach the repository can't add its entry here; it notifies the maintainer instead,
and the next run that can should note the gap.

## 2026-12-29, by hand (Nevada)

- **Added to main:** Nevada Question 7 (Yes 667,463, No 406,720), from the Secretary of State's results site
  (silverstateelection.nv.gov), 2026 General Election marked "Official results", last updated Dec 17, 2026,
  17 of 17 counties; read from the maintainer's screenshots. The site blocks automated access, so later
  runs can't read it.
- **Also added (Arizona):** Proposition 144 (Yes 1,162,297, No 1,327,018), from page 16, TOTAL column, of
  the State of Arizona Official Canvass, certified by the Secretary of State on Nov 23, 2026 (page 18),
  downloaded by the maintainer; scanned, read by eye from the page image and checked against the
  county columns.
- **Also added (West Virginia):** Citizenship Voting Requirement Amendment (For 342,330, Against 88,064),
  from the "2026 General Election Results" linked from sos.wv.gov (results.enr.clarityelections.com, election
  127496), marked "Official Results", declared results 55 of 55 counties, last updated Dec 14, 2026; the
  Secretary of State certified the results by proclamation on Dec 16. Read in the built-in browser.
- **Still pending:** none. Every 2026 measure is certified; the weekly scheduled task can be deleted.

## 2026-12-28, weekly run (scheduled task)

- **Repository:** worked. Origin is https://github.com/uscongressvsvoters/congress-congruence; fetch and
  reset to origin/main (8ce3df9) succeeded; `git push --dry-run origin main` succeeded ("Everything
  up-to-date"). No open pull requests at the start of the run.
- **Added:** nothing. No new certified counts could be read from an official document.
- **Still pending:**
  - Arizona Proposition 144: certified; azsos.gov/elections/election-information/2026-election-info
    (read this run) lists the "November 3, 2026 General Election Canvass" (signed November 23, 2026)
    at apps.azsos.gov/election/2026/canvass/2026-GE-Canvass-Signed.pdf, with the approved and
    disapproved ballot measure proclamations in the same folder. None of the three PDFs could be read.
    A person can read the Prop 144 totals there.
  - Nevada Question 7: no canvass document, counts or certification date found; the Secretary of
    State's pages returned a security-check page.
  - West Virginia amendment: news reports (Dominion Post, WSAZ/WTAP, Dec 16) say the Secretary of State
    signed proclamations certifying the results, including the amendment's approval, on Dec 16. They give
    no counts. No official document with the counts was found.
- **Couldn't read:** the three Arizona canvass PDFs above (permission request not answered in time);
  sos.wv.gov/elections/Pages/HistElecResults.aspx (same); nvsos.gov voter ID and 2026 results pages
  (automated access blocked by a security check); gsmglobalnews.com (server error). Ballotpedia's
  Nevada Question 7 and West Virginia pages were read only as old stored copies with no 2026 results.
  apps.sos.wv.gov/elections/results/ covers 2008 to 2017 only.

## 2026-12-21, by hand (North Carolina)

- **Merged to main:** pull request #2 (North Carolina, Yes 2,474,601, No 1,676,595). The maintainer accepted
  the State Board's Nov 24 composite abstract as the certified canvass: it is the statewide canvass from the
  Board's certification meeting documents, and the Board's certificate of the same date covers the
  amendment. Page 18 was checked again: each Total Votes figure equals its four parts.
- **Still pending:** Arizona, Nevada and West Virginia.

## 2026-12-21, weekly run (scheduled task)

- **Repository:** worked. Origin is https://github.com/uscongressvsvoters/congress-congruence; fetch and
  reset to origin/main (4af94b8) succeeded; `git push --dry-run origin main` succeeded ("Everything
  up-to-date"). No open pull requests at the start of the run.
- **Added to main:** nothing.
- **In a pull request (#2, source check needed):** North Carolina Require Voter Identification Amendment
  (Yes 2,474,601, No 1,676,595), from page 18 of the State Board of Elections' "General Election Results
  by Contest" abstract, dated Nov 24, 2026 (State_Composite_Abstract_Report-Contest-redacted_NCH62_DA21_w.pdf,
  in the State Board's Nov 24 canvass folder). Unlike the by-county abstract, it gives statewide totals.
  It is borderline because the abstract doesn't say "certified" or "official"; the Board's certification
  of the same date covers the amendment but gives no counts.
- **Still pending:**
  - Arizona Proposition 144: certified; the statewide canvass was signed Nov 23 and is now linked from
    azsos.gov/elections/election-information/2026-election-info, but couldn't be read this run:
    apps.azsos.gov/election/2026/canvass/2026-GE-Canvass-Signed.pdf. The same page links the approved
    and disapproved ballot measure proclamations (2026-Proclamations-Approved-Ballot-Measures.pdf and
    2026-Proclamation-Disapproved-Ballot-Measures.pdf, same folder). A person can read the totals there.
  - Nevada Question 7: no canvass document, counts or certification date found; the Secretary of State's
    pages couldn't be read.
  - West Virginia amendment: news reports say the Secretary of State signed the proclamations certifying
    the results on Dec 16. No official document with the counts was found; the sos.wv.gov news list
    showed nothing newer than Dec 10.
- **Couldn't read:** the three Arizona PDFs above, er.ncsbe.gov (first address), sos.wv.gov/news,
  sos.wv.gov/elections/Pages/HistElecResults.aspx, results.enr.clarityelections.com/WV, Nevada's
  ElectionSummary.aspx and Ballotpedia's Proposition 144 page (permission request not answered in time);
  nvsos.gov and silverstateelection.nv.gov (automated access blocked by a security check); Arizona's
  app.enhancedvoting.com results page and a second er.ncsbe.gov address (loaded without results).

## 2026-12-14, by hand (California)

- **Added to main:** California Proposition 39 (Yes 5,176,727, No 7,943,414), from the Secretary of
  State's "Official Declaration of the Vote Results on State Ballot Measures" (92-official-dec-vote-results-bm.pdf);
  the Statement of Vote's state ballot measures page (80-state-ballot-measures.pdf) gives the same State
  Totals, and its certificate (19-sov-certificate.pdf) is signed by the Secretary of State. Read from the
  maintainer's chat session, where these PDFs could be opened.
- **Also added (Oklahoma):** State Question 846 (Yes 292,599, No 243,159), from the statewide row of the
  State Election Board's Race Level Results CSV for Aug 25, 2026 (page headed "Official Results"; 1984 of
  1984 precincts), downloaded by the maintainer.
- **Still pending:** Arizona, Nevada, North Carolina and West Virginia (see below).

## 2026-12-14, weekly run (scheduled task)

- **Repository:** worked. Origin is https://github.com/uscongressvsvoters/congress-congruence; fetch and
  reset to origin/main (9f100f6) succeeded; `git push --dry-run origin main` succeeded ("Everything
  up-to-date"). No open pull requests (older branches ballot-2026-certified-2026-11-30 and -12-01 exist
  on origin with no open PR).
- **Added:** nothing. No new certified counts could be read from an official document.
- **Still pending:**
  - California Proposition 39: the Secretary of State has posted the Statement of Vote for the Nov 3
    general election (page headed "Final Official Election Results"; "Official Statement of Vote").
    The counts are in its PDFs, which couldn't be read this run: 92-official-dec-vote-results-bm.pdf
    ("Official Declaration of the Vote Results for the State Ballot Measures"), 80-state-ballot-measures.pdf,
    06-sov-summary.pdf and 19-sov-certificate.pdf, all under
    elections.cdn.sos.ca.gov/statewide-elections/2026-general/sov/. A person can read the Prop 39 totals
    from the Declaration of the Vote.
  - Arizona Proposition 144: certified Nov 23; still no statewide canvass document found on azsos.gov.
  - Nevada Question 7: no 2026 Supreme Court canvass or Secretary of State canvass document found
    (the articles found were about 2024).
  - North Carolina voter ID amendment: certified Nov 24; no statewide total found in an official
    document; Ballotpedia shows no results yet.
  - Oklahoma State Question 846: the Election Board's August 25 page is headed OFFICIAL RESULTS but has
    no counts; they are on results.okelections.us/OKER/?elecDate=20260825 (not read).
  - West Virginia amendment: no certification announcement on sos.wv.gov/news (newest item Dec 10);
    Ballotpedia shows no results yet.
- **Couldn't read:** the California Statement of Vote PDFs listed above and Ballotpedia's Arizona
  Prop 144 and California Prop 39 pages (permission request not answered in time); results.okelections.us
  (not attempted).

## 2026-12-10, by hand (Colorado, from the maintainer's download)

- **Repository:** worked (the maintainer's chat session has push access).
- **Added to main:** Colorado Amendment 81 (Yes 1,189,668, No 1,473,804) and Amendment 84 (Yes 976,321,
  No 1,690,080), read from page 46 of the Secretary of State's statewide Abstract of Votes Cast
  (certified Nov 27, 2026), which the maintainer downloaded: the scanned PDF was read with OCR and
  checked by eye against the page image and its printed percentages.
- **Also added (Ohio):** Issue 3 (Yes 2,984,489, No 1,586,148), from the Total row of the "Issue Summary"
  workbook ("November 3, 2026 General Official Canvass") on data.ohiosos.gov, downloaded by the maintainer.
  The portal blocks automated access with a security check, so later runs can't read it.
- **Also added (South Dakota):** Constitutional Amendment J (Yes 183,766, No 114,928), from the Total row of
  the 2026 General Election State Canvass and Certificate (State Board of Canvassers, sworn and filed
  Nov 10, 2026), downloaded by the maintainer; scanned, read with OCR and checked by eye.
- **Still pending:** Arizona, California, Nevada, North Carolina, Oklahoma and West Virginia (see below).

## 2026-12-10, test run, second pass (new copy of the scheduled task, run by hand)

- **Repository:** worked. Origin is https://github.com/uscongressvsvoters/congress-congruence; fetch and
  reset to origin/main (e0274d1) succeeded; `git push --dry-run origin main` succeeded ("Everything
  up-to-date"). No open pull requests.
- **Added:** nothing. No new certified counts could be read from an official document.
- **Still pending:** same as the first pass below (Arizona, California, Colorado 81 and 84, Nevada,
  North Carolina, Ohio, Oklahoma, South Dakota, West Virginia). New leads: Ohio's elections page links
  "View Official Results" for the November 3, 2026 general election at
  data.ohiosos.gov/portal/past-election-results?election=2026; the Colorado abstract and South Dakota
  canvass PDFs (both certified) still need reading by a person. California's certification is due by
  Dec 11.
- **Couldn't read:** data.ohiosos.gov and results.okelections.us (permission request not answered in
  time); the Nevada election-information page (redirected to the nvsos.gov home page).

## 2026-12-10, test run, first pass (new copy of the scheduled task, run by hand)

- **Note:** this pass first headed its entry "weekly run" by mistake; there was no weekly run on Dec 10.

- **Repository:** worked. Origin was already github.com/uscongressvsvoters/congress-congruence; fetch,
  reset to origin/main (899dd4d) and `git push --dry-run` succeeded. No open pull requests.
- **Added:** nothing. No new certified counts could be read from an official document.
- **Still pending:**
  - Arizona Proposition 144: state canvass Nov 23; the statewide canvass document still wasn't found
    (azsos.gov lists county canvasses only).
  - California Proposition 39: Secretary of State's certification not yet published (due by Dec 11).
  - Colorado Amendments 81 and 84: certified Nov 27 (Secretary of State press release
    PR20261127GeneralCertified). Its statewide abstract
    (coloradosos.gov/pubs/elections/Results/2026/2026GeneralStateAbstractofResultsCast.pdf) has no
    machine-readable text, so the counts couldn't be read; a person can read them from that PDF.
  - Nevada Question 7: no official canvass found; silverstateelection.nv.gov couldn't be fetched.
  - North Carolina voter ID amendment: certified Nov 24; the State Board's canvass report has no
    statewide total for the amendment.
  - Ohio Issue 3: certified Dec 4 (Secretary of State press release of that date, which lists Issue 3
    but gives no counts); the official statewide results file wasn't found.
  - Oklahoma State Question 846: counts are only on results.okelections.us (not read this run).
  - South Dakota Amendment J: the 2026 General Election State Canvass and Certificate is posted on
    sdsos.gov (2026GeneralElectionStateCanvassandCertificate.pdf), but it is a scanned PDF with no
    machine-readable text; the results site still shows "Unofficial Results".
  - West Virginia amendment: no certification announcement found on sos.wv.gov/news.
- **Couldn't read:** the Colorado abstract and South Dakota canvass PDFs (scanned, no text);
  silverstateelection.nv.gov; Ballotpedia pages for Ohio Issue 3, Arizona Proposition 144 and Oklahoma
  SQ 846 (client error); the other Ballotpedia pages loaded but showed no results yet.

## 2026-12-10, by hand (Claude, in the maintainer's chat session)

- **Repository:** worked (this session has push access).
- **Added to main (f1cd5c1):** Alaska Ballot Measure 3, Yes 143,636, No 94,900, from the Division of
  Elections' Election Summary Report marked OFFICIAL RESULTS (11/23/2026). Kansas Citizenship Voting
  Requirement Amendment, Yes 685,147, No 391,957, from the Secretary of State's 2026 General Election
  Official Vote Totals. Each `url` now points to that document.
- **Certified, counts not yet found from an official document:**
  - Arizona Proposition 144: state canvass Nov 23; the statewide canvass document wasn't found on
    azsos.gov (only county canvasses).
  - North Carolina voter ID amendment: State Board certified Nov 24; its composite abstract lists
    counties only, with no state total. Counties weren't added up by hand, because the figure must come
    from the state.
  - Oklahoma State Question 846: the Election Board's page is headed OFFICIAL RESULTS, but the counts
    are on results.okelections.us, which couldn't be fetched (client error).
- **Not certified yet, or not checked:** California Proposition 39, Colorado Amendments 81 and 84,
  Nevada Question 7, Ohio Issue 3, South Dakota Amendment J (only "Unofficial Results" seen),
  West Virginia.
- **Couldn't read:** results.okelections.us.

## 2026-12-10, test run (scheduled task, run by hand)

- **Repository:** failed at step 0. Scheduled runs don't get the add_repo tool, and the task's
  repository setting was still the old leducjjr/congress-congruence; read-only `git ls-remote` of the
  new address worked, push couldn't be confirmed. Nothing checked or changed. Step 0 was then changed
  to work without add_repo and to test push with `git push --dry-run`; the task's repository setting
  needs to be uscongressvsvoters/congress-congruence.

## 2026-12-07, weekly run (scheduled task)

- **Repository:** GitHub refused (HTTP 403); the local copy pointed at leducjjr/congress-congruence.
- **Results:** nothing added. Certified but without exact counts found: Alaska (Nov 23), Arizona
  (Nov 23), Kansas (Dec 1), North Carolina (Nov 24), Oklahoma SQ 846 (official page, no counts). Not
  certified: California, Colorado (81, 84), Nevada, Ohio, South Dakota (unofficial counts only),
  West Virginia.
- **Couldn't read:** Ballotpedia pages and results.okelections.us (waiting for approval).
