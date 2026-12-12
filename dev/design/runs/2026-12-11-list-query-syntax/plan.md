# Plan: Query syntax feld:wert in the search field of lists

Status: step 5 (grilling) done, 2026-12-11. The developer accepted Q1 to Q7 ("All yes"). The first draft (BQL query page, K3) is in the git
history of this file. The developer reduced the scope on 2026-12-11.

## 1. Goal

- End user: an advanced end user of each target group who searches a long list often. Open: Q1.
- Time of the end user: some seconds to some minutes for one search; often.
- Primary goal: find the rows of a list with combined conditions in one line, for example
  `empfaenger:billa betrag>100 datum>=01.01.2026 -status:offen`.
- Secondary goals: the simple search stays as it is (free text, filter buttons); a reload or a
  link keeps the search (Q7).

## 2. Pattern and base

- Pattern: PT-10 (`dev/design/patterns.md`). The toolbar of `ListTable` changes. PT-7
  (`GroupedTrendTable`) gets the change through `ListTable`.
- Base in the code: `plugin/ui/src/list/ListTable.tsx` and `types.ts` — adapt. `EuiFieldSearch`
  and the own filter buttons become one `EuiSearchBar` with `box.schema` and `filters`.
- Data source: the items of the list in memory. `EuiSearchBar.Query.execute`. No MCP tool.

## 3. Layout

Toolbar of `ListTable`, one row, from left to right (Q2):

1. `EuiSearchBar`, full width. The placeholder shows one example (H-20b). The free text searches
   `searchFields` as today.
2. The filter buttons of `config.filters` as `field_value_selection` filters of the same bar. A
   click writes `status:offen` into the text; a typed `status:offen` marks the button (FL-9).
3. "Filter zurücksetzen" when the query is not empty (FL-9).
4. "Spalten auswählen" (unchanged).

Under the bar:

- A link "Suchsyntax" with a documentation icon (H-21). It opens the `hint` popover: the fields of
  this list with their type, the operators and 3 examples (H-22, BU-11).
- When the query has an error: one line in the danger color under the bar, connected with
  `aria-describedby` (E-17, REF-E9). The table keeps the last valid result.

The count line, the table, the pagination and the empty states do not change (TB-2, CR-9, ST-2).

## 4. UI text

| Element | Text (German) | Rule |
| --- | --- | --- |
| Placeholder | empfaenger:billa betrag>100 | H-18, H-20b |
| Accessible name of the field | Buchungen durchsuchen (today the placeholder of `ListTable`) | H-18, A-4 |
| Link to the help | Suchsyntax | H-21 |
| Title of the help popover | Suchsyntax der Buchungen | H-22 |
| Unknown field | „foo“ ist kein Feld dieser Liste. Felder: datum, empfaenger, konto, betrag, status. | E-12 to E-14 |
| Wrong value | „12,5x“ ist kein Betrag. Beispiel: betrag>12,50 | E-12 to E-14, P-8 |
| Wrong date | „32.01.2026“ ist kein Datum. Beispiel: datum>=01.01.2026 | E-12 to E-14, F-8 |
| Syntax error | Die Suche ist unvollständig. Eine Klammer oder ein Anführungszeichen fehlt. | E-12 to E-14 |
| No results | Keine Buchungen gefunden / Keine Buchung passt zur Suche. / Filter zurücksetzen | ST-2 |

The texts do not address the end user. The language standard has no rule for "Sie" or "du"
(gap, section 7). `plugin/ui/src/i18n.ts` uses "du" ("Du bist in einem Dialog.").

## 5. Rules that apply

