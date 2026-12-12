# Plan: Rebuild the report UI prototype from the components of plugin/ui

Status: grilling done (2026-12-12). Section 9 holds the decisions. The model of `TimeChart` is in `research.md`.

## 1. Goal

- End user: target group "Private" (a household that keeps its own book). To confirm: Q1.
- Time of the end user: a few minutes, about once a week and at the end of a month.
- Primary goal: "Bleibe ich im Budget, und reicht das Geld auf dem Girokonto bis zum Jahresende?"
- Secondary goals: find the categories with a large deviation and their reason (note); see the
  upcoming payments and the lowest balance.
- Chart type for the primary goal (B-1, question 4): bars of the actual per month with the plan as
  a line (C-3, C-6); the balance over time as a line with the overdraft limit (C-4).

## 2. Pattern and base

- Pattern: PT-1 (overview page) inside PT-11 (app frame). Tabs use PT-10 (lists), PT-4 (planned
  items), PT-8 (details) and PT-9 (event page). Two new patterns: PT-12 "Plan and actual per
  month" (chart) and PT-13 "Year grid" (category × month). PT-0 for the model and the export.
- Base in the code:
  - `plugin/ui/src/frame/AppFrame.tsx` — reuse.
  - `plugin/ui/src/list/ListTable.tsx` — reuse for "Abweichungen", "Kommende Zahlungen",
    "Variable Ausgaben laut Budget".
  - `plugin/ui/src/detail/DetailFlyout.tsx`, `plugin/ui/src/event/EventDetailPage.tsx` — reuse.
  - `plugin/ui/src/event/ThresholdChart.tsx` — adapt for the balance forecast (Q4).
  - `plugin/ui/src/format.ts` — reuse, add functions only where needed (F-13).
  - Prototype `Report.tsx`, `PlanActualChart.tsx`, `YearGrid.tsx`, `model.ts` — write again in
    `plugin/ui`; do not copy (CLAUDE.md).
- Data source: the demo household in `plugin/ui/src/demo/`; a local book through an export to
  `local.json` (Q6).

## 3. Layout

Frame: `AppFrame` (PT-11). Side menu (Q2):

```
Haushaltsbuch
  Übersicht
    Bericht            #bericht/ausgaben
  Buch
    Buchungen          #buchungen
    Regeln             #regeln
```

Page "Bericht" (PT-1, layout of B-5a without the metric row, AP-1):

```
Breadcrumbs: Haushaltsbuch › Bericht                                        (PG-2)
Page header: "Bericht 2026"   description "Stand 7. Dezember 2026"   [badge "Demo-Daten"]
Panel 1 (full width): chart of the tab
  Ausgaben, Einnahmen, Abweichungen: PlanActualChart "Ausgaben 2026 je Monat in €: Budget und Ist"
  Prognose: balance chart "Kontostand Girokonto in €: Verlauf und Prognose", horizon 3 | 6 | 12 Monate
Panel 2 (full width): EuiTabs size "m" in the hash (PG-3)
  Ausgaben | Einnahmen | Abweichungen (12) | Prognose
  Ausgaben, Einnahmen: MonthGrid with the mode Ist | Budget | Abweichung (EuiButtonGroup)
  Abweichungen: ListTable; a row opens DetailFlyout (Q5)
  Prognose: ListTable "Kommende Zahlungen" or "Variable Ausgaben laut Budget" (EuiButtonGroup)
```

## 4. UI text

