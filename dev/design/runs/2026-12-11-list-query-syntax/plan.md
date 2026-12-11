# Plan: Query syntax feld:wert in the search field of lists

Status: draft for step 5 (grilling), round 2. The first draft (BQL query page, K3) is in the git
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

Toolbar of `ListTable`, one row, from left to right (variant A, Q2):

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
(gap, section 7). The existing texts of `plugin/ui/` use no form of address.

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
| Gap | No rule for a query syntax in a search field: field keys, operators, error at the field. | open: add the rules to PT-10 and `help.md` in the ticket |
| REF-E9 | The EUI page sends a generic search to `EuiFieldSearch`. This design uses `EuiSearchBar` for a generic list, because it has a syntax. IM table: "`EuiSearchBar` only for a query syntax". | no conflict: the list has a syntax now |
| F-12, AP-6 | The value of `konto:` is the short name or the path? | open (Q3) |
| Gap | No rule for the form of address ("Sie" or "du") in `text.md`. | the texts avoid it |

## 8. Prototype

- Needed: yes, UI, sub-shape A (in the existing page `#buchungen` of the catalog).
- Branch: `proto/2026-12-11-list-query-syntax`
- Variants: A: one bar without a mode. B: a switch "Einfach" / "Erweitert" as in Jira; "Einfach"
  is the toolbar of today.

## 9. Decisions

Filled in step 5 (grilling) and step 6 (selected variant).

| # | Question | Answer | Rules |
| --- | --- | --- | --- |
| Q0 | Scope | `EuiSearchBar` with `feld:wert` in `ListTable`, like the advanced search of Jira. No BQL, no new page, no MCP tool. | — |
| Q1 | End user and goal | open | B-1 |
| Q2 | One bar or a mode switch | open | P-2, FL-9 |
| Q3 | Field keys | open | CR-1, P-6 |
| Q4 | German values | open | P-6, F-1, F-8 |
| Q5 | Errors | open | CR-5, E-17 |
| Q6 | Help | open | H-16, H-21 |
| Q7 | Search in the URL; out of scope | open | PG-3 |

## 10. EUI pages

| Component | EUI page | Props used | "Do" and "Don't" items |
| --- | --- | --- | --- |
| `EuiSearchBar` | `components/forms/search-and-filter/search-bar/` | `query`, `onChange`, `box` (`schema`, `incremental`, `placeholder`, `aria-label`), `filters` (`field_value_selection`), `toolsRight`, `hint`, `showErrorTooltip={false}` | Be specific about what users can enter. Don't use an ellipsis. With `showErrorTooltip={false}`, show and announce the error yourself (`aria-describedby`). |
| `EuiFilterButton` (inside the filters) | `components/navigation/buttons/filter-group/` | through `field_value_selection` | read (spec #41) |
| `EuiButtonEmpty` | `components/navigation/buttons/button/` | "Filter zurücksetzen", "Suchsyntax" | read (spec #41) |
| `EuiBasicTable` via `ListTable` | `components/tables/basic/` | unchanged | read (spec #41) |
| `EuiFormRow` | `components/forms/layouts/row/`, `components/forms/layouts/validation/` | `isInvalid`, `error` for the error line | to read in step 6 |
