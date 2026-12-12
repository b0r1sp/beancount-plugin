# Plan: Open the views of plugin/ui in the browser with the data of the book

Status: rough plan (step 4 of `feature-design`). The proposals below are open until the grilling
(step 5) decides them. Each proposal names the question of the grilling.

## 1. Goal

- End user: a person of one of the three target groups (glossary) who keeps the book with the
  plugin in the Claude desktop app. Proposal, Q5.
- Time of the end user: a few minutes, some times each month, after an import or to find one
  transaction or rule. Proposal, Q5.
- Primary goal: find and check transactions and rules of the own book in a full browser page.
- Secondary goals: see the current data after a change in the chat, without a new command.
- Decision Q5: the chat and the browser UI are equal entry points with the same data source.
  Each feature is in both. `/beancount:report` opens the UI.

## 2. Pattern and base

- Pattern: PT-0 (server, API, command), PT-11 (`AppFrame`), PT-10 (`ListPage`), PT-8
  (`DetailFlyout`, if the scope keeps it, Q9).
- Base in the code: `plugin/ui/src/frame/AppFrame.tsx`, `plugin/ui/src/list/ListPage.tsx` (reuse);
  `plugin/ui/src/demo/buchungen.ts`, `regeln.ts` (adapt to the data of the book, Q8);
  `plugin/mcp/beancount_mcp/server.py` (new tool), new module `webui.py` (build new).
- Data source: a JSON API of the local server. It calls the same functions as `run_query` and
  `list_rules`. A `DataSource` interface in `plugin/ui/` with a demo and an HTTP implementation.

## 3. Layout

Layout of `AppFrame` (PT-11), no change:

1. Header row 1: product name. Header row 2: breadcrumbs.
2. Side menu: "Buchungen", "Regeln".
3. Content: `ListPage` of the selected list.

New states of the page (Q13, EUI page template guidelines):

- Loading: `EuiSkeletonLoading` in the list, with "Buchungen werden geladen" (ST-4). The frame and
  the page header stay (EUI: "Don't: Temporarily showing content like the page headers when
  loading then removing those elements on error").
- Book not reachable at the first load: `EuiPageTemplate.EmptyPrompt` with `color="danger"`
  (E-15), one action.
- Server not reachable after the first load (Claude desktop app closed): error banner `EuiCallOut`
  (E-16) above the list. The list keeps the last data.
- Book changed: the page loads the new data without a click (Q12). No toast (ST-7).

## 4. UI text

Proposals. The grilling and the prototype decide them.

| Element | Text (German) | Rule |
| --- | --- | --- |
| Page title | "Buchungen", "Regeln" (no change) | L-3 |
| Primary button | none in a read-only scope (Q7) | V-10, S-4 |
| Empty state, no transactions | "Noch keine Buchungen" — "Importiere einen Kontoauszug im Chat mit /beancount:ingest." No button: the action is in the chat. | ST-1, ST-2 |
| Error page, book not readable | "Das Buch kann nicht gelesen werden" — cause from bean-check — "Prüfe das Buch im Chat mit /beancount:status." Button "Seite neu laden". | E-12 to E-15 |
| Error banner, server stopped | "Die Verbindung zum Buch ist unterbrochen" — "Die Claude-App ist geschlossen oder das Plugin wurde neu gestartet. Öffne die Seite im Chat mit /beancount:ui neu." | E-12 to E-14, E-16 |
| Chat answer of the command | "Die Ansicht ist offen: <URL>. Sie zeigt das Buch <Name> und bleibt aktuell, solange die Claude-App läuft." | messages, V-15 |

## 5. Rules that apply

| Rule | How the design applies it |
| --- | --- |
| CR-1, L-1 | All text German (Austria); EUI texts from `src/i18n.ts`. |
| CR-6, F-12, F-13 | Amounts and dates with `src/format.ts`; the account as short name (Q8). |
| CR-9, TB-7 | `ListTable` keeps 25 rows and the count. |
| CR-10, ST-1, ST-4 | Empty state for each list; skeleton while the data loads. |
| CR-11, FL-1 | Only if the scope has actions (Q7): each write is a git commit, toast with "Rückgängig machen". |
| CR-15, IM-1 | EUI pages in `research.md`, section "EUI pages". |
| E-15, E-16 | Error page for the first load, error banner after the first load. |
| ST-7 | No toast when the page opens or when the data reloads. |
| PG-2, PG-3 | Breadcrumbs from `AppFrame`; the list and the open row in the hash. |
| PG-9 | Transactions by date, the newest first. |
| HS-0 to HS-5, PG-11 | Status of a transaction or a rule with text and color (Q8). |

## 6. Budget

| Budget | Value in this design | Maximum |
| --- | --- | --- |
| BU-4 | 0 or 1 primary action in the page header (Q7) | 1 |
| BU-7 | 0 to 2 row actions (Q7) | 2 |
| BU-8 | 0 or 1 action in a toast | 2 |

## 7. Conflicts and gaps

| Rule or gap | Conflict | Decision of the developer |
| --- | --- | --- |
| ST-1 | An empty state needs an action. The action of the empty states is in the chat (import), not in the page. | open (Q7) |
| Gap | The standards have no rule for a page that becomes stale (server stopped, book changed). | open (Q12) |
| Gap | The data of the book has no status "Neu" for a transaction and no status "Pausiert" and no count of matches for a rule. | open (Q8) |

## 8. Prototype

- Needed: yes, UI and logic. The states of section 3 and the change detection.
- Branch: `proto/2026-12-11-ui-in-browser`
- Variants: one variant; the frame and the lists exist. The prototype shows the states.

## 9. Decisions

Filled in step 5 (grilling) and step 6 (selected variant).

| # | Question | Answer | Rules |
| --- | --- | --- | --- |
| Q5 | End user and goal | The browser UI and the chat are two equal entry points. They use the same API or MCP tools as data source. The end user can use them side by side and independently. A feature (for example the import) is in both entry points. `/beancount:report` opens the UI in the browser and replaces the static HTML report and the references to Fava (developer, 2026-12-12). | B-1 |
| Q6 | Live server or static export | Option B, a live local server. It follows from Q5: `/beancount:report` opens the UI, and the views stay current. | REF-L1, REF-L2 |

## 10. EUI pages

Paths under `https://eui.elastic.co/docs/`. Details in `research.md`.

| Component | EUI page | Props used | "Do" and "Don't" items |
| --- | --- | --- | --- |
| `EuiPageTemplate.EmptyPrompt` | `components/templates/page-template/`, `.../guidelines/` | `color`, `title`, `body`, `actions` | Loading, then error or content; one prompt per page; keep the page header. |
| `EuiEmptyPrompt` | `components/display/empty-prompt/` | `color="danger"`, `layout="vertical"` | Vertical layout for 1 to 2 sentences. |
| `EuiCallOut` | `components/display/callout/` | `color="danger"`, `iconType="warning"`, `title` | Always a title; one action; few callouts. |
| `EuiSkeletonLoading` | `components/display/skeleton/` | `isLoading`, `loadingContent`, `loadedContent`, `contentAriaLabel` | One parent-level loading state. |
| `EuiGlobalToastList` | `components/display/toast/` | `toastLifeTimeMs` | No toast when a page opens (ST-7). |
| `AppFrame`, `ListPage` | see `plugin/ui/README.md` | — | no change |
