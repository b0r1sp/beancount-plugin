# Plan: Query mode with BQL for advanced users

Status: draft for step 5 (grilling). The sections 3, 4 and 8 change with the decisions.

## 1. Goal

- End user: an advanced end user of each target group (Kleinunternehmen, Private,
  Projektmanager) who knows SQL or BQL. Open: Q1.
- Time of the end user: some minutes for one question; sometimes the same question each month.
- Primary goal: answer a question about the book that no view of the report answers, without the
  chat. Example: "Alle Buchungen über 500 € bei Empfänger X im Jahr 2026".
- Secondary goals: save a query with parameters and run it again; let Claude call a saved query in
  the chat (REF-E11); turn the filters of a list into a BQL `WHERE` clause (REF-E10).

## 2. Pattern and base

- Pattern: new PT-12 "Query editor with result" (candidate). It combines PT-11 (frame), an editor
  panel, and PT-10 (`ListTable`) for the result. Structure of PT-5: editor above, rows below.
- Base in the code:
  - `run_query` and `Ledger.query()` (`server.py:377`, `ledger.py:1400`): adapt. A structured
    result with column types, parameters, a row limit and the error position.
  - `ListTable` (`plugin/ui/src/list/ListTable.tsx`): reuse for the result. Columns come from the
    result, not from a fixed `ListConfig`.
  - `AppFrame`: reuse.
  - Editor: build new (EUI has no code editor, research). Open: Q4.
- Data source: beanquery through the MCP server. Open: Q3 (how the UI reaches it).

## 3. Layout

Variant B (page), sketch from top to bottom:

1. `AppFrame` with the breadcrumbs "Werkzeuge" › "Abfrage" (PG-2).
2. Page header: title "Abfrage", one sentence of description (PG-1), the link "BQL-Referenz" with
   a documentation icon (H-21). No primary button in the page header: the primary action is in
   the editor panel (BU-4).
3. Panel "Abfrage": the editor with line numbers. Under it a status line: "3 Zeilen",
   "Höchstens 1.000 Ergebniszeilen", "1 Fehler". At the right end: "Abfrage speichern"
   (secondary), "Abfrage ausführen" (primary, Ctrl+Enter) (CR-8, S-9).
4. Table "Parameter", only when the query has a parameter: name, description, type, optional
   (REF-E11).
5. Panel "Ergebnis": `ListTable` with the count line "1–25 von 312 Zeilen" (TB-2), 25 rows
   (CR-9), amounts right-aligned (PG-4), the action "Als CSV herunterladen" (REF-F1).
6. Before the first run: an empty state with 3 example queries that the end user can insert
   (ST-1, H-15a).

Variant A (switch in a list, K2): the search field of `ListTable` gets a switch "Einfach" /
"BQL". In the BQL mode, the end user types only a `WHERE` expression. The columns stay.

## 4. UI text

| Element | Text (German) | Rule |
| --- | --- | --- |
| Page title | Abfrage | L-3 |
| Primary button | Abfrage ausführen | V-10, S-4, CR-2 |
| Secondary button | Abfrage speichern | CR-2, S-9 |
| Link to the reference | BQL-Referenz | H-21 |
| Placeholder of the editor | SELECT date, payee, position WHERE account ~ 'Lebensmittel' | H-18, H-20b |
| Empty state | "Noch keine Abfrage ausgeführt" / "Schreiben Sie eine Abfrage in BQL oder wählen Sie ein Beispiel." / "Beispiel einfügen" | ST-1 |
| Syntax error | "Die Abfrage hat einen Syntaxfehler in Zeile 2." / cause / "Prüfen Sie die Stelle vor der Markierung." | E-12 to E-14, E-17 |
| Unknown column | "Die Spalte „foo“ gibt es nicht." / "Die Tabelle postings hat diese Spalten: …" | E-12 to E-14 |
| Time limit | "Die Abfrage hat zu lange gedauert." / "Grenzen Sie die Abfrage mit WHERE oder LIMIT ein." | E-16 |
| Empty result | "Keine Zeilen gefunden" / "Keine Buchung passt zur Abfrage." | ST-2 |

The form of address ("Sie" or "du") follows `text.md`. The review in step 7 checks it.

## 5. Rules that apply

