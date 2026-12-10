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

Chat flow of `/beancount:init` (new steps marked +). Q29: the questions come also when a book
exists.

1. Find the location (`book_location`). Remember the path of the own book, if one exists.
2. + Ask the target group (numbered list, no recommendation): Kleinunternehmen, Private,
   Projektmanager.
3. + Ask: the Testbuch of this target group (recommended) or an own book. Before the answer, tell
   the consequence of the Testbuch: its directory, and that the plugin then works with it.
4. + Testbuch:
   - The directory exists with a Testbuch: offer "Testbuch öffnen" (recommended) and stop.
   - Else `create_demo_book`, which saves the location. Show `book_status`, one next step
     (`/beancount:report`) and the way back: the real path of the own book, or `/beancount:init`
     when there is no own book. End.
5. Own book, no book exists: choose the location, `create_book` with the glossary term of the
   target group as default name and EUR as default currency (today's steps 2 and 3).
   Own book, a book exists: report it, go to step 6.
6. Offer the chart of the target group (today's step 4), grouped with German headings,
   `open_accounts`.
7. Confirm with `book_status` (today's step 5).

## 4. UI text

Chat answers are written by Claude from `init.md`. The texts below are the model. `<Begriff>` is
the glossary term of the target group for a book (Haushaltsbuch, Projektbuch, Buchhaltung).
"Testbuch" is the one term for the copied test data, the same for all target groups (glossary row, Q36).

| Element | Text (German) | Rule |
| --- | --- | --- |
| Question target group | „Für wen ist das Buch?" 1. Kleinunternehmen 2. Private 3. Projektmanager (alphabetical, no „(empfohlen)") | V-6, V-11, P-2, Q33, Q39 |
| Question Testbuch | „Womit beginnst du?" 1. Testbuch „Private" ansehen (empfohlen) 2. Eigenes Haushaltsbuch anlegen | V-14, P-2, Q33 |
| Consequence | „Das Testbuch kommt in den Ordner ~/.beancount/demo-private. Danach arbeitet das Plugin mit dem Testbuch." | V-14, FL-6, H-1 |
| Result | „Testbuch „Private" mit 1.234 Buchungen angelegt." | ST-6, F-1, W-33 |
| Next step | „Sieh dir den Bericht an: /beancount:report" | H-1, V-9 |
| Way back, own book exists | „Zurück zu deinem Haushaltsbuch: /beancount:location /Users/<du>/Documents/books" (real path) | H-1, V-15 |
| Way back, no own book | „Dein eigenes Haushaltsbuch legst du mit /beancount:init an." | H-1 |
| Testbuch exists | „Im Ordner ~/.beancount/demo-private gibt es schon ein Testbuch." 1. Testbuch öffnen (empfohlen): `/beancount:location ~/.beancount/demo-private` 2. Abbrechen | E-12, E-14, H-3 |
| Error: `git` missing (E-2) | „Das Testbuch kann ich nicht anlegen. Git fehlt auf diesem Computer." + install command | CR-5, E-12 to E-14 |
| Error: path inside the own book (E-3) | „Dieser Ordner liegt in deinem Haushaltsbuch. Wähle einen Ordner außerhalb." | CR-5, E-12 to E-14 |
| Error: no write permission (E-2) | „In den Ordner <Pfad> kann ich nicht schreiben. Wähle einen anderen Ordner." | CR-5, E-12 to E-14 |

## 5. Rules that apply

| Rule | How the design applies it |
| --- | --- |
| CR-1, L-1 | German (Austria) in all chat answers of `/beancount:init`, also the reused steps: German group headings of the chart, German default name. |
| CR-5, E-2, E-3, E-12 to E-14 | Each refusal of `create_demo_book` has problem, cause and what to do. |
| CR-11, FL-6 | The Testbuch goes into its own directory and never writes into the own book. The flow tells this consequence before the copy. |
| FL-1 | Not applicable: the flow deletes nothing. Deleting a Testbuch is spec #37 (Q37). |
| P-2, P-5 | Each question offers only the choices of this step, as a numbered list (Q33). |
| V-14 | The Testbuch is the recommended option; the end user decides. |
| ST-6, W-33 | Result with object and number, no „erfolgreich". |
| F-1, F-12 | Counts with a period; short account names in the summary. |
| H-1, H-3 | After the Testbuch: one next step and the real way back. An existing Testbuch is offered, not refused. |
| V-11 | One term for each thing: the glossary term for a book, „Testbuch" for the test data. |
| V-15 | Real paths, no placeholder for the end user. |

## 6. Budget

| Budget | Value in this design | Maximum |
| --- | --- | --- |
| P-2 (choices in one question) | 3, then 2 | no number in the standard; see gaps |
| BU-1 to BU-11 | not applicable: no chart, table, tab or tooltip | — |

## 7. Conflicts and gaps

| Rule or gap | Conflict | Decision of the developer |
| --- | --- | --- |
| gap | The standards have no rule for a choice in the chat (number of options, wording of a question). | Q33, Q39: at most 3 options, a numbered list, the recommended option first with „(empfohlen)"; without a recommendation no „(empfohlen)" and alphabetical order. New rule in `dev/language-standard/text.md`. |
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
| Q36 | Term for the test data | „Testbuch", one term for all target groups. New row in `dev/language-standard/glossary.md`. | V-11 |
| Q37 | Delete a Testbuch | Not in this spec. Spec #37 manages the books and deletes a Testbuch. | FL-1 |
| Q38 | Defaults of `/beancount:init` | Name: the glossary term of the target group for a book. Currency: EUR. Chart: German headings. Another currency is an argument. | CR-1, L-1 |
| Q39 | Choice without a recommendation | No option gets „(empfohlen)". The order is alphabetical. | V-14 |
