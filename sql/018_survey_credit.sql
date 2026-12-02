-- Sources that set conditions on how their figures are shown (first: Yale Climate Opinion Maps, whose
-- written permission of Dec 1, 2026 is recorded in docs/DATA_SOURCES.md, section 8).
--
-- credit: shown beside every figure from the source and wherever its figures appear:
--   {"line": "Source: ...", "url": "...", "legend": "...", "citations": ["...", ...]}
--   null for sources that ask for nothing beyond the usual link to the source.
-- area_table: false when the source's figures may be shown only beside each member (member, state
--   and compare pages), not listed for every state and district together on a question's page,
--   which would amount to republishing the source's table.
alter table core.survey add column credit jsonb;
alter table core.survey add column area_table boolean not null default true;