| Rule | How the design applies it |
| --- | --- |
| CR-1, L-1, L-3 | All UI text in German. BQL keywords, column names and function names stay English: they are code, shown in a monospace font. Open: column titles of the result (Q8). |
| CR-2, CR-8, S-9, BU-4 | "Abfrage ausführen" is the one primary button of the editor panel, at the right end. |
| CR-5, E-12 to E-14, E-17 | Each error of beanquery maps to a German message with the problem and the repair. The editor marks the line and the position (`ParseError.parseinfo`). |
| CR-6, F-1, F-2, F-8, F-13 | Amounts and dates of the result use `plugin/ui/src/format.ts`. A position "12.30 EUR" shows as "12,30 €". |
| F-12, AP-6 | Gap or conflict: an advanced end user writes the account path in the query. Open: Q8. |
| CR-9, TB-2, TB-7 to TB-10, PG-4 | The result table is `ListTable`. |
| CR-10, ST-1, ST-2, ST-4 | Empty state before the first run, "no rows" after a run, skeleton while the query runs. |
| CR-11 | Does not apply to a run (BQL only reads). Applies to "Abfrage speichern" if it writes to the book (Q5): preview, then commit; undo with git (FL-1). |
| CR-15, IM-1 | EUI pages in section 10. |
| H-16 to H-18, H-20b | No important help in the placeholder; hint text under the editor for the shortcut Ctrl+Enter. |
| H-21 to H-24 | The syntax reference opens in a flyout from the link "BQL-Referenz": tables, columns, functions, examples. The lists come from beanquery. |
| P-2, P-5 | The query mode is for advanced users. It does not show in the simple views by default (Q2). |
| P-6 | Accept keywords in capital and small letters (BQL does). |

## 6. Budget

| Budget | Value in this design | Maximum |
| --- | --- | --- |
| BU-4 | 1 primary button in the editor panel, 0 in the page header | 1 |
| BU-7 | 0 row actions in the result | 2 |
| BU-10 | 1 line of hint text under the editor | 2 |
| BU-6 | 0 tabs | 6 |

## 7. Conflicts and gaps

| Rule or gap | Conflict | Decision of the developer |
| --- | --- | --- |
| ADR 0005, decision 2 | "Components import only React, EUI and the charts library." An editor with highlighting needs a library (CodeMirror 6 or Monaco). | open (Q4) |
| F-12, AP-6 | The result shows the account path that the end user queried. | open (Q8) |
| Gap | No rule for a code editor, for a status line of an editor, or for English code in the German UI. | open: a rule in the new pattern PT-12 |
| Gap | No server serves `plugin/ui/` (spec #41, out of scope). | open (Q3) |

## 8. Prototype

- Needed: yes, UI. The editor, the error marker and the dynamic columns of the result are new.
- Branch: `proto/2026-12-11-bql-query-mode`
- Variants: A: switch in the search field of a list (K2). B: page "Abfrage" (K3). C: B, and in A a
  link "Als BQL bearbeiten" that opens B with the filters as a `WHERE` clause.

## 9. Decisions

Filled in step 5 (grilling) and step 6 (selected variant).

| # | Question | Answer | Rules |
| --- | --- | --- | --- |
| Q1 | End user and goal | open | B-1 |
| Q2 | Form: page, switch in a list, or both | open | P-2 |
| Q3 | Connection of the UI to the book | open | — |
| Q4 | Editor library | open | ADR 0005, CR-15 |

## 10. EUI pages

See `research.md`, section "EUI pages". Step 6 reads the pages that are marked "to read".

| Component | EUI page | Props used | "Do" and "Don't" items |
| --- | --- | --- | --- |
| `EuiSearchBar` | `components/forms/search-and-filter/search-bar/` | `query`, `onChange`, `box.schema`, `showErrorTooltip={false}`, `hint` | Be specific about what users can enter. Don't use an ellipsis. |
| `ListTable` (`EuiBasicTable`) | `components/tables/basic/` | via `ListTable` | spec #41 |
| `EuiFlyout` | `components/containers/flyout/` | `type="push"` (H-11) | to read |
| `EuiCallOut` | `components/display/callout/` | `color="danger"`, `iconType="warning"` (E-16) | read (spec #41) |
| `EuiButton`, `EuiButtonEmpty` | `components/navigation/buttons/button/`, `patterns/save-buttons/` | `fill` for "Abfrage ausführen" | read (spec #41) |
| `EuiCodeBlock` | page not found (HTTP 404) | examples in the reference | to find in the menu |
| `EuiTextArea`, `EuiFormRow` | `components/forms/text/text-area/` (to confirm), `components/forms/layouts/row/` | `isInvalid`, `error`, `helpText` | to read |
