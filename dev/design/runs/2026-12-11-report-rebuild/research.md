# Research: Rebuild the report UI prototype from the components of plugin/ui

Sources: the prototype on branch `claude/wonderful-feynman-036dsc` (`plugin/report-ui-prototype/`,
commit `8e536b0`), `plugin/ui` on `main` (commit `ed67cbf`, spec #41), the pattern catalog
`dev/design/patterns.md`, the EUI pages in section "EUI pages".

## What the prototype has

| Part of the prototype | File | Content |
| --- | --- | --- |
| App shell | `src/layout/AppShell.tsx`, `src/layout/Header.tsx` | One fixed header: logo, breadcrumbs, sitewide search, app menu as key pad, account menu. No side menu. |
| Page | `src/layout/Page.tsx`, `src/pages/ReportPage.tsx` | Title (book title), description "Stand 7. Dezember 2026", badge "Prototyp". |
| Report | `src/report/Report.tsx` | Panel 1: one chart at full width. Panel 2: tabs `size="s"` in the hash: "Ausgaben", "Einnahmen", "Abweichungen (n)", "Prognose". The chart follows the tab. |
| Plan and actual chart | `src/report/PlanActualChart.tsx` | Bars: actual per month, the running month with its projection. Plan as a dashed line with points. Title "Ausgaben 2026 je Monat in €: Plan und Ist". |
| Balance chart | `src/report/BalanceChart.tsx` | Daily balance of one bank account: actual, then the forecast (dashed). Lines for zero, the overdraft limit, today and the year change. Horizon 3, 6 or 12 months. A callout when the balance goes below zero: "Kontostand sinkt im … auf …". |
| Year grid | `src/report/YearGrid.tsx` | Category × 12 months in groups ("Fixkosten", "Variabel", "Sparen & Kredit") with group sums and "Summe". Mode "Ist", "Plan", "Abweichung". Columns "Ist", "Plan", "Hochrechnung", "Abweichung" for the year. The running month has a gray background. An arrow marks a month over plan; an icon marks a note. Custom `EuiTable`. |
| Deviations | `src/report/VarianceTable.tsx` | `EuiBasicTable`: month, category, plan, actual, deviation, note or badge "Notiz fehlt". Sorted by the size of the deviation. |
| Forecast tables | `src/report/ForecastTab.tsx` | View "Kommende Zahlungen": rows by month with a month row, date, payee, category, amount, status ("Bezahlt", "Überfällig", "Fällig", "Geplant"), "Kontostand danach". Period "Dieser Monat", "Nächste 3 Monate", "Nächste 12 Monate". View "Variable Ausgaben laut Plan": month, plan, "Schon ausgegeben", "In der Prognose". |
| Help | `src/help.tsx` | `Definition` (tooltip) and `Concept` (popover with title). |
| Status | `src/status.tsx` | `LevelBadge` with the six levels. |
| Format | `src/format.ts` | Amounts, signed differences, dates. |
| Model | `src/model.ts` | Rows (plan and actual per category and month), projection, deviations, upcoming payments with match tolerance (2 days, 7,5 %), variable plan, balance forecast. |
| Data | `src/data/types.ts`, `src/data/demo.ts`, `src/data/index.ts` | `Book`: categories with 12 plan values, transactions, schedules, variance notes, opening balance, overdraft limit. Demo household with a fixed seed. `local.json` replaces the demo when it exists. |
| Export | `tools/export_report_ui.py` (prototype branch only) | Reads a Beancount file and writes `local.json`: plan from `custom "plan"` or the average of the last year, schedules from `custom "schedule"` or from payments of the last 4 months, notes from `custom "variance-note"`. |
| Kitchen sink | `src/pages/KitchenSink.tsx` | Each pattern of the app shell once. |

## Questions

| Question | What exists (file, branch, tool or URL) | Decision | Reason |
| --- | --- | --- | --- |
| Frame of the pages | Prototype: `AppShell`, `Header`, `Page`. `plugin/ui`: `AppFrame` (PT-11) with side menu, two header rows, breadcrumbs, sitewide search. | reuse `AppFrame` | PT-11 is the frame of all pages (ADR 0005). The key pad app menu and the account menu are not in PT-11; the side menu replaces the key pad. |
| Page header | Prototype: `Page`. `plugin/ui`: `EuiPageTemplate.Header` inside `AppFrame`. | reuse | PG-1. The badge "Prototyp" becomes "Demo-Daten" (see plan, Q6). |
| Layout of the report page | Prototype: `Report.tsx`, one chart, one card with tabs (PT-1). `plugin/ui`: no overview page component. | adapt | PT-1 stays. Tabs `size="m"` (PG-3; the prototype has `"s"`). The count in the tab name "Abweichungen (n)" stays. |
| Plan and actual chart | Prototype: `PlanActualChart.tsx`. `plugin/ui`: `ThresholdChart` shows a cumulative actual line against one constant threshold; no bars per month. | build new | No component shows bars per month with a plan line. Build `PlanActualChart` as a reusable component in `plugin/ui` (new pattern, see plan Q3). |
| Balance forecast chart | Prototype: `BalanceChart.tsx`. `plugin/ui`: `ThresholdChart` has a band above a threshold and one marker; the balance needs a band below the overdraft limit, a forecast series and a "today" marker. | adapt `ThresholdChart` or build new | See plan Q4. |
| Year grid | Prototype: `YearGrid.tsx` (custom `EuiTable`). `plugin/ui`: `ListTable` has no group rows and no footer "Summe" (PG-8); `GroupedTrendTable` has one value and a sparkline, not 12 month columns. | build new | A pivot of category × month is not a list (PT-10). Build `MonthGrid` (new pattern, see plan Q5). |
| Deviations | Prototype: `VarianceTable.tsx`. `plugin/ui`: `ListTable` with a configuration (PT-10). | reuse `ListTable` | Columns, status "Notiz fehlt" as a badge, sort by the size of the deviation. The 25 rows, count and pagination come from PT-10 (CR-9). |
| Details of a deviation | Prototype: tooltip with the note. `plugin/ui`: `DetailFlyout` (PT-8), `EventDetailPage` (PT-9). | reuse | A row opens the details (see plan Q7). |
| Upcoming payments | Prototype: `ForecastTab.tsx`, custom table with month rows. `plugin/ui`: `ListTable` with status (PT-4, PT-10). | reuse `ListTable` | The month rows are not in PT-10. The month goes into the date column and the sort (PG-9); "Kontostand danach" is an `amount` column. |
| Variable plan | Prototype: `VariablePlan` in `ForecastTab.tsx`. `plugin/ui`: `ListTable`. | reuse `ListTable` | A small list of months. |
| Switch between views in a tab | Prototype: `EuiButtonGroup` "Ist", "Plan", "Abweichung"; "Kommende Zahlungen", "Variable Ausgaben laut Plan"; the period of payments. | adapt | `EuiButtonGroup` per its EUI page. The period of the page goes into the page header (FL-8). |
| Help texts | Prototype: `Definition`, `Concept`. `plugin/ui`: none. | adapt | `EuiIconTip` with `type="question"` (H-4) and `EuiPopover` with `type="info"` (H-7). Small enough to stay inside the report code. |
| Status of a payment | Prototype: `LevelBadge`. `plugin/ui`: `StatusConfig` of `ListTable`, HS-9 (PR #70). | reuse | One mapping for all statuses. |
| Format of values | Prototype: `src/format.ts` with `Intl.DateTimeFormat('de-AT')`. `plugin/ui`: `src/format.ts` with a fixed month list. | reuse `plugin/ui` | F-13, AP-7. Add a function only where the report needs one. |
| Model of the report | Prototype: `src/model.ts`. `plugin/ui`: none. | build new (write again) | Logic part PT-0. Write it again with tests; do not copy (CLAUDE.md). |
| Demo data | Prototype: `src/data/demo.ts`. `plugin/ui`: `src/demo/` with Buchungen, Regeln, Empfänger, Ereignis. | adapt | One demo household for all pages of `plugin/ui`, so that the report and the lists show the same book. |
| Real data | Prototype: `tools/export_report_ui.py`, `local.json`. `main`: no export; PR #62 added `create_demo_book`. | adapt | Write the export again on `main` with tests (see plan Q8). `local.json` stays ignored by git. |
| Kitchen sink | Prototype: `KitchenSink.tsx`. `plugin/ui`: the catalog page. | do not rebuild | The catalog of `plugin/ui` replaces it. |

## Model of TimeChart (screenshot of the developer, 2026-12-12)

The developer gave a screenshot of the Kibana alert page "Avg latency is 557 ms in the last 5
mins" as the model of `TimeChart` (Q3a). It is the source of REF-E5. The image is not in the
repository. It shows four chart panels of one system (D-1, D-1a):

| Panel | Width | Content |
| --- | --- | --- |
| Latency | full | One line over time. A red band from the threshold to the top of the axis, starting at the alert. A vertical red marker line with a warning icon on top. A thin threshold line. A small time range bar under the plot. |
| Throughput | half | Two lines: the value and its average, in two colors. |
| Error rate | half | One line on a log axis and a flat threshold line in a second color. |
| Alerts history | full | Subtitle "Last 30 days". Two metrics above the chart: "28 Alerts triggered" (red), "45 minutes Avg time to recover". Two lines, a band above the threshold, many marker lines with a warning icon; a marker for many alerts shows a count badge ("8", "2"). |

Parts that each panel shares:

- Panel header: title in bold at the upper left; a link with an arrow at the upper right
  ("View in APM", "View errors", "View alerts").
- Value axis with short numbers ("3,000 ms", "1,500 ms", "0 ms"); time axis with times or dates.
- Axis caption under the time axis: "@timestamp per 30 seconds".
- Legend under the chart: a colored dot and the series name, also for one series.

Decision for `TimeChart`: one panel component with a header (title, optional subtitle, optional
link at the right, D-6a), the plot, an optional explanation line and an optional legend. A
configuration sets the series (line, dashed line, bars; value or average), the bands (above or
below a threshold, from a date), reference lines, and markers (icon, label, optional count).
The two metrics above the history chart are not part of `TimeChart`; a page puts them in its
own panel (B-6, BU-5).

Differences from the standard (the standard decides, CR rules):

| Screenshot | Rule | `TimeChart` |
| --- | --- | --- |
| Short titles: "Latency", "Throughput" | D-7: measure, unit, period, split | Full title: "Ausgaben 2026 je Monat in €: Budget und Ist". |
| Axis caption "@timestamp per 30 seconds" | D-7 (the title tells the interval, then remove axis titles), D-14 | No axis caption; the interval is in the title. |
| Legend for one series ("Average latency") | D-17: legend only for more than one series | Legend only from 2 series. |
| Band and marker in red only | D-36, CR-4: a text label for each band and marker | Label at the marker, explanation line under the chart. |
| English, "3,000 ms" | CR-1, F-1, F-5 | German, "3 Tsd. €" or whole euros through `format.ts`. |
| Count badge on a marker in red | CR-4, A-10 | The count is text in the marker label ("8 Überschreitungen"). No colored badge. |
| Link at the upper right of the panel header ("View in APM") | D-6a allows a value or an icon | A link with verb and noun and an arrow icon (CR-2, A-4), for example "Verlauf ansehen". Accepted with Q3a; T0 adds the link to D-6a. |
| Legend under the chart at each width | D-29: the legend moves from the right side to the bottom below 55 % of the width | The legend is under the chart at each width, as in the model and in `ThresholdChart`. A panel of `TimeChart` is at most the full width of the page section, so the right side gives too little room for the plot (D-27). Recorded as a decision of the run. |
| Value and average in two colors (Throughput) | D-23: the average as a dark line, the other series light, in the same hue | Average: dark line; value: light line of the same hue. |
| Time range bar under the plot (Latency) | D-3: each detail has a meaning | No time range bar. The page has no zoom. |

## New references

None. The EUI pages are in the plan, section 10. The screenshot adds detail to REF-E5.
