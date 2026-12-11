# Research: Query mode with BQL for advanced users

Read 2026-12-11. The probes of beanquery ran with `beanquery` 0.2.0 and `beancount` 3.2.x, the
versions of `plugin/pyproject.toml`, in a scratch virtual environment.

| Question | What exists (file, branch, tool or URL) | Decision | Reason |
| --- | --- | --- | --- |
| How does the plugin run BQL today? | MCP tool `run_query(bql)` in `plugin/mcp/beancount_mcp/server.py:377`. `Ledger.query()` in `plugin/mcp/beancount_mcp/ledger.py:1400` runs `bean-query -f csv` in a child process with a time limit. Rates print in full (`_rate_columns`, `ledger.py:639`). | adapt | The run, the time limit and the rate printing exist. The UI needs a structured result: column names, column types, rows, the count, the error with a position. CSV loses the types. |
| Does beanquery give column types? | `beanquery.connect('beancount:<file>')`, `cursor.description` gives the name and the type of each column. Probe: `SELECT date, payee, account, position` gives `datetime.date`, `str`, `str`, `Position`. | reuse | The UI selects the column type of `ListTable` (amount, date, text) from the BQL type. |
| Does BQL have parameters? | The BQL page names no parameters. beanquery 0.2.0 has `paramstyle = 'pyformat'`: `cursor.execute("… WHERE account ~ %s", ("Expenses",))` works (probe). Named form: `%(name)s`. | reuse | Parameters as in the screenshot are possible without string concatenation. The syntax that the end user types is a decision (`%(name)s` or `?name` with a translation). |
| Does a syntax error have a position? | `beanquery.ParseError` has `parseinfo` with the line and the position (probe: `(1, 29, 30)`). A wrong column gives `CompilationError: column "foo" not found in table "postings"`. Both texts are English. | reuse, adapt | The editor can mark the line. The text must be German (CR-1, CR-5, E-12 to E-14): map the error classes to German messages. |
| Which statements and tables exist? | BQL page: `SELECT`, `BALANCES`, `JOURNAL`, `PRINT`, `EXPLAIN`; `FROM` with `OPEN ON`, `CLOSE ON`, `CLEAR`; `WHERE`, `GROUP BY`, `ORDER BY`, `LIMIT`, `DISTINCT`; `~` for a regular expression. beanquery 0.2.0: tables `postings`, `entries`, `transactions`, `accounts`, `balances`, `prices`, `commodities`, `events`, `notes`, `documents`; 31 columns of `postings`; 67 functions (`query_compile.FUNCTIONS`, among them `convert`, `value`, `date_trunc`, `yearmonth`, `quarter`). | reuse | The lists of tables, columns and functions feed the autocomplete and the syntax reference (H-21 to H-23). They come from beanquery at run time, not from a fixed list in the UI. |
| Can a query change the book? | No. BQL only reads. `PRINT` gives entries as text. | — | CR-11 (preview, confirmation) does not apply to a run. It applies only if the end user saves a query into the book. |
| Can the book store a query? | Beancount has the directive `query`: `data.Query(meta, date, name, query_string)`. Fava lists these queries. | reuse (candidate) | A saved query lives in the book, under git, like a rule (`custom "rule"`). |
| Does a server serve `plugin/ui/` to the end user? | No. Spec #41, "Out of scope": "an MCP tool or a server that serves `plugin/ui/`". The report UI prototype (`claude/wonderful-feynman-036dsc`) reads an exported JSON file (`src/data/index.ts`). | gap | A run of BQL needs Python (beanquery). The UI cannot run it alone. The connection is a decision (grilling Q3). |
| Which pattern fits? | `dev/design/patterns.md`: PT-10 (list) for the result, PT-11 (frame), PT-5 (editor above, matches below) as a structure. No pattern for a query editor. | adapt, build new | New pattern candidate PT-12 "Query editor with result". |
| Does EUI have a code editor? | No. `node_modules/@elastic/eui` 124.0.0 has `code` (`EuiCode`, `EuiCodeBlock`: display only), `markdown_editor`, `search_bar`, `expression`. The pages `components/editors-and-syntax/code-editor/` and `…/code/` give HTTP 404. The menu "Editors and syntax" lists only Markdown. The editor in the screenshot is the Monaco editor of Kibana, not EUI. | build new or add a library | Options: `EuiTextArea` (no highlighting, no line numbers), CodeMirror 6 (MIT; Fava uses it for BQL), Monaco (large). Conflict with ADR 0005: "components import only React, EUI and the charts library". |
| What does EuiSearchBar give? | `eui.elastic.co/docs/components/forms/search-and-filter/search-bar/`: syntax `field:value`, `-field:value`, `is:flag`, `(a OR b)`, `>`, `>=`, `<`, `<=`, `=`, quoted phrases and dates. Props `query`, `defaultQuery`, `onChange`, `box` (with `schema`, `incremental`, `placeholder`), `filters`, `toolsLeft`, `toolsRight`, `hint`, `showErrorTooltip`. The page says its use "is specific to Elasticsearch's Query DSL" and points to `EuiFieldSearch` for a generic search. Usage: "be specific about what users can enter"; "Don't: Use an ellipsis." | reuse for the K2 variant only | A structured search of a list (`konto:Lebensmittel betrag>100`) fits EuiSearchBar. It is not BQL. IM table: "`EuiSearchBar` only for a query syntax". |
| What does Query DSL add? | `elastic.co/docs/explore-analyze/query-filter/languages/querydsl`: leaf clauses and compound clauses (`bool`); query context (score) and filter context (yes or no, cached). Kibana Discover: "Edit as Query DSL". | idea only | The idea for this product: the simple filters of a list and a BQL `WHERE` are two forms of one filter. A switch "Als BQL bearbeiten" turns the active filters into a `WHERE` clause, as Discover turns a filter into Query DSL. Scores do not apply to a book. |
| How does Fava show BQL? | `github.com/beancount/fava`, `frontend/src/reports/query/` (MIT): CodeMirror editor with BQL mode, placeholder "...enter a BQL query. 'help' to list available commands.", run with a button or Ctrl+Enter; history of queries (each item runs again on click, can be deleted); the query in the URL parameter `query_string`; result as a sortable table; account names link to the account page; download as CSV, XLSX, ODS. | adapt | Fava is the reference for BQL in a web UI. Its structure is the model, not its code (Svelte). |
| What does the screenshot show? | Kibana Agent Builder, tool type ES\|QL: an editor with line numbers and highlighting; a status bar "11 lines", "LIMIT 1000 rows", "1 error"; a table of parameters (name, description, type, optional); "Infer parameters", "Add a parameter"; footer "Cancel", "Save & test", "Save". | adapt | The parameter table and the status bar fit. A saved query with parameters is a tool for the agent: Claude can call it in the chat. |

