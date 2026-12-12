# Brief: Rebuild the report UI prototype from the components of plugin/ui

Run: `dev/design/runs/2026-12-11-report-rebuild/`
Request of the developer (verbatim): "Going forward after creation of the components, I'd like to
rebuild the existing prototype based on the new components"

Follow-up of spec #41 (reusable EUI components, [ADR 0005](../../../adr/0005-eui-component-library.md)).

## Classification (step 1 of develop)

- UI class: K3
- Reason: the rebuild adds new pages to `plugin/ui`: the report with the tabs "Ausgaben",
  "Einnahmen", "Abweichungen" and "Prognose", inside the app frame with the side menu (PT-11).
  Question 1 of the test in `classify.md` is "yes".
- Surfaces: report UI prototype (`plugin/report-ui-prototype/`, branch
  `claude/wonderful-feynman-036dsc`). The rebuilt pages go to `plugin/ui` on `main`.
- Logic part (PT-0): yes. The model of the report (plan, actual, projection, deviations, upcoming
  payments, balance forecast) and the export of a local book into `local.json`
  (`tools/export_report_ui.py`, only on the prototype branch).

## Decisions before step 2 (developer, 2026-12-11)

- The rebuilt report lives in `plugin/ui` on `main`. Tickets and PRs follow `develop`. Real book
  data comes only through the local export; git ignores `local.json`.
- The prototype branch `claude/wonderful-feynman-036dsc` stays as a reference until the rebuild is
  merged. Then the branch is deleted. Commit `8e536b0` removed the name of a private project from
  its README.

## Context (step 2)

- Cores read: `dev/design-standard.md` yes, `dev/language-standard.md` yes
- Modules loaded: design `pages`, `charts`, `flows`, `status`, `implementation`; language `text`,
  `numbers`, `help`, `glossary`, `messages` (added after the review, for the error banner of
  `local.json`)
- Candidate patterns:
  - PT-1 Overview page: the report is one chart at full width and one card with tabs.
  - PT-4 Planned items with status: the upcoming payments of the tab "Prognose".
  - PT-7 Grouped table with trend: a view of the expenses by payee or category.
  - PT-8 Detail flyout: details of a deviation or of a payment.
  - PT-9 Event detail page: a category over plan ("Lebensmittel 18 % über Plan").
  - PT-10 List page: the tables "Abweichungen", "Kommende Zahlungen", "Variable Ausgaben laut
    Plan".
  - PT-11 App frame: the frame of all pages.
  - PT-0: the model and the export.
