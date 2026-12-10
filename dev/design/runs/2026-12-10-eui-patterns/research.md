# Research: Reusable EUI components from the pattern screenshots

## Sources

### Screenshots from the developer (Kibana, Elastic), read 2026-12-10

The images are not in the repository. These descriptions replace them.

- **S1 Logs "Categories"** (file name `blog-elastic-categories.webp`):
  - Page header: the title "Categories", the secondary action "Analyze in ML", the disabled
    action "Recreate ML job".
  - Toolbar: a combo box filter with the chip "postgresql.log". A period control with the
    primary button "Refresh".
  - Table columns: "Message count" (right-aligned), "Trend", "Category" (monospace tokens),
    "Datasets", "Maximum anomaly" (a colored dot and a number, sorted descending), an icon action,
    an expand arrow.
  - "Trend" holds a sparkline and a change: "↑ +105 %", "↑ +1 %", "↑ new".
  - An expanded row shows 5 example lines: date and time, the raw message, the dataset.
- **S2 Security alert flyout** (file name `Bildschirmfoto_2025-10-21_um_12.46.38.png`, a video
  frame):
  - The alert list stays visible on the left. The flyout is on the right.
  - Flyout header: the title "Network Connection via Certutil", the date and time, the actions
    "Chat" and "Share alert".
  - Tabs: "Overview", "Threat Intel" (with a count badge), "Table", "JSON".
  - A row of 4 key facts: "Status" (a badge with a menu), "Severity" (a dot and "Low"), "Risk
    Score" (21), "Rule" (a link).
  - "MITRE ATT&CK" with links.
  - "Alert reason": a sentence with value tokens in boxes. Example: "event with process
    `certutil.exe`, by `user` on `host` created `low` alert `Network Connection via Certutil`".
  - "Highlighted fields": the columns Field, Value, Alert prevalence, and the link "View all
    fields in table".
  - "Insights": collapsible sections "0 cases related to this alert" and "Related alerts by
    process ancestry".
  - Footer: the button "Take action" with a menu.
