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
  buttons 4 px higher than the filter group. All repaired. After the repairs of part 3, a second
  look found 2 defects; see "Render and look" at the end.

## 3. Review with a fresh context

A sub-agent with a fresh context read both standards, the 9 modules, the plan, the diff of
`f369838` and the 4 screenshots. It reported 14 findings, all for rules without "prefer". The
repairs are in the next commit of `proto/2026-12-11-list-query-syntax`.

| # | File and line or screenshot | Rule | Finding | Repair | Status |
| --- | --- | --- | --- | --- | --- |
| R1 | `ListTable.tsx` placeholder; `querySyntax.ts` messages | H-20b, E-14, glossary | Placeholder and examples fixed to `empfaenger`, `betrag`, `datum`; wrong for "Regeln" and for other target groups. | `queryExamples()` builds the examples from the fields and the first item of each list; the error examples use the label of the field. | repaired |
| R2 | `querySyntax.ts` `normalizeNumber` | P-6, F-2 | A value copied from the table ("−66,87 €") gives "keine Zahl". | Accept U+2212, "€" and the no-break space. `betrag:−66,87 €` finds 1 row. | repaired |
| R3 | `ListTable.tsx` `changeFilter` | CR-6, F-1, F-8 | A filter click wrote the text from the syntax tree: ISO dates, decimal point, ASCII keys. | `replaceFieldClause()` changes only the clause of the filter; the rest of the text stays as typed. This also removes P4. | repaired |
| R4 | `2-error.png` | FL-9 | During an error, the table shows the last valid search; nothing says so. | The count line says "1–3 von 3 Buchungen, Ergebnis der letzten gültigen Suche". | repaired |
| R5 | `querySyntax.ts` `germanError` | E-8, E-14 | Each other parse error gave "Eine Klammer oder ein Anführungszeichen fehlt." | Own messages: open quote, open parenthesis, value missing at the end, "ODER" outside a group, unexpected sign; otherwise a neutral text with a repair. | repaired |
| R6 | `querySyntax.ts` messages | E-14, V-1, E-11, L-11 | The repair was "Beispiel: …", no "du", no period. | "Gib eine Zahl ein, zum Beispiel betrag>12,50." Each message ends with a period. Plan §4 and §7 corrected: V-1 sets "du". | repaired |
| R7 | help, field | CR-1, L-1, AP-9 | The English keyword `OR` in the German UI. | `ODER` is accepted and shown; `OR` still works. | repaired, confirmed by the developer (2026-12-12) |
| R8 | help | V-11, CR-1 | The help showed `empfaenger`, the column says "Empfänger". | The help shows `empfänger`; the ASCII form still works (Q3). | repaired, confirmed by the developer (2026-12-12) |
| R9 | help | H-22, V-15 | The operators were one paragraph; code wrapped; "größer und kleiner" for 4 operators. | `EuiDescriptionList`, one operator per row; `EuiCode` without wrap; "größer oder gleich". | repaired |
| R10 | help | P-8, H-16 | No type and no format of the fields. | Each field has its type and formats ("Datum: 01.01.2026, Monat: 11.2026, Jahr: 2026"). | repaired |
| R11 | toolbar | H-21 | "Suchsyntax" was after the filter group, not next to or under the field. | The link is in `helpText` of the `EuiFormRow`, under the field. | repaired |
| R12 | toolbar | CR-2, V-10 | "Suchsyntax" had no verb. | `EuiLink` "Suchsyntax anzeigen" with a documentation icon. | repaired |
| R13 | `ListTable.tsx` header; plan §10 | IM-1, CR-15 | The pages of `EuiCode`, `EuiTitle`, `EuiFieldSearch` were not named; §10 was old. | Pages read 2026-12-12 and named in the comments and in plan §10. | repaired |
| R14 | `2-error.png` | IM-1 | A delayed error is not announced. | `EuiScreenReaderLive` (polite) from the first render announces each new error. | repaired |
| R15 | `4-help.png`, own look round 2 | H-21, H-24 | The help popover covers half of the search field. | The help is a pushed `EuiFlyout` (H-11, H-21) with a title (`aria-labelledby`), focus on the title, Escape and "Schließen" in the footer (H-24). | repaired; check: focus on the title, Escape closes, focus back on the link |

Remarks of the reviewer: the token `euiFieldValueSelectionFilter.buttonLabelHint` in `i18n.ts`
had no user after P2: removed.

## Gaps in the standard

From the reviewer, for the ticket that adds the rules of a query syntax (plan §7):

- E-17 has no form for a search field with one field and no label.
- No rule for the minus in typed syntax: "-" is also "nicht".
- No rule for German keywords (`ODER`) and English grammar tokens in UI text.
- No rule for field keys: from the column title, umlauts, ASCII alias, case, glossary per target
  group.
- No rule that the app keeps the text that the end user typed (R3).
- No rule for the result during a syntax error (R4).
- H-18 (exception for search fields) and H-20b (example) give different answers for a syntax
  field. The prototype: accessible name "Buchungen durchsuchen", placeholder an example (EUI page
  of `EuiFieldSearch`: "Provide a simple example that highlights the expected syntax").
- No minimum width for a syntax field.
- No rule for the delay of a validation error while the end user types (here 700 ms) and its
  announcement.
- No rule for autocomplete as an alternative to H-21.
- The standard does not say whether an imperative rule without "must" is mandatory.

## Render and look

- Screenshots: `screenshots/1-query.png` to `screenshots/4-help.png` (round 2).
- Round 1 defects: the error line moved the buttons; "Selection" in a button name; the empty
  buttons 4 px too high. Repaired.
- Round 2 defects: the error and the help link gave 3 lines under the field (BU-10): repaired by
  the note in the count line. The help flyout pushes the page; "Spalten auswählen" then moves to a second row (TB-2, check in the build).
