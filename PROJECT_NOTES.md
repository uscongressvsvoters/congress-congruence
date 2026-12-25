# Project notes: current status

Start with AGENTS.md. The whole setup by ID and status: docs/system_info.xlsx. Decisions and their
reasons are in docs/DECISIONS.md; handover steps in
docs/HANDOVER.md.

Purpose: a neutral, citizen-facing panel showing how members of the House and Senate vote
compared with what their constituents say in public surveys, now and historically.

## Decisions that stand
- Both chambers from the start; Python; PostgreSQL schema `core`; Bioguide ID is the member key.
- Primary domain: **uscongressvsvoters.org** (a non-profit exercise, so .org). Sister domain
  uscongressvsvoters.com and uscongressvsvoters.online (all registered Nov 2026 at Bluehost) should
  redirect to .org (live since Nov 10, 2026).
  Dev site: https://dev.uscongressvsvoters.org (dev. on .com and .online, and
  congress-dev.monkeyinfinitum.com, also answer; same nginx site and certificate). The bare
  domains and www are kept for the public launch.
- Server: Bluehost VPS, user `john`, repo cloned at
  ~/congress-congruence, read-only deploy key. Dev and prod share a server for now.
- **No user data is collected or stored.** Addresses only for lookup; personal choices stay in the browser.
- Several independent survey sources, **shown side by side, never blended** (per-source score lines).
- Only votes on the same proposal a survey asked about are scored; close-but-different bills are
  `match: related`, shown and never counted. Votes where Nay supports a proposal use `support_side: nay`.
- Senate votes come from Voteview (senate.gov returns 403 to the server); official files win if loaded later.
- Visual rule: the picture should tell the story before the text (vote shapes, not party colors).
- **Scope is Congress only** (decided Nov 23, 2026). State legislatures and local government are not
  covered here; How representation works (start.html) points readers to USA.gov's directory for them. The maintainer plans state
  legislature coverage as a separate site (own domain, possibly its own server), which can reuse this code. How to build it
  with the same look: `docs/STATE_SITE_GUIDE.md`.

Full details of every source and its special handling: `docs/DATA_SOURCES.md`
(keep it updated in the same commit as any change to how a source is handled).

## Sources loaded
- Votes: House Clerk (every 2 hours), Senate via Voteview (daily), members from congress-legislators.
- Opinion: CES 2024 and 2025 (respondent data, partial pooling, `opinion.py`);
  PPC 2026 Battlegrounds (published per-area results from PDFs, `ingest/ppc.py`).
- Population: Census ACS 1-year (2023 = 118th lines, 2024 = 119th lines).
- Who answered (built Nov 23, 2026; already in the database by Nov 30, reloaded and published Dec 1, 2026): CES and Nationscape respondents
  by sex, age, race and education beside Census adults (ACS 2012-2025; 2020 has no release), per state
  and nationwide (docs/DATA_SOURCES.md 6b). Tables show for CES 2012-2025 and Nationscape; CES 2006-2011
  number their columns and show none until `demographics:` is set in their item files. Sources says
  how each survey found and rewarded respondents.
- Watcher (monthly): new CES releases are drafted for review; new Census releases load automatically.