- **S3 Alert detail page** (file name `blog-elastic-first-avg-latency.png`):
  - Dark top header: logo, the search field "Search Elastic", help, notifications, user.
  - Second header row: a menu button, a space badge, the breadcrumbs "Observability › Alerts",
    the link "Add integrations" on the right.
  - Side menu: logo and "Observability". The links "Overview", "Alerts" (current, blue) and
    "Cases". The groups "Logs", "Metrics", "APM", "Uptime" and "User Experience" have bold titles
    and 2 to 4 links each.
  - Page header: the title is a sentence with the value ("Avg latency is 557 ms in the last 5
    mins"). A badge "Active", a tag "source: kibana", the primary button "Actions" with a menu.
  - Tabs: "Overview", "Related alerts".
  - A grid of facts in 4 columns: "Actual value", "Expected value (threshold)", "Duration",
    "Status", "Source", "Started", "Last status update", "Rule Tags".
  - A panel "Latency" with the link "View in APM". It holds a line chart with a red threshold band
    and a warning marker at the start of the alert.
  - Two smaller panels side by side: "Throughput", "Error rate".
  - A panel "Kibana latency alerts history" ("Last 30 days"). It holds two large values ("28
    Alerts triggered", "45 minutes Avg time to recover") and a chart with a marker for each alert.
- **S4 Cases list** (file name `observability-cases.png`):
  - Page header: the title "Cases", the secondary button "Settings", the primary button "Create
    case" at the right end.
  - A bordered row of 4 metrics: "Open cases", "In progress cases", "Closed cases", "Average time
    to close" (with a help icon).
  - Toolbar: the search field "Search cases". Filter buttons with counts: "Severity 4", "Status
    3", "Assignees", "Tags 3", "Categories 0", "More +".
  - Count line: "Showing 3 of 3 cases" and "Refresh" on the left, "Columns" on the right.
  - Table columns: check box, "Name" (link), "Assignees", "Tags" (hollow badges), "Alerts",
    "Comments", "Category", "Created" (sorted), "Updated", "External incident", "Status", "Severity",
    "Actions" (a "…" button).
  - Status badges: "In progress" yellow, "Closed" gray, "Open" blue. Severity: a dot and "Low".

### An earlier private EUI project of the developer, read 2026-12-10

- The project has no reusable components. Its list page builds S4 with `EuiPageHeader`,
  `EuiSplitPanel` with `EuiStat`, `EuiSearchBar` with filters, a count line and
  `EuiInMemoryTable` with selection, sorting and pagination.
- Differences of that list page from the standard:
  - The table shows 5 rows with the options 3, 5 and 8 (CR-9, TB-7, TB-8).
  - The primary button is first, not at the right end (CR-8, S-9).
  - Numbers are centered. Widths are in `px` (PG-4, PG-6).
  - The severity is always green (PG-11).
  - The search query, the filter buttons and "Columns" have no function.
  - The UI text is English (CR-1).
- The project has a flyout frame and an empty state, but no side menu, no sparkline table and no
  threshold chart.

### EUI documentation, `eui.elastic.co`, read 2026-12-10

- `/docs/components/templates/page-template/`: `EuiPageTemplate` is the wrapper of all page
  layouts. Its namespaced children are `.Sidebar`, `.Header`, `.Section`, `.BottomBar` and
  `.EmptyPrompt`. The sidebar sticks to the top and scrolls on its own. The template adds the
  offset of fixed headers.
- `/docs/components/templates/page-template/guidelines/`: "Do" use `EuiPageTemplate` with
  `.Header` and `.Section`. "Don't" use plain `EuiPage` for the whole page layout. Center an empty
  state of a whole page with `alignment="center"`.
- `/docs/components/navigation/side-nav/`: `EuiSideNav` is a responsive menu on the left side. It
  takes `items`. It needs `mobileTitle` for the button on small screens. It renders a `<nav>` and
  takes a `heading` (or `headingProps.screenReaderOnly`). Root items can label sections. Do not
  mix linked and not linked root items.
- `/sitemap.xml` lists the pages. `/llms.txt` does not exist (HTTP 404). The cloud sessions can
  read `eui.elastic.co`.

## Questions

| Question | What exists (file, branch, tool or URL) | Decision | Reason |
| --- | --- | --- | --- |
| Base for the list (PT-10) | The list page of the private project (structure only); prototype `Page.tsx` | adapt | The structure fits. The code has the differences listed above. Write it again. |
| Base for the frame (PT-11) | Prototype `layout/AppShell.tsx`, `Header.tsx` (branch `claude/wonderful-feynman-036dsc`) | adapt | Plain `EuiPage` is a "Don't" of EUI. Use `EuiPageTemplate` with `.Sidebar`. |
| Side menu | S3; EUI side nav page | build new | The prototype and the private project have no side menu. |
| Detail flyout (PT-8) | Implementation table: `EuiFlyout` with `type="push"` | build new | Only the frame exists. The content (key facts, reason, fields) is new. |
| Grouped table with trend (PT-7) | Prototype `report/YearGrid.tsx`; sparkline rules C-18 to C-20 | build new | No expandable rows exist. |
| Event detail page (PT-9) | Prototype `report/PlanActualChart.tsx` | build new | No threshold band exists. |
| Count row of S4 | `EuiSplitPanel` + `EuiStat` in the private project | adapt | Optional (decision of the developer, conflict with AP-1). |
| Format of amounts and dates | Prototype `src/format.ts` | adapt | `plugin/ui` needs its own shared module (F-13). Write it again. |
| EUI version | Prototype: EUI 124, charts 74 | reuse 124 / 74 | Decision R2-Q4. |
| Check of the new package | `tools/check.sh` step 3 builds only `plugin/report-ui-prototype`; `tools/check_ui_standard.py` reads `plugin/report-ui-prototype/src/**/*.tsx` | adapt | Add `plugin/ui`. |

## New references

Added to `dev/design/references.md` as REF-E3 to REF-E8.