## EUI pages (CR-15, IM-1)

| Component | Path under `https://eui.elastic.co/docs/` | Props and items that the design can use | Status |
| --- | --- | --- | --- |
| `EuiSearchBar` | `components/forms/search-and-filter/search-bar/` | `query`, `onChange`, `box.schema`, `box.incremental`, `filters`, `toolsRight`, `hint`, `showErrorTooltip={false}` with an own error under the field and `aria-describedby`. Do: be specific about what users can enter. Don't: use an ellipsis. | read |
| `EuiFieldSearch` | `components/forms/search-and-filter/search-bar/` (link) | Generic search, already in `ListTable`. | read (spec #41) |
| `EuiMarkdownEditor` | `components/editors-and-syntax/markdown/editor/` | Not for BQL. Shows that EUI has no code editor. | read |
| `EuiCodeBlock`, `EuiCode` | page not found (HTTP 404 for `components/editors-and-syntax/code/`) | Display of BQL examples in the syntax reference (H-22). | to read in step 6: find the page in the menu |
| `EuiTextArea`, `EuiFormRow` | `components/forms/text/text-area/` (to confirm), `components/forms/layouts/row/` | Editor fallback; `isInvalid`, `error`, `helpText` (H-16, E-17). | to read in step 6 |
| `EuiBasicTable` via `ListTable` | `components/tables/basic/` | Result table (PT-10). | read (spec #41) |
| `EuiFlyout` | `components/containers/flyout/` | Syntax reference (H-21 to H-24). | to read in step 6 |
| `EuiButton`, `EuiButtonEmpty` | `components/navigation/buttons/button/`, `patterns/save-buttons/` | "Abfrage ausführen", "Abfrage speichern" (CR-8). | read (spec #41) |
| `EuiCallOut` | `components/display/callout/` | Error of a run (E-16, E-17). | read (spec #41) |

## New references

Added to `dev/design/references.md` as REF-E9 to REF-E11, REF-F1 and REF-F2.

- <https://beancount.github.io/docs/beancount_query_language/>, read 2026-12-11: statements,
  clauses, two levels of filters (`FROM` filters transactions, `WHERE` filters postings), no
  parameters. The page is from the v2 time.
- <https://github.com/beancount/beanquery>, read 2026-12-11: GPL-2.0. Probe: `paramstyle`
  `pyformat`, `ParseError.parseinfo` with line and position, `cursor.description` with types.
- <https://github.com/beancount/fava/tree/main/frontend/src/reports/query>, read 2026-12-11: MIT.
  Editor, history, URL parameter, table, download.
- <https://eui.elastic.co/docs/components/forms/search-and-filter/search-bar/>, read 2026-12-11.
- <https://www.elastic.co/docs/explore-analyze/query-filter/languages/querydsl>, read 2026-12-11.
- Screenshot of the Kibana Agent Builder tool editor (ES|QL) from the developer, 2026-12-11. Not
  in the repository.
