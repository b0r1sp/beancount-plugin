# Plan: Test data for each target group, offered by /beancount:init

## 1. Goal

- End user: a new user of one of the three target groups (Kleinunternehmen, Private,
  Projektmanager; spec #30) who runs `/beancount:init` for the first time.
- Time of the end user: once, a few minutes, before the first own import.
- Primary goal: see what the plugin does with realistic data of the own target group before the
  end user enters own data.
- Secondary goals: tests, the path of the end user in phase B, the examples of the docs and the
  screenshots use the same three books (one file, one home).

## 2. Pattern and base

- Pattern: PT-0 (function without a view) (`dev/design/patterns.md`)
- Base in the code:
  - `plugin/commands/init.md` — adapt: a question for the target group, a choice between an own
    book and test data.
  - `create_book`, `Ledger.init` — reuse for the own book.
  - New MCP tool (name in the grilling) — build new: copies a demo book into its own directory,
    makes one git commit, saves the location.
  - `starter_chart` — adapt: one chart for each target group (Q17).
  - `set_book_location`, `/beancount:location` — reuse: the way back to the own book.
  - `tools/anonymize_book.py` — build new, after `tools/anonymize_bank_austria.py` (Q14, Q15).
  - Generators for small business and project manager — build new, fixed seed (Q13, Q20).
- Data source: package data `plugin/mcp/beancount_mcp/demo/<target group>/` (Q19), same file
  layout as `Ledger.init`.

## 3. Layout

Chat flow of `/beancount:init` (new steps marked +):

1. Find the location (`book_location`). Book exists: report it, go to step 6.
2. + Ask the target group: Kleinunternehmen, Private, Projektmanager.
3. + Ask: an own book, or test data of this target group.
4. Test data: create the demo book in its own directory (Q18), save it as the location, show
   `book_status`, name 3 next commands and the way back to the own book. End.
5. Own book: choose the location, `create_book` (today's steps 2 and 3).
6. Offer the chart of the target group (today's step 4), `open_accounts`.
7. Confirm with `book_status` (today's step 5).

## 4. UI text

Chat answers are written by Claude from `init.md`. The texts below are the model.

| Element | Text (German) | Rule |
| --- | --- | --- |
| Question target group | „Wofür ist das Buch? Kleinunternehmen, Privat oder Projekt?" (final words with the glossary of #30) | V-6, P-2, P-5 |
| Question test data | „Mit eigenen Daten beginnen oder zuerst Testdaten ansehen?" | V-14, H-1 |
| Result test data | „Testbuch „Private" mit 1.234 Buchungen in ~/.beancount/demo-private angelegt." | ST-6, CR-6, F-1 |
| Way back | „Zu deinem Buch wechselst du mit /beancount:location <Pfad>." | H-1, V-1 |
| Error: demo directory exists | Problem „Im Ordner … gibt es schon ein Testbuch.", recommendation „Testbuch öffnen oder Ordner löschen." | E-12 to E-14 |

## 5. Rules that apply

| Rule | How the design applies it |
| --- | --- |
| CR-1, L-1 | German (Austria) in the chat answers. |
| CR-6, F-1, F-8 | Amounts and dates in the result line and in `book_status`. |
| CR-11, FL-1 | The demo book goes into its own directory; it never writes into the own book. Deleting the demo directory needs a confirmation. |
| FL-6 | The own book keeps its preview flow; the demo copy writes no row into a book of the end user. |
| P-2 | Each question offers only the choices of this step: 3 target groups, then 2 ways. |
| V-14 | Recommend test data for a first look, let the end user decide. |
| ST-6, W-33 | Result with object and number, no „erfolgreich". |
| F-12 | Short account names in the summary. |
| E-12 to E-14 | Error messages of the new tool: problem, cause, recommendation. |
| H-1 | After the demo: only the next step and the way back. |
| V-11 | The term of the target group from the glossary (#30), the same in every message. |

## 6. Budget

| Budget | Value in this design | Maximum |
| --- | --- | --- |
| P-2 (choices in one question) | 3, then 2 | no number in the standard; see gaps |
| BU-1 to BU-11 | not applicable: no chart, table, tab or tooltip | — |

## 7. Conflicts and gaps

| Rule or gap | Conflict | Decision of the developer |
| --- | --- | --- |
| gap | The standards have no rule for a choice in the chat (number of options, wording of a question). | Q33: at most 3 options, a numbered list, the recommended option first with „(empfohlen)". New rule in `dev/language-standard.md`. |
| gap | The language standard does not set „du" or „Sie" for UI text. | Q32: „du". New rule in `dev/language-standard.md`. |
| gap | The glossary (#31) is not on `main` yet. The names of the target groups in the questions depend on it. | PR #34 brings it; the tickets of this spec wait for its merge. |
| gap | `starter_chart` has no chart for small business and project manager. | Q34: a parameter `target_group` and two new charts, in this spec. |

## 8. Prototype

- Needed: no (Q35). The flow is a chat; the switch between books in the UI is spec #37.
- Branch: `proto/2026-12-09-demo-books` (run folder only)
- Variants: A selected (Q28): target group first, then test data or own book.

## 9. Decisions

Filled in step 5 (grilling) and step 6 (selected variant). Decisions of phase A before this run:

| # | Question | Answer | Rules |
| --- | --- | --- | --- |
| Q11 | Source of the private data | The developer's book, anonymized. | — |
| Q12 | Project manager | The developer uploads an Excel file; it gives the structure only (Q20). | — |
| Q13 | Small business | Synthetic. | — |
| Q14 | Where the anonymization runs | `tools/anonymize_book.py` on the developer's computer, output in `tmp/anonymized/`. | — |
| Q15 | What the anonymizer changes | Payees, narrations, names in accounts; amounts times one factor; dates shifted; IBANs, metadata, comments, documents removed. Test: no IBAN, no listed name. | — |
| Q17 | Target group at `/beancount:init` | `/beancount:init` asks for it; it selects the test data and the chart. | — |
| Q18 | Directory of the test data | Its own directory, for example `~/.beancount/demo-private`. | CR-11 |
| Q19 | Place of the demo books | `plugin/mcp/beancount_mcp/demo/<target group>/`, package data; the tests read the same files. | — |
| Q20 | Tools for the books | Small business and project manager: generators with a fixed seed; private: the anonymizer. `bean-check` test for each book. | — |
| Q21 | Excel file | Not in the repository. | — |
| Q24 | VAT of the small business | Kleinunternehmerregelung (no VAT). | — |
| Q25 | Period | Jänner 2025 to November 2026. | F-9 |
| Q26 | Account names | `de-AT`. | CR-1 |
| Q27 | Primary goal | The end user sees with the test data of the own target group what the plugin does, before entering own data. Secondary: the same three books for tests and docs. | B-1 |
| Q28 | Order of the questions | Variant A: target group first, then own book or test data. | P-2 |
| Q29 | Existing book | `/beancount:init` offers the test data also when a book exists. | CR-11 |
| Q30 | MCP tool | New tool `create_demo_book(target_group, path)`: copies the demo book, one git commit, saves the location. `create_book` stays unchanged. | — |
| Q31 | Dates | `create_demo_book` shifts all dates by whole months, so that the book ends with the last full month. Tests pass a fixed "today". | — |
| Q32 | Form of address | UI text says „du". New rule in `dev/language-standard.md`. | V-1 |
| Q33 | Choice in the chat | At most 3 options, a numbered list, the recommended option first with „(empfohlen)". New rule. | P-2, V-14 |
| Q34 | Charts | `starter_chart` gets `target_group`; new charts for small business (Einnahmen-Ausgaben-Rechnung, Kleinunternehmerregelung) and project manager (structure of the Excel file). | — |
| Q35 | Prototype | None. The switch between books in the UI and the user state are spec #37. | — |