| Rule | How the design applies it |
| --- | --- |
| CR-1, L-1 | All text German. The field keys are German words in ASCII. The EUI error texts are replaced. |
| CR-5, E-12 to E-14, E-17 | The error shows at the field, with the problem and an example. Not in a tooltip, not in a toast (AP-8). |
| CR-6, F-1, F-8, P-6, P-8 | The end user types amounts and dates in the German format. ISO dates and a decimal point also work. |
| CR-9, TB-2 | The count line counts the rows after the search, as today. |
| CR-15, IM-1 | Section 10. |
| FL-9 | The active filters show in the bar and on the buttons. "Filter zurücksetzen" clears both. |
| H-16 to H-23 | No important help in the placeholder. The syntax help opens from a documentation icon next to the field. |
| P-2 | The simple search stays: free text and buttons work without the syntax. |
| ST-2 | The empty state "no results" with "Filter zurücksetzen", as today. |

## 6. Budget

| Budget | Value in this design | Maximum |
| --- | --- | --- |
| BU-10 | 1 line under the field (the error) | 2 |
| BU-11 | 3 paragraphs in the help popover: fields, operators, examples | 3 |
| BU-4 | 0 primary buttons in the toolbar | 1 |

## 7. Conflicts and gaps

| Rule or gap | Conflict | Decision of the developer |
| --- | --- | --- |
| Gap | No rule for a query syntax in a search field: field keys, operators, error at the field. | Q3 to Q6: the ticket adds the rules to PT-10 and `help.md` |
| REF-E9 | The EUI page sends a generic search to `EuiFieldSearch`. This design uses `EuiSearchBar` for a generic list, because it has a syntax. IM table: "`EuiSearchBar` only for a query syntax". | no conflict: the list has a syntax now |
| F-12, AP-6 | The value of `konto:` is the short name or the path? | Q3: both |
| Gap | No rule for the form of address ("Sie" or "du") in `text.md`. `src/i18n.ts` uses "du". | the texts avoid it |

## 8. Prototype

- Needed: yes, UI, sub-shape A (in the existing page `#buchungen` of the catalog).
- Branch: `proto/2026-12-11-list-query-syntax`
- Variants: A only (Q2). Variant B (a switch "Einfach" / "Erweitert" as in Jira) is not
  selected.

### Result of the prototype (2026-12-12)

Built on the local branch `proto/2026-12-11-list-query-syntax` in the catalog page `#buchungen`:
`plugin/ui/src/list/querySyntax.ts`, `hashQuery.ts`, changes in `ListTable.tsx`, `i18n.ts`,
`catalog/Catalog.tsx`. Screenshots: `screenshots/` of this run folder.

Checks:

- `npx tsc --noEmit`: no error.
- `tools/ui_look.mjs` on `#buchungen?q=betrag>12x`: no console error, no overflow, no cut or
  clipped text, no control without a name.
- `tools/check_ui_standard.py` on the 5 changed files: 0 findings.
- `npx vitest run`: 1 test fails (see P2).
- Playwright: `empfänger:supermarkt betrag<-65 datum:11.2026` gives "1–3 von 3 Buchungen". The
  error of `betrag>12x` shows under the field with `aria-describedby`. A click on "Status" →
  "Offen" writes `status:(offen)` into the field and `?q=status%3A%28offen%29` into the hash.

Findings for the decision of the developer:

| # | Finding | Proposal |
| --- | --- | --- |
| P1 | The grammar of `EuiSearchBar` rejects a comma in a value (`12,5`) and German dates without quotes. `EuiSearchBar` parses its own text before the app sees it, so its own field cannot take German values (Q4). | The prototype uses `EuiFieldSearch` in `EuiFormRow`, `EuiSearchBar.Query` and `EuiSearchBarFilters` from the same EUI module. It looks like `EuiSearchBar`. Q2 ("one `EuiSearchBar`") changes to "the syntax and the filters of `EuiSearchBar`". |
| P2 | `EuiSearchBarFilters` gives the filter button only the count of the active options, not "3 Filter verfügbar" (`numFilters`). The test "shows the count of options" of `ListTable.test.tsx` fails. | Accept the loss, or keep the own filter buttons of `ListTable` and write their clauses into the query with `Query.addOrFieldValue`. |
| P3 | Outflows are negative (F-3). "Ausgaben über 50 €" is `betrag<-50`. | Keep the sign: the column shows "−66,87 €", the query uses the same sign. The help gives an example with a minus. |
| P4 | A filter click writes the query from the syntax tree. A German date in the field becomes an ISO date (`datum>='2026-11-01'`). | Accept for now; a later ticket can print German values again. |
| P5 | The parentheses form `status:(offen)` of the filters is not in the help. | Add `status:(offen OR neu)` to the help. |
| P6 | The empty buttons "Suchsyntax", "Filter zurücksetzen", "Spalten auswählen" sit 4 px higher than the filter group (`alignItems="flexStart"`). | Align them in the build. |

