# Decisions

Decisions made so far, with the reason for each. To change one, agree it with the maintainer first,
then record the change here (don't delete the original entry). Details of individual data sources are
in `DATA_SOURCES.md`; current status is in `../PROJECT_NOTES.md`.

## Purpose and founding rules

1. **Purpose:** let voters easily track, in near real time, how their members of Congress vote compared
   with what surveys say the people they represent want, now and historically.
2. **Credibility comes first.** If readers think the analysis is biased or flawed, the site is worthless.
   Hence the rules in AGENTS.md: neutral treatment, no party mentions or links, sources never blended,
   like-for-like matching, visible data rather than verdicts, and every figure linked to its source.
3. **Members are judged on their own votes, not their party.** The design shows vote shapes rather than
   party colors, and there is a party-blind view.
4. **No aggregate or trend analysis**, on the site or internally: only tools that help readers view the
   collected data themselves. (Read with decision 23: a chart of one member's own per-Congress counts is
   a view of their record, allowed; chamber-wide or cross-member trends are not.)
5. **No data about visitors.** No accounts, cookies or analytics; addresses are used only for lookup;
   personal choices stay in the browser; the typeface is self-hosted so pages contact no outside
   company. Feedback-form messages are emailed and never stored.
6. **Several independent survey sources**, shown side by side, so readers aren't relying on one or two.

## Project

7. **Volunteer, non-profit exercise:** no funding, no advertising, no donations. Hence the .org as the
   primary domain; .com and .online redirect to it.
8. **Open source under the AGPL v3**, with the source linked from every page, for full transparency.
   The repository is public but read-only for others: only the maintainer changes the code; anyone may
   suggest changes through issues and pull requests (CONTRIBUTING.md).
9. **The maintainer is credited by name** on the site (About, Press, How it was built) as owner and
   maintainer, which lends the project credibility. A new maintainer updates those pages.
10. **Built by the maintainer with an AI model writing much of the code** (described openly on the How
    it was built page). The maintainer makes every decision.
11. **Outreach to data sources states what has been done and invites corrections**, rather than asking
    open questions, since people more readily correct an action than answer a question.

## Technical

12. **Both chambers from the start**, rather than adding the Senate later.
13. **Python, PostgreSQL (schema `core`), FastAPI read-only API, static site.** Bioguide ID is the
    member key.
14. **Senate votes come from Voteview** while senate.gov refuses downloads from the server; official
    files take precedence if loaded later.
15. **Dev and prod share one Bluehost VPS for now**, distinguished by name (dev.uscongressvsvoters.org
    behind a password); a separate production server is under consideration.
16. **Historical votes:** 1973 onward load into the main site; 1789-1972 may get a separate historical
    section.
17. **AP VoteCast is on hold:** permission was requested (Nov 2026) because its terms bar AI tools from
    processing the data. (Superseded by decision 24: permission given Dec 5, 2026.)
18. **Members' stock trading** overlaid on votes is a possible addition, not core.

## 19 November 2026

19. **The setup is summarized in `docs/system_info.xlsx`**, by ID and status (see its About tab), in
    the same format as the maintainer's other projects, so anyone picking up the project sees every
    decided and open item in one place.

## 23 November 2026

20. **Show who answered each survey.** A reviewer asked how readers can tell whether the people who
    answered (mostly online, mostly rewarded for taking part) are like the people who live there. Sources
    now says how each survey found and rewarded its respondents and what weighting can't correct. For
    surveys with respondent files (CES, Nationscape), each state and the nation get a table of who
    answered by sex, age, race and education: as counted, after the survey's weights, and beside the
    Census. This is visible data, not an adjustment: no estimate or score changes. There are no district
    tables, because survey weights are built for states and the nation and districts have too few
    respondents.

## 24 November 2026

21. **Campaign money: point to the official records, show none of it.** Member pages link to each
    member's FEC candidate pages, and the FAQ (`#money`) explains PACs, why the site stops there and
    where to look (FEC, House and Senate lobbying disclosure). No amounts, donor or PAC names, or
    rankings. Reasons: it's a different question from votes versus voters; money beside votes implies
    a cause the records can't show; PACs are campaigns and advocacy groups, which the site never
    names; and the data is easy to misread. Figures would belong in a separate project.

## 2 December 2026

22. **Yale Climate Opinion Maps figures appear only beside each member.** On member, state and compare
    pages each Yale estimate sits beside how that member voted, with YPCCC's credit line, legend and
    citations on the same page (beside each figure on member pages; once below the table on state and
    compare pages, from Dec 5, 2026). On a question's Surveyed votes page, which lists every member, the Yale figures are not
    listed and there's no chart: each member's row links to their own page instead ("on their page").
    Listing every state's and district's estimate together would amount to a table of YPCCC's data,
    which the permission request of Nov 15, 2026 said the site wouldn't publish. Set by
    `area_table: false` in `config/yale_2025_items.yaml` (sql/018). Don't change it without a new
    written permission from YPCCC (docs/DATA_SOURCES.md, section 8).

## 4 December 2026

23. **Member charts across Congresses, nothing chamber-wide.** A member's page may chart their own
    counts per Congress and chamber (share of votes missed; how often they voted with their party's
    majority, hidden with party labels), each on its own labelled scale, with the per-Congress lines
    kept below as the readable version. These are the same counts the page and By the numbers already
    show, so it's a view of the record, within decision 4. The "Voting trends over time" idea's
    chamber-wide part (how often each chamber's votes split along party lines) is aggregate analysis and
    was dropped. Maintainer's choice, Dec 4, 2026.

## 5 December 2026

24. **AP VoteCast is no longer on hold** (replaces decision 17). AP-NORC (Jennifer Benz, Dec 5, 2026)
    confirmed the use described in the Nov 10 request, including AI-assisted preparation, is covered by
    their terms, with their attribution. The maintainer takes the reply as settling the AI question and
    earlier years too, and won't ask again. Starting with the 2024 file; 2018-2022 may follow.
    Every survey-to-vote match is approved by the maintainer before it goes live.
25. **Every list can be downloaded as CSV**, for researchers. A view of the record (decision 4), made in the
    reader's browser from the site's own API (decision 5: nothing sent or stored). Paged lists have two
    buttons: the rows shown on the page, and (only when more match than are shown) every matching row up
    to a cap (5,000; 20,000 for one member's votes); maintainer's request, Dec 5, 2026. Party columns are left out when party
    labels are hidden. **Sources with `area_table: false` (Yale, AP VoteCast) keep their rows but not their
    figures** (support, range, sample size, majority, member tallies and spreads), with a note, because
    their permissions don't cover downloads (decision 22; docs/DATA_SOURCES.md, section 8). Formula-like
    cells are prefixed with ' so spreadsheets don't run them. Maintainer's choice, Dec 5, 2026.
    A one-click download of every vote since 1789 (or every member's position on every vote) was
    considered and declined: the volume isn't worth it while nobody has asked. A request for the full
    archive is handled as a one-off report by the maintainer. Dec 5, 2026. Over the cap, the list links to
    the FAQ's reason (faq.html#download-limit) and to the contact form as a "Data request", with the
    list's address (its filters) and row count filled in; the maintainer makes such files by hand.
