# Ballot measure task: run log

One entry per run of the weekly scheduled task "Weekly check: 2026 ballot measure certifications"
(Mondays 1:23 pm Central), and of anyone filling in results by hand. Newest first. Each entry says
whether repository access worked, what happened to each pending measure, which pages couldn't be read,
and what was committed. The scheduled tasks list in Claude also keeps each run's full transcript.

A run that can't reach the repository can't add its entry here; it notifies the maintainer instead,
and the next run that can should note the gap.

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
