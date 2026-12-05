---
title: Sources
description: Where every voting record, survey and population figure on this site comes from, how often it is updated, and links to the originals.
---
# Sources

<p class="lede">Everything on this site comes from public records and published surveys. This page
lists each source, what we take from it, how often we check it, and where to find the original.</p>

<p class="coverage" data-coverage></p>

[TOC]

## Voting records

### House of Representatives {#house}

**Source:** the Office of the Clerk of the U.S. House, which publishes an official record of every
roll-call vote: [clerk.house.gov/Votes](https://clerk.house.gov/Votes).

**What we use:** for each vote, the question, the result, the date, the bill, and how each
representative voted (Yea, Nay, Present or Not Voting).

**How often:** checked every 2 hours. Each vote is checked before it is stored: every member's vote
must add up to the Clerk's published totals.

**Earlier votes:** the Clerk's files from 2003 on. The Clerk's files before 2003 name representatives
without the ID that matches a vote to a member, and there are none before 1990, so House votes from
1973 to 2002 come from [Voteview](https://voteview.com), which has the IDs. A vote from before 1990
links to its Voteview page, since the Clerk's site has none. Their totals match the
Congressional Research Service's published counts. In 1993–94, delegates could vote in the Committee
of the Whole; their votes are shown, but as the official totals do, those totals leave them out.

### Senate {#senate}

**Official source:** the U.S. Senate's roll-call records:
[senate.gov](https://www.senate.gov/legislative/votes_new.htm).

**What we use:** the Senate's own roll-call files, the same official record, for each vote: the
question, the result, the date, the bill, and how each senator voted. Each vote is checked before it
is stored: every senator's vote must add up to the Senate's published totals.

**How often:** checked daily. We download them slowly, a few seconds apart, as the Senate's website
asks of automated downloads. Every Senate vote of 2026 so far has been loaded from the Senate's own
files this way, and each new vote is added the morning after it's posted.

**Votes not yet loaded from the Senate's files** come from [Voteview](https://voteview.com), a
long-running research project at UCLA that republishes every Senate and House roll call. Voteview can
be days to weeks behind the official record. When the Senate's own file for a vote is loaded, it
replaces the Voteview copy. Earlier Senate votes, from 1973, also come from Voteview; those before 1989,
when senate.gov's own records begin, link to their Voteview page. Voteview occasionally still lists a
senator who had left (resigned or died) as "not voting" while their successor votes; where the member
list shows they weren't serving that day, that entry is left out. Each vote on
this site says which record it came from, and the footer of every page shows how current each
chamber is.

**Paired and announced votes:** a senator who is absent can "pair" with one on the other side or
announce a position. These aren't counted in the official tally, so we treat them as not voting, as the
Senate does.

### The historical record, 1789–1972 {#historical-record}

**Source:** [Voteview](https://voteview.com), which has every recorded House and Senate vote from the
1st Congress in 1789, compiled from the official records of Congress.

**What we use:** for each vote, the question, the result, the date and how each member voted, plus
Voteview's list of who was a member when. These votes are shown in their own section,
[the historical record](history/), with each vote linked to its Voteview page. There were no surveys
of what people wanted back then, so these votes aren't compared with anything; they're there so you
can see a member's whole record.

**How often:** loaded once, in November 2026. Voteview's records this old rarely change.

### Members of Congress {#members}

**Source:** [congress-legislators](https://github.com/unitedstates/congress-legislators), a public
dataset of every member's terms, seats, parties and official IDs, maintained by volunteers and widely
used by news organizations and researchers.

**How often:** checked daily, so new members appear before their first vote.

**How we use it:** every vote is matched to the seat the member held **on the day of the vote**, so
redrawn districts, special elections and moves between the House and Senate are handled correctly.

**Corrections:** a few members who arrived by special election are listed as starting on the
Congress's opening day. Where an official record gives the real date, we use it, so time in office
isn't overstated. Each correction and its source is listed in
[the corrections file](https://github.com/uscongressvsvoters/congress-congruence/blob/main/config/term_corrections.yaml).

### Bills {#bills}

Bill names and links go to [Congress.gov](https://www.congress.gov/), the official site for federal
legislation, run by the Library of Congress.

**What we use:** for each bill with a recorded vote, its official title, its policy area and the
subject tags the Library of Congress assigns (for example, "Immigration status and procedures"), from
the [Congress.gov API](https://api.congress.gov/). Search uses them, so a search for a topic finds
bills whose names don't mention it.

**How often:** checked daily for bills with new votes, and every bill again each month, since subject
tags are added over time.

## Surveys of what people want {#surveys}

We compare votes with what people said in independent, published surveys. We use more than one survey
organization, and we **show each one separately**, never combined into a single score, so you can see
where they agree.

**Who was asked differs by source:** most surveys here ask all adults, because members of Congress
represent everyone where they live, not only voters; some ask registered voters only; ballot measures
are votes actually cast. Each source below says which, and so does every comparison on the site.

We only compare a vote with a survey question when both are about the same proposal. See
[Methods](methods.html) for how votes and questions are matched. Other surveys we've looked at, and why
each is or isn't used yet, are listed [below](sources.html#not-used).

### How people were found, and who answered {#who-answered}

**Most respondents are rewarded for taking part.** Almost every survey here is done online, and nearly
all of them give respondents points, gift cards, small cash payments or a chance to win a prize. That
is normal for modern polling, and it doesn't make a survey wrong by itself. What matters is who ends up
answering, and whether the survey corrects for it.

**How people get into a survey differs.** Some sources take people who signed up to an online panel
(an *opt-in* panel). Others invite only people chosen at random, by phone, text or mail, so no one
can volunteer. Each source below says which.

**Weighting, and what it can't fix.** Every survey here *weights* its answers. People from groups that
answered less often count a little more, so the total matches the Census on age, sex, race, education
and similar traits. Weighting can only correct traits that were measured. If the people who answered
differ in other ways (for example, if they follow politics more closely than their neighbors), the
weights can't fix that. The 90% range shown with each estimate covers the sampling error. It doesn't
cover this kind of error.

**See for yourself.** For the two surveys whose answers are published person by person (the
Cooperative Election Study and Nationscape), we count who answered by sex, age, race and ethnicity,
and education. We show each group three ways: as counted, after the survey's weights, and its share of
adults living there according to the Census. The nationwide tables are below. Each state's page has the
same table for that state, under "What people told surveys". The other sources publish only their
results, so we link to their own tables instead.

### Cooperative Election Study {#cooperative-election-study}

**Who runs it:** a consortium of universities led by Harvard University and Tufts University, fielded by
YouGov. Its website is at [Tufts University](https://tischcollege.tufts.edu/ces) (formerly
cces.gov.harvard.edu); its data are published on [Harvard Dataverse](https://dataverse.harvard.edu/dataverse/cces).

**What it is:** one of the largest academic surveys of U.S. adults, run every year since 2006. Each
year it asks whether people support specific actions Congress has voted on.

**Who was asked:** adults (18 and over), whether or not they're registered to vote.

**What we use:** each person's state, House district and answers, with the survey's own weights.
House districts have only a few dozen respondents each, so we estimate each district's opinion with
help from statewide answers; see [Methods](methods.html#estimates-ces).

**How people were found:** YouGov draws a random sample of U.S. adults from Census data, then matches
each person in it to the most similar member of its online opt-in panel. Some respondents are recruited
through online ads or another survey company. YouGov panel members earn points for each survey, which
they can exchange for gift cards and other rewards. The answers are weighted on gender, age, race,
Hispanic origin and education, then on voter registration, vote choice and other traits
([methodology](https://tischcollege.tufts.edu/research-faculty/research-centers/cooperative-election-study/about-methodology);
[FAQ](https://cces.gov.harvard.edu/frequently-asked-questions.md)).

**Who answered, nationwide** (each state's page has its own table):

<div data-who-answered="Cooperative Election Study"><p class="note">Loading…</p></div>

**Data:** published openly on [Harvard Dataverse](https://dataverse.harvard.edu/dataverse/cces).

**Loaded on this site:**

<div data-surveys="Cooperative Election Study"><p class="note">Loading the list…</p></div>

### Program for Public Consultation {#program-for-public-consultation}

**Who runs it:** the Program for Public Consultation at the University of Maryland's School of Public
Policy. [publicconsultation.org](https://publicconsultation.org/)

**What it is:** surveys in which people are given brief background on a proposal before saying whether
they favor or oppose it. Its 2026 "Common Ground in the Battlegrounds" series surveyed 11 competitive
states and 28 competitive House districts, with samples of several hundred to 2,000 people in each.
Respondents come from online panels and are weighted to Census figures.

**Who was asked:** adults (18 and over), whether or not they're registered to vote.

**What we use:** the published results for each state and district, taken from the questionnaires on
[vop.org](https://vop.org/battlegrounds-aggregate/), with each sample's size and margin of error.
Only members from the states and districts it surveyed get these comparisons.

**How people were found:** from several online opt-in panels, including Cint, Dynata and Prodege.
The answers are weighted to the Census on age, race, ethnicity, gender, education, household income,
marital status and home ownership, with party affiliation checked against voter registration data
([survey pages](https://vop.org/battlegrounds-aggregate/)). Groups that tend to respond less are
invited more often, and respondents are offered cash or cash-equivalent incentives
([methodology](https://publicconsultation.org/methodology/)).

**Who answered:** the program publishes its results and methods but not who answered by group, so there
is no table of respondents here. Each state's and district's sample size and response rate are on its
page at [vop.org](https://vop.org/battlegrounds-aggregate/).

**Loaded on this site:**

<div data-surveys="Program for Public Consultation"><p class="note">Loading the list…</p></div>

### Democracy Fund + UCLA Nationscape {#democracy-fund-ucla-nationscape}

**Who runs it:** the Democracy Fund Voter Study Group and UCLA.
[voterstudygroup.org/data/nationscape](https://www.voterstudygroup.org/data/nationscape)

**What it is:** a survey of about 6,250 people a week from July 2019 to February 2021, nearly half a
million interviews in all, conducted online and weighted to Census figures. Respondents said whether
they agree or disagree with specific policy proposals.

**Who was asked:** adults (18 and over), whether or not they're registered to vote.

**What we use:** the answers to the proposals Congress actually voted on, from the published data
files, pooled across the weeks each question was asked. Its size allows an estimate for nearly every
congressional district. Districts are as drawn for the 116th Congress (2019-2020), which the 117th
also used everywhere except North Carolina, so North Carolina's representatives are compared only on
votes from 2019-2020.

**How people were found:** from Lucid, a market-research platform that sends people from online
panels to the survey, with quotas on age, gender, race and ethnicity, region, income and education.
Everyone had to pass an attention check. The answers are weighted to the Census's adult population on
gender, region, race, Hispanic ethnicity, income, education, age, language, place of birth and
urban or rural home, and to the 2016 presidential vote. The project's methodology report doesn't say
how respondents were rewarded
([methodology and representativeness report](https://www.voterstudygroup.org/uploads/reports/Data/Nationscape-Methodology-Representative-Assessment-2021Dec.pdf)).

**Who answered, nationwide** (each state's page has its own table):

<div data-who-answered="Democracy Fund + UCLA Nationscape"><p class="note">Loading…</p></div>

**Loaded on this site:**

<div data-surveys="Democracy Fund + UCLA Nationscape"><p class="note">Loading the list…</p></div>

### University of Texas / Texas Politics Project {#texas-politics-project}

**Who runs it:** the Texas Politics Project at the University of Texas at Austin, which polls registered
Texas voters several times a year, conducted online by YouGov.
[texaspolitics.utexas.edu](https://texaspolitics.utexas.edu/polling-data-archive)

**What it is:** about 1,200 registered Texas voters per poll, weighted to the state's voters. Most of its
questions are about Texas, but some ask about federal laws and actions.

**Who was asked:** registered voters only.

**What we use:** the published statewide results (the "topline" for each poll) for the few questions
that a Senate vote answers, with each poll's margin of error. "Neither" and "don't know" answers are
left out, as with every survey here. The polls cover Texas only, so only Texas's two senators get these
comparisons; House districts have too few respondents. Each question links to the poll's published
results.

**How people were found:** YouGov interviews members of its online opt-in panel and picks those who
best match a sample of Texas registered voters drawn from Census data, on gender, age, race and
education. YouGov panel members earn points they can exchange for rewards
([YouGov panel](https://yougov.com/en-us/about/panel)). The answers are weighted on age, gender,
race and ethnicity, education, home ownership and the 2024 presidential vote. Each poll's methods are
on its page in the [polling data archive](https://texaspolitics.utexas.edu/polling-data-archive).

**Who answered:** each poll's published crosstabs show its results by gender, race, age, education and
other groups, and each poll's data file can be downloaded, both from the
[polling data archive](https://texaspolitics.utexas.edu/polling-data-archive).

**Data:** the project makes its results and data [available for public use](https://texaspolitics.utexas.edu/polling-data-archive).

**Loaded on this site:**

<div data-surveys="Texas Politics Project"><p class="note">Loading the list…</p></div>

### University of New Hampshire Survey Center {#unh-survey-center}

**Who runs it:** the Survey Center at the University of New Hampshire, which runs the Granite State Poll
(New Hampshire), the Pine Tree State Poll (Maine), the Green Mountain State Poll (Vermont), the Bay
State Poll (Massachusetts), the Ocean State Poll (Rhode Island) and the Nutmeg State Poll
(Connecticut), and sometimes asks all six states the same questions at once (its States of Opinion
Project). [cola.unh.edu/unh-survey-center](https://cola.unh.edu/unh-survey-center)

**What it is:** online polls of each state's adults, drawn from panels recruited at random by phone,
text and mail, and weighted to Census figures and the state's 2024 results. Samples run from about 500
to 2,700 people.

**Who was asked:** adults (18 and over), whether or not they're registered to vote.

**What we use:** the published statewide results for the few questions that a vote in Congress answers,
with each poll's margin of error, widened by the design effect where the poll reports one. "Neutral" and "don't
know" answers are left out. Results are statewide, so they're compared with each state's two senators,
and with Vermont's one House member (an at-large seat covering the whole state); never with members for
a single district. Each question links to its poll's published results.

**How people were found:** only people chosen at random can join, so no one can sign themselves up.
The Survey Center selects and recruits its panelists at random through phone, text and mail surveys
([States of Opinion Project](https://cola.unh.edu/unh-survey-center/projects/states-opinion-project);
[panel FAQ](https://cola.unh.edu/unh-survey-center/faq/web-panel-faq)). Each completed survey enters
the respondent in a quarterly drawing for a gift card. The answers are weighted to Census figures and
the state's 2024 results.

**Who answered:** each poll's release, in the
[Scholars' Repository](https://scholars.unh.edu/survey_center_polls/), gives its methods and its
results by group.

**Data:** the polls and their full results are published openly in the
[University of New Hampshire Scholars' Repository](https://scholars.unh.edu/survey_center_polls/).

**Loaded on this site:**

<div data-surveys="UNH Survey Center"><p class="note">Loading the list…</p></div>

### Yale Climate Opinion Maps {#yale-program-on-climate-change-communication}

**Who runs it:** the Yale Program on Climate Change Communication (YPCCC) at Yale University.
[Yale Climate Opinion Maps](https://climatecommunication.yale.edu/visualizations-data/ycom-us/)

**What it is:** model-based estimates of the share of adults in every state and congressional district
who support climate and energy policies. They aren't separate surveys in each area: YPCCC combines its
large national surveys with Census, election and other data in a statistical model to estimate each
area's opinion. YPCCC gives the margin of error as plus or minus seven to nine percentage points,
depending on the size of the area.

**Who was asked:** adults (18 and over), in YPCCC's national surveys.

**What we use:** the 2025 estimates for four policies, each shown only beside a closely related vote in
Congress, as a **related** vote: shown, but never counted in any score, because the policy asked about
and the bill voted on aren't the same. The figures appear on each member's page beside how they voted,
never combined with other sources, and we don't offer YPCCC's data for download: its figures are left
out of the site's CSV files. We show them with
YPCCC's written permission of December 1, 2026. Questions with no closely related vote, such as a
carbon tax, aren't used.

**How we range the estimates:** we use YPCCC's stated margin of error, seven points for states and nine
for districts, and show the likely range at the same 90% level as every other source here. When that
range crosses 50%, the area is "too close to call".

**Who answered:** YPCCC publishes estimates for each area, not who answered, so there is no table of
respondents here.

**Please cite:** Howe, P. D., Mildenberger, M., Marlon, J. R., & Leiserowitz, A. (2015). Geographic
variation in opinions on climate change at state and local scales in the USA. *Nature Climate Change*.
doi:10.1038/nclimate2583. And: Marlon, J. R., Wang, X., Bergquist, P., Howe, P., Leiserowitz, A.,
Maibach, E., Mildenberger, M., and Rosenthal, S. (2022). Change in US state-level public opinion about
climate change: 2008–2020. *Environmental Research Letters* 17(12), 124046.

*The YPCCC bears no responsibility for the analyses or interpretations of the data presented here.*

**Loaded on this site:**

<div data-surveys="Yale Program on Climate Change Communication"><p class="note">Loading the list…</p></div>

<span id="ap-votecast"></span>

### AP VoteCast {#the-associated-press-and-norc-at-the-university-of-chicago}

**Who runs it:** The Associated Press, with the survey conducted by NORC at the University of Chicago.
[AP VoteCast 2024](https://apnorc.org/projects/ap-votecast-2024-general-election/)

**What it is:** a survey of 139,938 registered voters in all 50 states, from October 28 to November 5,
2024, ending as polls closed on Election Day. People were drawn at random from state voter
registration lists (in 44 states) and from NORC's probability-based AmeriSpeak panel, and about two
thirds of the interviews came from online opt-in panels, to reach enough people in every state. Most
answered online; about 4,800 by phone. NORC weights the answers to the registered voters in each
state; we use the state weights it released after the final vote count.

**Who was asked:** registered voters, including those who didn't vote.

**What we use:** three questions on proposals the Senate voted on, from about 37,600 people who were
asked them (about a quarter of the sample; at least 150 in every state): canceling student loan debt
for more people, continuing aid to Israel in its war against Hamas and Hezbollah, and increasing taxes
on imported goods. VoteCast has no figures for congressional districts, so each state's figure is
shown beside its two senators' votes on its member pages and state page. Each vote is a **related**
vote: shown, but never counted in any score, because the question and the vote aren't the same. Two
of the votes were in 2023 and 2025, not the year of the survey, so every comparison shows the date of
the vote.
Each state's figure is estimated the same way as for the other surveys here
([how](methods.html#estimates-votecast)). We show them with AP-NORC's written permission of December 5, 2026,
on their own, never combined with other sources, and we don't offer VoteCast's data for download: its
figures are left out of the site's CSV files.

Left out: aid to Ukraine (the Senate only voted on it bundled with aid to Israel and Taiwan), and
questions on abortion, marijuana, gender-affirming care for minors and asylum, which had no Senate
vote of their own.

**Who answered:** we don't show a table of respondents for VoteCast; AP-NORC's
[methodology](https://apnorc.org/projects/ap-votecast-2024-general-election/) describes its sample.

**Credit:** AP VoteCast conducted by NORC at the University of Chicago. 2024 General Election.
[apnorc.org](https://apnorc.org/projects/ap-votecast-2024-general-election/)

**Loaded on this site:**

<div data-surveys="The Associated Press and NORC at the University of Chicago"><p class="note">Loading the list…</p></div>

## State ballot measures {#state-ballot-measures}

**What they are:** questions a state's voters decided themselves on the ballot, such as a
constitutional amendment. These aren't surveys: they are certified counts of votes actually cast, so
there is no sample and no margin of error.

**Who was asked:** voters themselves: these are the votes actually cast, not a survey.

**What we use:** each measure's certified statewide Yes and No totals, as compiled by
[Ballotpedia](https://ballotpedia.org/2024_ballot_measure_election_results), with a link to each
measure's own page. A statewide result is compared only with members who represent the whole state:
senators, and the representative of a state with a single House seat. Representatives of states with
several districts aren't compared, because a statewide result doesn't say what their own district voted.

**How they're shown:** no ballot measure asks exactly what a bill in Congress does, so every
comparison is marked as a **related vote** and none is counted in a member's score. For example,
several states amended their constitutions in 2024 to say only U.S. citizens may vote; the SAVE
America Act in Congress would also require documents proving citizenship to register. Measures with
no matching vote in Congress (for example on abortion or the minimum wage) are left out.

**Loaded on this site:**

<div data-surveys="State ballot measures"><p class="note">Loading the list…</p></div>

## Population {#population}

**Source:** the Census Bureau's American Community Survey, 1-year estimates for every state and House
district, from [api.census.gov](https://www.census.gov/data/developers.html):

- **Residents:** total population (table [B01003](https://data.census.gov/table/ACSDT1Y2025.B01003)).
- **U.S. citizens:** residents minus those who are not U.S. citizens (table
  [B05001](https://data.census.gov/table/ACSDT1Y2025.B05001), citizenship status).
- **Citizens 18 and over:** the citizen voting-age population (table
  [B29001](https://data.census.gov/table/ACSDT1Y2025.B29001)).

**Years:** the 2025 figures for the 119th Congress's districts (2025–26) and the 2023 figures for the
118th's (2023–24).

**How we use it:** to show how many people each member represents, how many of them are U.S. citizens
and citizens 18 and over, and how many a survey reached. Each year's figures are matched to the district
lines in use at the time. These are the Census Bureau's own estimates, shown as published. Puerto Rico's
citizenship figures are in separate tables and aren't shown.

**How often:** a new year's figures are released each September and loaded automatically.

## Members' contact details and ZIP codes {#contact}

**Contact details:** each serving member's official website, contact form, Washington office phone and
address, and their offices back home come from the public
[congress-legislators](https://github.com/unitedstates/congress-legislators) list, refreshed daily
with the member list. Offices sometimes move before the list catches up; a member's own website has
the latest.

**ZIP codes:** "Find your members by ZIP code" uses the Census Bureau's
[relationship file](https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/) between
congressional districts and ZIP Code Tabulation Areas, the Census Bureau's area version of ZIP codes.
Many ZIP codes cross district lines; the lookup shows each district that holds at least 1% of the ZIP
code's land, with its share. Some ZIP codes, such as P.O. boxes, have no area of their own. To check by
full address, use [the House's lookup](https://www.house.gov/representatives/find-your-representative).
District lines are the current Congress's. They change when a new Congress begins: for every state after
each census, and in between where states redraw. The new lines are loaded as soon as the Census Bureau
publishes them, and used from the day the new Congress begins.

## The map of states {#map}

The map on the [States](state.html) page is drawn from the Census Bureau's cartographic boundary files,
as packaged by the open-source [us-atlas](https://github.com/topojson/us-atlas) project (ISC license),
with Alaska and Hawaii shown as insets. It's a picture for choosing a state; it shows no data.

## Other surveys: their status {#not-used}

Why isn't a particular survey here? A survey can be used only if it asks people
about a **specific proposal Congress voted on**, has **enough people in each state or district** to say
what that area wanted, comes from an **independent** organization, and **publishes its data** so anyone
can check it. This list is updated as things change; last reviewed November 16, 2026.

### Being looked into

- **NORC Civic Health & Elections Project** (NORC at the University of Chicago): a survey of registered
  voters in all 50 states the week before the 2026 midterm election, with a public dataset. We're
  checking whether any of its questions ask about proposals Congress has voted on.
- **Other statewide university polls** (for example Marist, Quinnipiac, Siena and Marquette Law
  School): these publish detailed results and occasionally ask about a specific bill. Each covers one
  state at a time and asks such questions only now and then, so they're added one question at a time,
  where one clearly matches a vote, as with the [Texas Politics Project](sources.html#texas-politics-project)
  and [UNH Survey Center](sources.html#unh-survey-center) questions above. Reviewed so far: Quinnipiac's
  Pennsylvania polls (no questions on federal bills), Siena's New York poll and Marquette's Wisconsin
  polls (mostly about a bill's effects rather than support for it; one Marquette question on health
  insurance subsidies is a possible match, still being checked).

### Not used

- **National-only surveys**, such as the American National Election Studies, the General Social Survey,
  Pew Research Center, Gallup and KFF: excellent surveys, but they interview too few people in each
  state or district to say what that area wanted, and many ask about attitudes, not specific bills.
- **America's Political Pulse** (Polarization Research Lab) and the **VOTER Survey** (Democracy Fund
  Voter Study Group): well-run surveys that track attitudes and values over time, not support for
  specific bills, so their answers can't be compared with votes.
- **Polls paid for by campaigns, parties or advocacy groups**, of any political leaning: left out so the
  site stays independent, however good the poll.
- **Polls run for newspapers and TV stations** (for example the Glengariff Group's Michigan polls for
  WDIV and The Detroit News): left out. Their questions are written for news coverage, often in the
  middle of a story, and their methods and full results are published less consistently, so we use
  polls from universities and research organizations instead.
- **Paid subscription trackers** (for example Morning Consult's state data): their figures can't be
  published or checked by readers.

## Updates and corrections {#updates}

Every downloaded file is kept unchanged, so any figure can be rebuilt and checked, and the code that
does it is [public]({{source_url}}). If you find an
error, please tell us at <span data-email="corrections">corrections (at) {{email_domain}}</span>.