## 9. Decisions

Filled in step 5 (grilling) and step 6 (selected variant).

| # | Question | Answer | Rules |
| --- | --- | --- | --- |
| Q0 | Scope | `EuiSearchBar` with `feld:wert` in `ListTable`, like the advanced search of Jira. No BQL, no new page, no MCP tool. | — |
| Q1 | End user and goal | An advanced end user who searches a long list often. Conditions in one line; the simple search stays. | B-1, P-2 |
| Q2 | One bar or a mode switch | Variant A: one `EuiSearchBar` without a mode. The filter buttons are `field_value_selection` filters of the bar: buttons and text are one state. | P-2, FL-9 |
| Q3 | Field keys | A key for each column in `ListConfig`, ASCII, small letters (`datum`, `empfaenger`, `konto`, `betrag`, `status`, `tag`). Umlauts in a field name are normalized before the parse. Case does not matter. `konto:` matches the short name and the path (partial match). | CR-1, P-6, F-12 |
| Q4 | German values | Normalized before the parse: `1.234,56` → `1234.56`; `01.01.2026` → date; `03.2026`, `2026` → month, year. ISO and a decimal point also work. | P-6, P-8, F-1, F-8 |
| Q5 | Errors | `showErrorTooltip={false}`. A German message under the bar in the danger color, with `aria-describedby`. The table keeps the last valid result. | CR-1, CR-5, E-17, AP-8 |
| Q6 | Help | Link "Suchsyntax" with a documentation icon opens the `hint` popover: fields with type, operators, 3 examples. No autocomplete. | H-16, H-21, H-22, BU-11 |
| Q7 | Search in the URL; out of scope | The query is in the hash (`#buchungen?q=betrag>100`). Out of scope: saved filters, `ORDER BY`, autocomplete, BQL. | PG-3 |
| Q8 | Connection of the UI to the book | A separate spec, #71. The UI runs in the browser. Not in this spec. | — |
| Q9 | Next step | Prototype of variant A in `#buchungen` (step 6). Result: section 8. | — |

## 10. EUI pages

| Component | EUI page | Props used | "Do" and "Don't" items |
| --- | --- | --- | --- |
| `EuiSearchBar` | `components/forms/search-and-filter/search-bar/` | `query`, `onChange`, `box` (`schema`, `incremental`, `placeholder`, `aria-label`), `filters` (`field_value_selection`), `toolsRight`, `hint`, `showErrorTooltip={false}` | Be specific about what users can enter. Don't use an ellipsis. With `showErrorTooltip={false}`, show and announce the error yourself (`aria-describedby`). |
| `EuiFilterButton` (inside the filters) | `components/navigation/buttons/filter-group/` | through `field_value_selection` | read (spec #41) |
| `EuiButtonEmpty` | `components/navigation/buttons/button/` | "Filter zurücksetzen", "Suchsyntax" | read (spec #41) |
| `EuiBasicTable` via `ListTable` | `components/tables/basic/` | unchanged | read (spec #41) |
| `EuiFormRow` | `components/forms/layouts/row/`, `components/forms/layouts/validation/` | `isInvalid`, `error` for the error line | to read in step 6 |

## 11. Open question outside this spec: connection of the UI to the book

The developer asked on 2026-12-11 how `plugin/ui/` reaches the book. This spec does not need it:
the search runs in memory on the items that the page has (Q0). Today the items are demo data.
The options are in `connection.md` of this run folder. The developer decided: the UI runs in the
browser; the connection is spec #71 (Q8). This session builds the query syntax only (Q9).