| Element | Text (German) | Rule |
| --- | --- | --- |
| Menu heading | Haushaltsbuch | glossary (Private: book) |
| Page title | Bericht 2026 | L-3, F-10 |
| Page description | Stand 7. Dezember 2026 | F-8, PG-1 |
| Badge for demo data | Demo-Daten | PG-11 |
| Tabs | Ausgaben, Einnahmen, Abweichungen (12), Prognose | L-3, glossary |
| Chart title, expenses | Ausgaben 2026 je Monat in €: Budget und Ist | D-7, CR-7 |
| Chart title, balance | Kontostand Girokonto in €: Verlauf und Prognose | D-7 |
| Mode of the year grid | Ist, Budget, Abweichung | L-3 |
| Columns of the year grid | Kategorie, Jän. … Dez., Ist, Budget, Hochrechnung, Abweichung | F-9, PG-5 |
| Footer row | Summe | PG-8 |
| Deviation without note | Notiz fehlt (badge, warning) | PG-11, HS-3 |
| Statuses of payments | Bezahlt (good), Fällig (warning), Überfällig (danger), Geplant (neutral) | HS-1 to HS-5, HS-9 |
| Callout when the balance goes below zero | Kontostand sinkt im März 2027 auf −312 € | E-12 to E-14, F-2 |
| Empty state, no transactions | Noch keine Buchungen / Nach dem Import eines Kontoauszugs zeigt der Bericht Budget und Ist. / Kontoauszug importieren | ST-1, ST-2 |
| Empty state, no budget | Noch kein Budget / Ohne Budget zeigt der Bericht nur das Ist. / (no action in the UI; the chat sets the budget) | ST-1 |
| Help: Hochrechnung | Die Hochrechnung ist der erwartete Betrag für das ganze Jahr: Ist der vergangenen Monate plus Budget der restlichen Monate. | H-4, H-5, H-6 |

The terms "Budget" or "Plan", "Empfänger" or "Zahlungspartner" depend on Q1.

## 5. Rules that apply

| Rule | How the design applies it |
| --- | --- |
| CR-7, D-2, D-7 | Charts with the theme of Elastic Charts; titles with measure, unit, period, split. |
| CR-9, TB-2, TB-7 | All lists through `ListTable`: count, 25 rows, right-aligned amounts. |
| CR-10, ST-1, ST-2, ST-4 | Empty states for no transactions, no budget, no deviation, no payment; skeleton while the data loads. |
| CR-13, HS-7 to HS-9 | Status of payments and "Notiz fehlt" through `StatusConfig`. |
| CR-14, D-31, D-33 | Each chart has `ariaLabelledBy` (its title) and `ariaDescription` with the main message; `ariaUseDefaultSummary={false}`. |
| CR-15, IM-1 | EUI pages in section 10, and a comment at the top of each component. |
| AP-1, B-1, B-5a | No metric row; the chart that answers the primary goal is first. |
| PG-1, PG-2 | Page header with one description sentence; breadcrumbs in `AppFrame`. |
| PG-3 | Tabs `size="m"`, the tab in the hash: `#bericht/ausgaben`. |
| PG-4 to PG-8 | Year grid: amounts right, no cut (custom `EuiTable`, not `EuiDataGrid`), width in `em`, tabular numerals, footer "Summe". |
| F-1 to F-5, F-9, F-12 | Shared format functions; whole euros in the grid and the charts, 2 decimal places in the lists; "Jän."; short category names. |
| F-3 | Expenses and income as positive values; the balance and "Kontostand danach" with a sign. |
| F-4 | The deviation always with a sign: "+120 €", "−80 €", "±0 €". |
| A-10, CR-4 | A month over budget: an arrow icon and the text, not color alone. |
| C-3, C-4, C-6 | Bars for months with a budget line; a line for the balance. |
| D-17 | Legend only for more than one series. |
| D-36 | The overdraft band has a text label. |
| FL-8 | See Q7. |
| H-4, H-7 | `EuiIconTip` for "Hochrechnung"; a popover for "So rechnet die Tabelle". |

## 6. Budget

| Budget | Value in this design | Maximum |
| --- | --- | --- |
| BU-1 | PlanActualChart: 3 series (Ist, Hochrechnung, Budget). Balance: 2 series (Verlauf, Prognose). | 5 |
| BU-4 | Page header: 0 primary actions | 1 |
| BU-5 | No metric row | 4 |
| BU-6 | 4 tabs | 6 |
| BU-7 | Abweichungen: 1 row action ("Details ansehen") | 2 |

