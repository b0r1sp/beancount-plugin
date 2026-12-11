# Brief: Query mode with BQL for advanced users

Run: `dev/design/runs/2026-12-11-bql-query-mode/`
Request of the developer (verbatim): "I'd like to plan an query language mode for advanced users
with bql https://beancount.github.io/docs/beancount_query_language/ For the ui check
https://eui.elastic.co/docs/components/forms/search-and-filter/search-bar/ and
https://www.elastic.co/docs/explore-analyze/query-filter/languages/querydsl"
Attachment: a screenshot of the Kibana Agent Builder tool editor for ES|QL (code editor with
line numbers, status bar "11 lines / LIMIT 1000 rows / 1 error", parameter table, "Save & test").
The screenshot is not in the repository.

## Classification (step 1 of develop)

- UI class: K3 (provisional; question Q1 of the grilling confirms it)
- Reason: question 1 of `classify.md`. The largest visible part is a new view: a query editor
  with a result table. A switch "Einfach / BQL" in the search field of a list (PT-10) alone would
  be K2.
- Surfaces: `plugin/ui/` (catalog page today, the report UI later). The chat already has BQL
  through the MCP tool `run_query`.
- Logic part (PT-0): yes. Run BQL read-only, with a row limit, a time limit and the position of a
  syntax error. A way for the UI to reach the book (no server serves `plugin/ui/` today, spec #41
  "Out of scope").

## Context (step 2)

- Cores read: `dev/design-standard.md` yes, `dev/language-standard.md` yes
- Modules loaded: design `pages`, `flows`, `prevention`, `implementation`; language `text`,
  `numbers`, `messages`, `help`, `glossary`. `charts` only if Q6 (chart of the result) is "yes".
- Candidate patterns:
  - PT-0: the run of a query (server side), the tool messages.
  - PT-10: the result table (`ListTable` with columns from the result), and the search field of a
    list for the K2 variant.
  - PT-11: the frame of the page.
  - PT-5 (structure only): an editor above, the matching rows below.
  - New pattern candidate PT-12 "Query editor with result" if no pattern fits.
