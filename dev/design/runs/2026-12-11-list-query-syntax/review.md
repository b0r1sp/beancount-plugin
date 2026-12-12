# Review: Query syntax feld:wert in the search field of lists

Object of the review: branch `proto/2026-12-11-list-query-syntax`, commit `f369838`, catalog page
`#buchungen`. Screenshots: `screenshots/1-query.png` to `screenshots/4-help.png`.

## 1. Automatic check

Command: `python3 tools/check_ui_standard.py plugin/ui/src/list/ListTable.tsx plugin/ui/src/list/querySyntax.ts plugin/ui/src/list/hashQuery.ts plugin/ui/src/i18n.ts plugin/ui/src/catalog/Catalog.tsx`
Result: 0 findings in 5 files.

Other checks:

- `npx tsc --noEmit`: no error.
- `npx vitest run`: 12 test files, 113 tests passed (the existing tests of `ListTable`, including
  the filter tests of FL-9).
- `node tools/ui_look.mjs "http://localhost:5173/#buchungen?q=betrag%3E12x"`: no console error, no
  horizontal overflow, no cut or clipped text, no control without a name.

## 2. Checklist

**Classification and context**

- [x] Is the UI class correct? Yes: K2, a control in an existing view (`classify.md`, question 2).
- [x] Did you load each module that the load matrix names? Yes: design `pages`, `flows`,
  `prevention`, `implementation`; language `text`, `numbers`, `messages`, `help`, `glossary`.
- [x] Does the design use the pattern and the base from the plan? Yes: PT-10, `ListTable`.

**Text (CR-1 to CR-3, CR-6)**

- [x] Is all UI text German (Austria), in sentence case? Yes. The field keys and the operator `OR`
  are syntax, shown with `EuiCode`. The EUI token `euiFieldValueSelectionFilter.buttonLabelHint`
  ("Selection") was found in the first look and is now "Auswahl"; with P2 the component no longer
  uses it.
- [x] Does each button have a verb and a noun? "Filter zurücksetzen", "Spalten auswählen": yes.
  "Suchsyntax" is a link to help, a noun as in H-21 (documentation icon); see part 3.
- [x] Are amounts, dates and account names in the format of section 17? Yes in the table
  (`format.ts`). In the field, the end user types German values (Q4); after a filter click the
  text shows ISO dates (P4, accepted for the first ticket).

**Structure**

- [x] Is the view within the budget? BU-4: 0 primary buttons in the toolbar. BU-10: 1 line under
  the field. BU-11: 3 paragraphs in the help popover.
- [x] Is no anti-pattern AP-1 to AP-15 present? Yes. AP-8: the error is at the field, not in a
  toast. AP-15: the toolbar uses `euiTheme.size.xxl`, no fixed value.
- [x] Does each area that can be empty have an empty state? Yes, unchanged: "Keine Buchungen
  gefunden" with "Filter zurücksetzen" (ST-2).
- [x] Is there one primary action for each group? Yes, unchanged (page header).
- [x] Does the code use each EUI component as its page shows (CR-15)? `EuiSearchBar` is not used
  as a component, only its `Query` (P1, developer decision). `EuiFormRow` with `isInvalid` and
  `error`, `EuiFilterButton` with `numFilters`, `hasActiveFilters`, `numActiveFilters`.

**Charts and tables**

- [ ] Chart title, chart name: not applicable, no chart.
- [x] Are amounts right-aligned, with digits of equal width? Yes, unchanged (`ListTable`).

**Errors and flows**

- [x] Does each error use the pattern of its type? Yes: a wrong query is a validation error (E-3),
  shown with the validation pattern at the field (E-17).
- [ ] Preview of a flow that writes (FL-6): not applicable, the search does not write.
- [ ] Confirmation or undo (FL-1): not applicable.

**Render and look**

- [x] Did you look at the screenshot of each variant? Yes, 2 rounds. Round 1 found: the error line
  moved the buttons; the English word "Selection" in the name of a filter button; the empty
  buttons 4 px higher than the filter group. All repaired. Round 2: no defect found; the search
  field is narrower when the filter buttons show their counts, which is correct.

## 3. Review with a fresh context

Filled after the report of the sub-agent.