## 7. Conflicts and gaps

| Rule or gap | Conflict | Decision of the developer |
| --- | --- | --- |
| gap | No basic chart component; no pattern for bars per month with a plan line. | Q3a: base `TimeChart`, new pattern PT-12. |
| gap | No pattern for a grid of category × month with group rows. | Q3b: `MonthGrid`, new pattern PT-13. |
| gap | `ThresholdChart` shows a band above a threshold; the balance needs a band below the overdraft limit, a forecast series and a "today" marker. | Q4 with Q3a: options of `TimeChart`. |
| FL-8 | The page has two periods: the year of the report and the horizon of the forecast. FL-8 wants one control in the page header. | Q7: accepted. The year is in the header; the horizon is in the tab "Prognose". |
| PT-4 | The prototype groups the payments by month with a month row. `ListTable` has no group rows. | Q8: plain list by date, the soonest first. |
| glossary | The UI does not select a target group yet (spec #12). | Q1: the words of "Private". |

## 8. Prototype

- Needed: no. The prototype on `claude/wonderful-feynman-036dsc` already answers the layout
  questions; the components exist. The build is a rewrite in phase B.
- Branch: none.
- Variants: none.

## 9. Decisions

| # | Question | Answer | Rules |
| --- | --- | --- | --- |
| R1 | Where does the rebuilt report live? | `plugin/ui` on `main`, with tickets and PRs. | ADR 0005 |
| R2 | How to remove the name of the private project from the prototype branch? | Commit `8e536b0` now; delete the branch after the merge of the rebuild. | — |
| Q1 | Which target group sets the words? | "Private": Haushaltsbuch, Budget, Kategorie, Empfänger, Ausgaben, Einnahmen. | glossary, V-11 |
| Q2 | How do the report and the catalog share `plugin/ui`? | `index.html` is the app "Haushaltsbuch" with the side menu (Übersicht › Bericht; Buch › Buchungen, Regeln). The catalog moves to `katalog.html` and stays as it is. | PT-11, PG-2 |
| Q3a | Is there a basic chart component? | No: `Sparkline` and `ThresholdChart` each build their own chart. Build a base component `TimeChart` with one configuration object (series, bands, reference lines, markers, explanation line; theme and accessible text set once). New pattern PT-12. Model: the screenshot of the Kibana alert page (REF-E5), described in `research.md`, section "Model of TimeChart". | D-1, D-1a, D-2, D-31, D-33 |
| Q3b | How is the year grid built? | New reusable component `MonthGrid` on a custom `EuiTable` (new pattern PT-13), with a catalog page. Not `EuiDataGrid`: it cuts amounts and has no group rows. | PG-4 to PG-8 |
| Q4 | How does the balance forecast get a band under the limit, a forecast series and a "today" marker? | The developer selected "extend `ThresholdChart`". With Q3a, `ThresholdChart` becomes a configuration of `TimeChart`, and `TimeChart` gets the band side "above" or "below", a dashed forecast series and a "today" marker. | PT-9, D-36 |
| Q5 | What opens from a row of "Abweichungen"? | `DetailFlyout` (PT-8): budget, actual, deviation, note or "Notiz fehlt", the transactions of the month. Its link "Verlauf ansehen" opens `EventDetailPage` (PT-9) with the cumulative chart of the month. | PT-8, PT-9 |
| Q7 | Where do the year and the horizon of the forecast go? | The page header shows the year ("Bericht 2026"); a year select only if the book has more years. The horizon 3, 6 or 12 months is an `EuiButtonGroup` in the chart panel of the tab "Prognose"; it sets the chart and the list of payments. Accepted conflict with FL-8 (section 7). | FL-8, C-31 |
| Q9 | Are the slices T1 to T6 correct? | Yes (section 11). | — |
| Q10 | Is a new prototype necessary? | No. The old prototype settled the layout; the components exist. | step 6 of `feature-design` |
| Q8 | How does the list of upcoming payments show the months? | Plain `ListTable` sorted by date, the soonest first, the month in the date column. No group rows in `ListTable`. PG-9 is for transactions; planned payments are not transactions. | PT-4, PT-10, PG-9 |
| Q6 | How does a real book reach the report? | Write the export again on `main` with tests: budget from `custom "plan"`, schedules, notes. `local.json` stays ignored by git. | PT-0 |

## 10. EUI pages

Paths are under `https://eui.elastic.co/docs/`. Read 2026-12-11.

| Component | EUI page | Props used | "Do" and "Don't" items |
| --- | --- | --- | --- |
| `EuiTabs`, `EuiTab` | `components/containers/tabs/` | `size` (medium), `isSelected`, `onClick`, `href` | Tabs organize in-page content. Do not change the breadcrumbs or the main navigation; only the hash. Sync the selected tab with the URL. Use `href` for primary page content. |
| `EuiButtonGroup` | `components/navigation/buttons/group/` | `legend` (required), `options`, `idSelected`, `onChange`, `buttonSize` | `legend` is required. Each option has a unique `id`. Do not use `color`. |
| `EuiTable` (custom) | `components/tables/custom/` | `tableLayout="auto"`, `scrollableInline`, `compressed`, `EuiTableFooter`, `EuiTableFooterCell`, `mobileOptions.header` | For behavior that `EuiBasicTable` does not have. Give each cell `mobileOptions.header`. Use `textOnly` for text cells. |
| `EuiDataGrid` | `components/data-grid/` | not used | The grid cuts cell text; this is against PG-5. No group rows. |
| `EuiIconTip`, `EuiToolTip` | `components/display/tooltip/` | `type="question"`, `content`, `aria-label` | Short, non-essential information. Anchor to a focusable element. Plain text only. |
| Elastic Charts `Settings` | `dataviz/accessibility-features/` | `ariaLabelledBy`, `ariaDescription`, `ariaUseDefaultSummary={false}` | Turn off the default summary when you give a description. |
| Elastic Charts bars and lines | `dataviz/types/time-series/`, `dataviz/types/categorical/` | `BarSeries`, `LineSeries`, `xScaleType` | Use a line chart for small changes. The pages have no example for a plan line, a threshold or a "today" marker. |
| `AppFrame`, `ListTable`, `DetailFlyout`, `EventDetailPage`, `ThresholdChart` | see the comments at the top of each file in `plugin/ui/src/` | — | — |

## 11. Slices (proposal)

| Ticket | Visible result | Blocked by |
| --- | --- | --- |
| T1 | `TimeChart` (PT-12) with a catalog page `#zeitverlauf` that shows the four panels of the model in German, with demo data. `ThresholdChart` is a configuration of it; `#ereignis` looks the same. Copies the ADR to `dev/adr/`. | — |
| T2 | App "Haushaltsbuch" on `index.html`, catalog on `katalog.html`. Demo household and report model. Page "Bericht 2026" with the tabs "Ausgaben" and "Einnahmen" and the chart "Budget und Ist je Monat". | T1 |
| T3 | `MonthGrid` (PT-13) with a catalog page, in the tabs "Ausgaben" and "Einnahmen" with the modes "Ist", "Budget", "Abweichung". | T2 |
| T4 | Tab "Abweichungen": `ListTable`, `DetailFlyout`, link "Verlauf ansehen" to `EventDetailPage`. | T2 |
| T5 | Tab "Prognose": balance chart with the overdraft band, forecast and "today"; horizon; lists "Kommende Zahlungen" and "Variable Ausgaben laut Budget". | T2 |
| T6 | Export of a local book to `local.json` (Python, tests); the report shows it in place of the demo data. | T2 |

After the merge of T1 to T6: delete the branch `claude/wonderful-feynman-036dsc` (R2).