## Email
Bluehost Professional Email Plus (Titan) on uscongressvsvoters.org: `contact@` (public; aliases
corrections@, press@, privacy@, security@) and a separate private admin mailbox (never published, and
not named in this repository; the login/recovery address for the hosting, code, data and monitoring
accounts). Catch-all: any other @.org address goes to
contact@. `feedback@` is send-only: the server uses it to email feedback-form messages to contact@
(its password is in the server's .env; nothing from the form is stored). .com/.online mail should forward to .org, and
those two domains get SPF `v=spf1 -all` + DMARC `p=reject`.
.org DMARC (`_dmarc`) set 2026-11-08 to `p=none`; since 2026-11-19 reports go to `dmarc@` (delivered to contact@ by the
catch-all), so the private admin mailbox isn't in public DNS. Since 2026-12-25 it's `p=quarantine`
(`v=DMARC1; p=quarantine; rua=mailto:dmarc@uscongressvsvoters.org; adkim=r; aspf=r`), after reports
showed only Titan sending, all passing; this also fixed the earlier `dmark@` typo. If site mail starts
landing in spam, set `p=none` again. Addresses appear on the Contact page via
`data-email` (no full address in the page source). `site/static/.well-known/security.txt` has an
**Expires** date (2027-11-01): renew it yearly.

## Site plan
Source code is linked from every page (footer, About); the URL is in `site/site.yaml`. The repo
must be public for visitors to open it.
Pages live in `site/pages/` (Markdown for reference pages), built by `scripts/build_site.py`.
See `docs/SITE_PLAN.md`: header, footer and reference pages, leading with the vote-vs-survey comparison.

## Launch (Nov 10, 2026)
- Done: repository public under the AGPL v3 (since Nov 20, 2026 in the `uscongressvsvoters` GitHub organization,
  so it can be handed to another maintainer; see docs/HANDOVER.md); ruleset "Protect main" (no deletions or force pushes,
  repository admin bypasses; pull requests no longer required since Nov 23, 2026: the maintainer and agents
  working for him push straight to main, others use pull requests; SEC-11); GitHub Actions disabled; secret scanning and push protection on; commit emails
  use the GitHub private address. Public site on uscongressvsvoters.org (deploy/nginx-prod.conf),
  www/.com/.online redirect to it; dev site unchanged.
- Still open: renew
  security.txt Expires yearly (now 2027-11-01); Senate webmaster access request sent Nov 10, 2026,
  awaiting a reply; consider a separate production server. (Done since: Public Sans is
  self-hosted, Nov 17.)
- Later, if wanted: automated AI review of pull requests (Claude Code GitHub Action), triggered
  only by a maintainer comment, with the site's rules as its checklist; needs Actions back on and
  an API key secret.

## Next candidates (agreed order)
1. Done: state ballot-measure results, 2024 (docs/DATA_SOURCES.md 5a). Add 2026 once states certify.
2. Done: Nationscape 2019-2021 loaded Nov 10 (18 items, 20 votes; docs/DATA_SOURCES.md 5b). AP VoteCast: permission given Dec 5, 2026 (DECISIONS 24);
   2024 loaded Dec 5 (3 related Senate matches: student loans, Israel aid, tariffs; 150 state rows).
   Same day: member pages got source credit lines (missing for Yale since Dec 2), state pages show
   each Senate vote's date and the credit once per table.
Also open: NOTIFY_URL;
an "About this data" page; separate production server; stock-trading overlay.
Earlier Congresses: built (ingest/backfill.py, seat history on the panel); load with the deploy steps.

## Where things stand (Dec 1, 2026)
A summary for a new session picking up the work. Dated follow-ups are in `config/reminders.yaml` (they
email the maintainer); everything below is either waiting on him or done and worth knowing.

- **Installable app.** Level 1 (installs from the browser; `site/pages/install.md`) is done. Level 2,
  store listings, is the maintainer's decision and nothing is built: Google Play needs a wrapper app
  (Trusted Web Activity) and, on a personal developer account, 12 testers for 14 days before release;
  an Apple App Store listing was not recommended. No tracking either way.
- **Monitoring.** healthchecks.io (maintainer's account) checks every scheduled job, the live site
  every 30 minutes and that the live site matches GitHub (`published`); table in deploy/README.md.
  The `zip-districts` check (Mondays 08:15 UTC) may still need adding there, with
  `HEALTHCHECK_ZIP_DISTRICTS` in `.env`.
- **Off-server backups.** Daily download to the maintainer's OneDrive from his laptop's Task
  Scheduler, working since Nov 20 (deploy/README.md, "Backups"). First quarterly restore test passed
  Dec 1, 2026; next March 1, 2027, with one command: `scripts/restore_test.sh`.
- **Scope.** Congress only (Decisions that stand). State legislatures: a separate site, planned, not
  started (`docs/STATE_SITE_GUIDE.md`, SYS-31). Campaign money: links to FEC records only (DECISIONS 21). Yale climate figures: beside each member only, never
  listed for every area on a question's page (DECISIONS 22).
- **Scheduled task.** "Weekly check: 2026 ballot measure certifications" (Mondays 1:23 pm Central)
  adds certified 2026 results; recreated Dec 1, 2026 so new runs use the organization's address.
- **Claude sessions.** Attach `uscongressvsvoters/congress-congruence`. A session that already has the
  old `leducjjr/...` attached can't attach the new one (same name); it can still push through the old
  address's redirect, but can't use GitHub's API for the repository (rulesets, pull requests).
- **Nov 19 outage.** Bluehost case #E-643455; their support treats the VPS as self-managed and offered
  no analysis (see Incidents).

## Working conventions
- Tests: `pytest` (database tests need TEST_DATABASE_URL). Commit only when all tests pass.
- Give John full server commands (with `python -m ...`); his venv: `source .venv/bin/activate`.

## Incidents
- **2026-11-19, about 5 hours down (12:57 to 17:40 UTC).** The VPS stopped abruptly at 12:57 UTC (no
  shutdown in its log: the virtual machine was stopped from Bluehost's side), restarted at 13:32 UTC,
  and then got no network address from Bluehost's DHCP server (162.214.168.12) until 17:39 UTC. The
  link was up the whole time; nothing on the server failed. Bluehost's DNS page for the .org also
  showed no records that morning. Recovered without changes on our side; House runs at 14:17 and 16:17
  UTC failed and the 17:58 run caught up. Logs: `sudo journalctl -b -1 -n 60` (how the old boot ended),
  `sudo journalctl -b 0 -u systemd-networkd` (when DHCP answered). Off-server backups to the
  maintainer's OneDrive were set up the next day (deploy/README.md, "Backups").
