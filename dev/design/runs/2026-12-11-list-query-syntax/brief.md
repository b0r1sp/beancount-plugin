# Brief: Query syntax feld:wert in the search field of lists

Run: `dev/design/runs/2026-12-11-list-query-syntax/` (first name: `2026-12-11-bql-query-mode`)
Request of the developer (verbatim): "I'd like to plan an query language mode for advanced users
with bql https://beancount.github.io/docs/beancount_query_language/ For the ui check
https://eui.elastic.co/docs/components/forms/search-and-filter/search-bar/ and
https://www.elastic.co/docs/explore-analyze/query-filter/languages/querydsl"
Attachment: a screenshot of the Kibana Agent Builder tool editor for ES|QL (code editor with
line numbers, status bar "11 lines / LIMIT 1000 rows / 1 error", parameter table, "Save & test").
The screenshot is not in the repository.

Scope change of the developer (verbatim, 2026-12-11): "Scope reduction: should work like advanced
search in jira jql, therefore this spec will enhance the base table component by EuiSearchBar mit
eigener Syntax feld:wert"

## Classification (step 1 of develop)

- UI class: K2 (after the scope change; before: K3, provisional)
- Reason: question 2 of `classify.md`. The change adds a control to an existing view: the search
  field of `ListTable` (PT-10) becomes `EuiSearchBar` with the syntax `feld:wert`. No new page.
- Surfaces: `plugin/ui/` (`ListTable`, and each list that uses it: "Buchungen", "Regeln",
  `GroupedTrendTable`).
- Logic part (PT-0): no MCP tool. The query runs in memory in the browser
  (`EuiSearchBar.Query.execute`). BQL is out of scope.

## Context (step 2)

- Cores read: `dev/design-standard.md` yes, `dev/language-standard.md` yes
- Modules loaded: design `pages`, `flows`, `prevention`, `implementation`; language `text`,
  `numbers`, `messages`, `help`, `glossary`. No `charts`: the change has no chart.
- Candidate patterns:
  - PT-10: `ListTable` gets the new search field. Each `ListConfig` gives the fields of the syntax.
  - PT-7: `GroupedTrendTable` uses `ListTable` and gets the search field without own code.
