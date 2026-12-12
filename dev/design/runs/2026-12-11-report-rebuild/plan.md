# Plan: Rebuild the report UI prototype from the components of plugin/ui

Status: review done (2026-12-12). Section 9 holds the decisions. `review.md` lists the findings
and their repairs. The model of `TimeChart` is in `research.md`.

## 1. Goal

- End user: target group "Private": a household that keeps its own book (Q1).
- Time of the end user: a few minutes, about once a week and at the end of a month.
- Primary goal: "Bleibe ich im Budget, und reicht das Geld auf dem Girokonto bis zum Jahresende?"
- Secondary goals: find the categories with a large difference to the budget and their reason
  (note); see the upcoming payments and the lowest balance.
- Chart type for the primary goal (B-1, question 4): bars of the expenses per month with the
  budget as a line (C-3); the balance over time as a line with the overdraft limit (C-3, C-4).
- Both halves of the primary goal are on each tab: the chart of the tab answers the first half;
  the warning callout under the page header answers the second half when the balance goes below
  zero (B-3, H-10b).

## 2. Pattern and base

- Pattern: PT-1 (overview page) inside PT-11 (app frame). The tabs use PT-10 (lists), PT-4
  (planned items), PT-8 (details) and PT-9 (event page). Two new patterns: PT-12 "Time chart"
  (`TimeChart`) and PT-13 "Year grid" (`MonthGrid`). PT-0 for the model and the export.
- Base in the code:
  - `plugin/ui/src/frame/AppFrame.tsx`: reuse.
  - `plugin/ui/src/list/ListTable.tsx`: reuse for "Unterschiede zum Budget", "Kommende Zahlungen"
    and "Variable Ausgaben laut Budget".
  - `plugin/ui/src/detail/DetailFlyout.tsx`, `plugin/ui/src/event/EventDetailPage.tsx`: reuse.
  - `plugin/ui/src/event/ThresholdChart.tsx`: becomes a configuration of `TimeChart` (Q3a, Q4).
  - `plugin/ui/src/format.ts`: reuse. Add 3 functions (F-13):
    - `formatSignedAmount()`: "+120 €", "−80 €", "±0 €" (F-4), whole euros or 2 decimal places.
    - `formatShortMonth()`: "Jän.", "Feb.", "März" … "Dez." (F-9).
    - `formatAxisAmount()`: "12 Tsd. €", "3,4 Mio. €", whole euros below 1.000 (F-5).
  - Prototype `Report.tsx`, `PlanActualChart.tsx`, `BalanceChart.tsx`, `YearGrid.tsx`,
    `model.ts`, `tools/export_report_ui.py`: write again; do not copy (AGENTS.md).
- Data source: the demo household in `plugin/ui/src/demo/`; a local book through the export to
  `local.json` (Q6).

## 3. Layout

Frame: `AppFrame` (PT-11). Side menu (Q2, glossary):

```
Haushaltsbuch
  Übersicht
    Bericht            #bericht/ausgaben
  Daten
    Buchungen          #buchungen
    Regeln             #regeln
```

Page "Bericht" (PT-1, B-5a without the metric row, AP-1):

```
Breadcrumbs: Haushaltsbuch › Bericht                                           (PG-2)
Page header: "Bericht 2026"  description "Buchungen bis 7. Dezember 2026."  [badge "Testbuch"]
             year select only if the book has more years (Q7)
Warning callout, only when the forecast balance goes below zero, on each tab (B-3, E-20)
Panel 1 (full width): TimeChart of the tab
  Ausgaben:     "Ausgaben 2026 je Monat in €: ausgegeben, erwartet und Budget"
  Einnahmen:    "Einnahmen 2026 je Monat in €: eingenommen, erwartet und Budget"
  Unterschiede: the chart of the last selected tab "Ausgaben" or "Einnahmen" (default "Ausgaben")
  Prognose:     "Kontostand des Girokontos in € je Tag, Jänner 2026–Juni 2027: gebucht und
                erwartet", horizon "3 Monate" | "6 Monate" | "12 Monate" in the panel
Panel 2 (full width): EuiTabs size "m", the tab in the hash (PG-3)
  Ausgaben | Einnahmen | Unterschiede (12) | Prognose
  Ausgaben, Einnahmen: MonthGrid; view "Ausgegeben" | "Budget" | "Unterschied" (EuiButtonGroup),
                       link "Begriffe" at the upper right (H-25)
  Unterschiede: ListTable "Unterschiede zum Budget"; a row opens DetailFlyout (Q5)
  Prognose: ListTable "Kommende Zahlungen" or "Variable Ausgaben laut Budget" (EuiButtonGroup)
```

Order of the categories in a group of `MonthGrid`: by the amount of the year, the largest first
(PG-9, C-7). Groups: "Fixkosten", "Variabel", "Sparen und Kredit" for expenses; one group
"Einnahmen" has no group row.

The selected view of a button group and the horizon are in the hash too:
`#bericht/prognose/zahlungen/6` (PG-3, gap G9 in `review.md`).

## 4. UI text

All UI text is German (Austria), in sentence case (CR-1, L-1, L-3). The words come from the
column "Private" of the glossary (Q1) and from the new glossary rows of T0 (Q11). The end user is
"du", as in `plugin/ui/src/i18n.ts` (V-1).

### Frame and page

| Element | Text (German) | Rule |
| --- | --- | --- |
| Menu heading | Haushaltsbuch | glossary |
| Menu groups | Übersicht, Daten | L-3 |
| Page title | Bericht 2026 | L-3, F-10 |
| Page description | Buchungen bis 7. Dezember 2026. | PG-1, L-11, F-8 |
| Badge for the demo data | Testbuch (default badge color, not a severity color) | glossary, HS-7 |
| Year select, label | Jahr | L-3 |
| Tabs | Ausgaben, Einnahmen, Unterschiede (12), Prognose | L-3, glossary, PG-3 |
| Skeleton label | Bericht wird geladen | ST-4 |

### Warning and empty states

| Element | Text (German) | Rule |
| --- | --- | --- |
| Warning callout, title | Kontostand sinkt im März 2027 auf −312 € | E-20 (T0), F-2, F-10 |
| Warning callout, body | Die größte Zahlung davor ist „Versicherung“ am 15.03.2027 mit 840,00 €. Verschiebe eine Zahlung oder bring Geld auf das Girokonto. | E-20 (T0), T-2, F-8 |
| Warning callout, link | Kommende Zahlungen ansehen | CR-2, A-4 |
| Empty state, no transactions (whole page) | Noch keine Buchungen / Importiere im Chat einen Kontoauszug. Dann zeigt der Bericht deine Ausgaben und Einnahmen. / no button: the action is only in the chat | ST-1, ST-2 (row of T0), ST-3 |
| Info callout, no budget | Noch kein Budget / Lege im Chat ein Budget an, zum Beispiel „Budget für Lebensmittel: 400 € im Monat“. Dann zeigt der Bericht den Unterschied zum Budget. | ST-1, T-1, ST-2 (row of T0) |
| Chart title without a budget | Ausgaben 2026 je Monat in € | D-7 |
| Empty state, no income | Noch keine Einnahmen / Der Bericht zeigt Einnahmen, sobald eine Buchung auf eine Einnahmen-Kategorie geht. | ST-1, ST-2 |
| Empty state, no difference | Keine Unterschiede zum Budget / Bis November 2026 bleibt jede Kategorie im Budget. | ST-1, ST-2 |
| Empty state, no upcoming payment | Keine kommenden Zahlungen / In den nächsten 3 Monaten ist keine Zahlung geplant. / button group "Zeitraum der Prognose" stays visible | ST-1, ST-2 |
| Empty state, no result of a filter | Keine Zahlungen gefunden / Keine Zahlung passt zum Filter. / Filter zurücksetzen | ST-2, FL-9 |
| Error, `local.json` cannot be read | Das Buch kann nicht gelesen werden / Die Datei local.json hat einen Fehler in Zeile 12. Exportiere das Buch erneut. Bis dahin zeigt der Bericht das Testbuch. | E-2, E-12 to E-14, E-16, ST-2 |

### Charts

| Element | Text (German) | Rule |
| --- | --- | --- |
| Title, expenses | Ausgaben 2026 je Monat in €: ausgegeben, erwartet und Budget | D-7, CR-7 |
| Title, income | Einnahmen 2026 je Monat in €: eingenommen, erwartet und Budget | D-7 |
| Series, expenses | Ausgegeben (bars), Erwartet bis Monatsende (same hue, texture, running month only), Budget (dark dashed line) | D-17, D-23, D-24, D-35, D-37 (T0) |
| Description, expenses (D-33) | Ausgaben je Monat 2026 gegen das Budget. 3 von 11 Monaten liegen über dem Budget, am meisten der Oktober mit +412 €. | D-33, F-4 |
| Title, balance | Kontostand des Girokontos in € je Tag, Jänner 2026–Juni 2027: gebucht und erwartet | D-7, F-10, F-11 |
| Series, balance | Gebucht (line), Erwartet (dashed line, same hue) | D-24, D-37 (T0) |
| Band, balance | Unter dem Überziehungsrahmen (−1.000 €) | D-36 |
| Reference lines and markers, balance | 0 €, Heute, Jahreswechsel | D-36, D-12a |
| Explanation line, balance | Die Fläche zeigt den Bereich unter dem Überziehungsrahmen. „Heute“ trennt gebuchte und erwartete Werte. | D-36, CR-4 |
| Description, balance | Der Kontostand sinkt bis März 2027 auf −312 € und bleibt über dem Überziehungsrahmen. | D-33 |
| Button group, horizon: legend and options | Zeitraum der Prognose: 3 Monate, 6 Monate, 12 Monate (no-break space) | IM-1, F-7 |

### Year grid (`MonthGrid`)

| Element | Text (German) | Rule |
| --- | --- | --- |
| Button group, legend and options | Werte der Tabelle: Ausgegeben, Budget, Unterschied (income: Eingenommen, Budget, Unterschied) | IM-1, Q11 |
| Columns | Kategorie, Jän., Feb., März … Dez., Ausgegeben, Budget, Erwartet bis Jahresende, Unterschied zum Budget | F-9, PG-5, Q11 |
| Count line | 24 Kategorien | CR-9 (exception Q12) |
| Group rows | Fixkosten, Variabel, Sparen und Kredit | L-3 |
| Footer row | Summe | PG-8 |
| Icon, month over budget | arrow up, text "Über Budget" for the screen reader and the tooltip | A-2, A-10, CR-4 |
| Icon, note | comment icon, text "Mit Notiz" and the note in the tooltip | A-2, H-4 |
| Link and popover | Begriffe | H-25, H-26 |
| Popover "Begriffe" | Ausgegeben: die gebuchten Ausgaben bis heute. Budget: der Betrag für das ganze Jahr. Erwartet bis Jahresende: ausgegeben in den vergangenen Monaten, im laufenden Monat der größere Betrag aus Ausgegeben und Budget, in den restlichen Monaten das Budget. Unterschied zum Budget: Erwartet bis Jahresende minus Budget. | H-25 to H-27, BU-11 |

### Lists

| Element | Text (German) | Rule |
| --- | --- | --- |
| "Unterschiede zum Budget": columns | Monat, Kategorie, Budget, Ausgegeben, Unterschied, Notiz | PG-4, F-9 |
| "Unterschiede zum Budget": count | 1–12 von 12 Unterschieden | TB-2 |
| "Unterschiede zum Budget": row action | Details ansehen | CR-2, BU-7 |
| "Unterschiede zum Budget": status | Notiz fehlt (warning) | PG-11, HS-3, HS-9 |
| "Kommende Zahlungen": columns | Datum (07.12.2026), Empfänger, Kategorie, Betrag, Status, Kontostand danach | F-8, glossary, PG-4 |
| "Kommende Zahlungen": count | 1–25 von 31 Zahlungen | TB-2 |
| "Kommende Zahlungen": statuses | Bezahlt (good), Fällig (warning), Überfällig (danger), Geplant (neutral) | HS-1 to HS-5, HS-9 |
| "Variable Ausgaben laut Budget": columns | Monat, Budget, Schon ausgegeben, In der Prognose | PG-4 |
| "Variable Ausgaben laut Budget": count | 1–7 von 7 Monaten | TB-2 |
| Button group, legend and options | Ansicht der Prognose: Kommende Zahlungen, Variable Ausgaben laut Budget | IM-1 |
| Help "In der Prognose" | In der Prognose: das Budget minus die schon gebuchten Ausgaben des Monats. Die Prognose verteilt den Betrag gleichmäßig auf die restlichen Tage. | H-4 to H-6, BU-9 |

### Details

| Element | Text (German) | Rule |
| --- | --- | --- |
| `DetailFlyout` title and date | Lebensmittel im Oktober 2026 | F-10 |
| Key facts | Budget 400 €, Ausgegeben 812 €, Unterschied +412 €, Status "Notiz fehlt" | BU-5, F-4 |
| Reason sentence | Die Ausgaben für Lebensmittel liegen im Oktober 2026 412 € über dem Budget. | PT-8 |
| Related section | Buchungen im Oktober 2026 (date, Empfänger, Betrag) | PT-8 |
| Link to the event page | Verlauf ansehen | CR-2, A-4 |
| Close button | Details schließen | PT-8, PG-12 |
| `EventDetailPage` title | Lebensmittel: 412 € über Budget im Oktober 2026 | PT-9, glossary |
| `EventDetailPage` primary action | none: the budget changes only in the chat | BU-4, PG-1 |
| `EventDetailPage` chart | Ausgaben für Lebensmittel im Oktober 2026 in €, Summe bis zum Tag: ausgegeben und Budget | D-7 |

## 5. Rules that apply

| Rule | How the design applies it |
| --- | --- |
| CR-1, L-1, L-3, V-11 | German (Austria), sentence case; one term for one thing (section 4, Q11). |
| CR-2, V-10, A-4 | "Details ansehen", "Verlauf ansehen", "Kommende Zahlungen ansehen", "Filter zurücksetzen". |
| CR-4, A-2, A-10 | Arrow and note icons with a text; bands and markers with a label. |
| CR-5, E-2, E-12 to E-14, E-16 | Error banner when `local.json` cannot be read. |
| E-20 (T0) | Warning callout for the balance below zero, on each tab. |
| CR-7, D-2, D-7 | Theme of Elastic Charts; titles with measure, unit, period and split. Without a budget the title changes. |
| D-12, D-12a | The balance axis has a second level for the year change. |
| D-17, D-23, D-24, D-35, D-37 (T0) | Legend from 2 series; the budget a dark dashed line; the projected part in the hue of its actual series, with a texture or a dash. |
| D-31, D-32, D-33, CR-14 | `ariaLabelledBy`, `ariaLabelHeadingLevel` for the chart of the tab, `ariaDescription`, `ariaUseDefaultSummary={false}`. |
| D-36 | The overdraft band, "Heute" and "Jahreswechsel" have text labels. |
| C-3, C-4 | Bars for months; a line for the balance. |
| CR-9, TB-2, TB-7 | Lists through `ListTable`. `MonthGrid` shows a count without pagination (exception Q12, PG-13 of T0). |
| CR-10, ST-1 to ST-4 | Section 4: empty states, a skeleton while the data loads. |
| CR-13, HS-3, HS-7 to HS-9 | Statuses through `StatusConfig`; the badge "Testbuch" has no severity color. |
| CR-15, IM-1 | EUI pages in section 10, and a comment at the top of each component. |
| AP-1, B-1, B-3, B-5a | No metric row; the chart that answers the primary goal is first; the warning is on each tab. |
| PG-1, PG-2 | Page header with one description sentence; breadcrumbs in `AppFrame`. |
| PG-3 | Tabs `size="m"`; the tab, the view and the horizon in the hash. |
| PG-4 to PG-8 | `MonthGrid`: amounts right, no cut, width in `em`, tabular numerals, footer "Summe". |
| PG-9, C-7 | Categories by amount, the largest first; planned payments the soonest first (PG-9 of T0). |
| PG-10, PG-12 | 1 row action; the focus goes back to the row link after the flyout closes. |
| F-1 to F-5 | Whole euros for each sum of a category and a month, in the grid, the charts and "Unterschiede zum Budget"; 2 decimal places for single payments and "Kontostand danach" (F-5, gap G10). |
| F-4 | Differences with a sign: `formatSignedAmount()`. |
| F-7 to F-11, C-31 | No-break space; list dates "07.12.2026"; ranges "Jänner 2026–Juni 2027"; the period of the forecast in its title. |
| F-9 | "Jän." through `formatShortMonth()`. |
| F-12 | Short category names; the account path only in a tooltip. |
| H-4 to H-6 | Tooltip for "In der Prognose". |
| H-25 to H-27 | One link "Begriffe" and one popover for the terms of `MonthGrid`. |
| FL-8, FL-9 | The year in the header; the horizon in the tab "Prognose" (exception Q7, FL-8 of T0); "Filter zurücksetzen". |

## 6. Budget

| Budget | Value in this design | Maximum |
| --- | --- | --- |
| BU-1 | Expenses chart: 3 series (Ausgegeben, Erwartet bis Monatsende, Budget). Balance: 2 series (Gebucht, Erwartet). | 5 |
| BU-4 | Page header: 0 primary actions. `EventDetailPage`: 0. `DetailFlyout`: 0. | 1 |
| BU-5 | No metric row. `DetailFlyout`: 4 key facts. | 4 |
| BU-6 | 4 tabs | 6 |
| BU-7 | "Unterschiede zum Budget": 1 row action | 2 |
| BU-9 | Tooltip "In der Prognose": 22 words | 39 |
| BU-11 | Popover "Begriffe": 1 definition list, no paragraph | 3 |

## 7. Conflicts and gaps

| Rule or gap | Conflict | Decision of the developer |
| --- | --- | --- |
| gap | No basic chart component; no pattern for bars per month with a budget line. | Q3a: base `TimeChart`, new pattern PT-12. |
| gap | No pattern for a grid of category × month with group rows. | Q3b: `MonthGrid`, new pattern PT-13. |
| gap | `ThresholdChart` shows a band above a threshold; the balance needs a band below the overdraft limit, a forecast series and a "today" marker. | Q4 with Q3a: options of `TimeChart`. |
| FL-8 | The page has two periods: the year of the report and the horizon of the forecast. FL-8 wants one control in the page header. | Q7: accepted. The year is in the header; the horizon is in the tab "Prognose". T0 adds the rule. |
| PT-4 | The prototype groups the payments by month with a month row. `ListTable` has no group rows. | Q8: plain list by date, the soonest first. |
| PG-9 | PG-9 sorts transactions with the newest first. The upcoming payments (also "Bezahlt") are sorted with the soonest first. | Q8: accepted. T0 adds "soonest first" for planned items to PG-9. |
| CR-9 | `MonthGrid` has no pagination of 25 rows. | Q12: accepted. A count line, all rows on one page. T0 adds PG-13. |
| D-6a | `TimeChart` has a link at the upper right of the panel header; D-6a allows a value or an icon. | Accepted with Q3a (model REF-E5). T0 adds the link to D-6a. |
| glossary | The UI does not select a target group yet (spec #12). The glossary has no terms for budget reports. | Q1: the words of "Private". Q11: plain words; T0 adds them to the glossary. |
| gaps G1 to G13 | The gaps of the review (`review.md`). | Q13: ticket T0 adds the rules before T1 to T6 cite them. |

## 8. Prototype

- Needed: no (Q10). The prototype on `claude/wonderful-feynman-036dsc` already answers the layout
  questions; the components exist. The build is a rewrite in phase B.
- Branch: none.
- Variants: none.

## 9. Decisions

| # | Question | Answer | Rules |
| --- | --- | --- | --- |
| R1 | Where does the rebuilt report live? | `plugin/ui` on `main`, with tickets and PRs. | ADR 0005 |
| R2 | How to remove the name of the private project from the prototype branch? | Commit `8e536b0` now; delete the branch after the merge of the rebuild. | — |
| Q1 | Which target group sets the words? | "Private": Haushaltsbuch, Budget, Kategorie, Empfänger, Ausgaben, Einnahmen. | glossary, V-11 |
| Q2 | How do the report and the catalog share `plugin/ui`? | `index.html` is the app "Haushaltsbuch" with the side menu (Übersicht › Bericht; Daten › Buchungen, Regeln). The catalog moves to `katalog.html` and stays as it is. The review renamed the group "Buch" to "Daten" (glossary). | PT-11, PG-2 |
| Q3a | Is there a basic chart component? | No: `Sparkline` and `ThresholdChart` each build their own chart. Build a base component `TimeChart` with one configuration object (series, bands, reference lines, markers, explanation line; theme and accessible text set once). New pattern PT-12. Model: the screenshot of the Kibana alert page (REF-E5), described in `research.md`, section "Model of TimeChart". | D-1, D-1a, D-2, D-31, D-33 |
| Q3b | How is the year grid built? | New reusable component `MonthGrid` on a custom `EuiTable` (new pattern PT-13), with a catalog page. Not `EuiDataGrid`: it cuts amounts and has no group rows. | PG-4 to PG-8 |
| Q4 | How does the balance forecast get a band under the limit, a forecast series and a "today" marker? | The developer selected "extend `ThresholdChart`". With Q3a, `ThresholdChart` becomes a configuration of `TimeChart`, and `TimeChart` gets the band side "above" or "below", a dashed forecast series and a "today" marker. | PT-9, D-36 |
| Q5 | What opens from a row of "Unterschiede zum Budget"? | `DetailFlyout` (PT-8): budget, spent, difference, note or "Notiz fehlt", the transactions of the month. Its link "Verlauf ansehen" opens `EventDetailPage` (PT-9) with the cumulative chart of the month. | PT-8, PT-9 |
| Q6 | How does a real book reach the report? | Write the export again on `main` with tests: budget from `custom "plan"`, schedules, notes. `local.json` stays ignored by git. | PT-0 |
| Q7 | Where do the year and the horizon of the forecast go? | The page header shows the year ("Bericht 2026"); a year select only if the book has more years. The horizon 3, 6 or 12 months is an `EuiButtonGroup` in the chart panel of the tab "Prognose"; it sets the chart and the list of payments. Accepted conflict with FL-8 (section 7). | FL-8, C-31 |
| Q8 | How does the list of upcoming payments show the months? | Plain `ListTable` sorted by date, the soonest first, the date as "07.12.2026". No group rows in `ListTable`. | PT-4, PT-10, PG-9, F-8 |
| Q9 | Are the slices correct? | Yes (section 11). Q13 adds T0. | — |
| Q10 | Is a new prototype necessary? | No. | step 6 of `feature-design` |
| Q11 | Which words for actual, projection and difference? | Plain words: "Ausgegeben" or "Eingenommen", "Erwartet bis Monatsende" (chart), "Erwartet bis Jahresende" (grid), "Unterschied zum Budget"; the balance "Gebucht" and "Erwartet". T0 adds them to the glossary for all target groups. | V-6, V-11, H-6 |
| Q12 | Does `MonthGrid` paginate? | No. A count line ("24 Kategorien") and all rows on one page. Accepted exception to CR-9. | CR-9, TB-2 |
| Q13 | Where do the rules for the gaps of the review go? | Ticket T0 adds them to the standards and the glossary. T0 runs parallel to T1; T2 to T6 wait for T0. | — |

## 10. EUI pages

Paths are under `https://eui.elastic.co/docs/`. Read 2026-12-11.

| Component | EUI page | Props used | "Do" and "Don't" items |
| --- | --- | --- | --- |
| `EuiTabs`, `EuiTab` | `components/containers/tabs/` | `size` (medium), `isSelected`, `onClick`, `href` | Tabs organize in-page content. Do not change the breadcrumbs or the main navigation; only the hash. Sync the selected tab with the URL. Use `href` for primary page content. |
| `EuiButtonGroup` | `components/navigation/buttons/group/` | `legend` (required), `options`, `idSelected`, `onChange`, `buttonSize` | `legend` is required. Each option has a unique `id`. Do not use `color`. |
| `EuiTable` (custom) | `components/tables/custom/` | `tableLayout="auto"`, `scrollableInline`, `compressed`, `EuiTableFooter`, `EuiTableFooterCell`, `mobileOptions.header` | For behavior that `EuiBasicTable` does not have. Give each cell `mobileOptions.header`. Use `textOnly` for text cells. |
| `EuiDataGrid` | `components/data-grid/` | not used | The grid cuts cell text; this is against PG-5. No group rows. |
| `EuiIconTip`, `EuiToolTip` | `components/display/tooltip/` | `type="question"`, `content`, `aria-label` | Short, non-essential information. Anchor to a focusable element. Plain text only. |
| `EuiPopover` | `components/containers/popover/` | `button`, `isOpen`, `closePopover`, `EuiPopoverTitle` | Read in T3 before the build (CR-15). |
| `EuiCallOut` | `components/display/callout/` | `title`, `color="warning"`, `iconType="warning"` | Read in T5 before the build (CR-15). |
| Elastic Charts `Settings` | `dataviz/accessibility-features/` | `ariaLabelledBy`, `ariaLabelHeadingLevel`, `ariaDescription`, `ariaUseDefaultSummary={false}` | Turn off the default summary when you give a description. |
| Elastic Charts bars and lines | `dataviz/types/time-series/`, `dataviz/types/categorical/` | `BarSeries`, `LineSeries`, `xScaleType` | Use a line chart for small changes. The pages have no example for a plan line, a threshold or a "today" marker. |
| `AppFrame`, `ListTable`, `DetailFlyout`, `EventDetailPage`, `ThresholdChart` | see the comments at the top of each file in `plugin/ui/src/` | — | — |

## 11. Slices

| Ticket | Visible result | Blocked by |
| --- | --- | --- |
| T0 | The rules and glossary rows for the gaps G1 to G13 of `review.md` are in the standards; `tests/test_design_docs.py` passes. Copies ADR 0006 to `dev/adr/`. | — |
| T1 | `TimeChart` (PT-12) with a catalog page `#zeitverlauf` that shows the four panels of the model in German, with demo data. `ThresholdChart` is a configuration of it; `#ereignis` looks the same. The 3 new format functions. | — |
| T2 | App "Haushaltsbuch" on `index.html`, catalog on `katalog.html`. Demo household and report model. Page "Bericht 2026" with the tabs "Ausgaben" and "Einnahmen", the chart of the tab, the empty states and the info callout "Noch kein Budget". | T0, T1 |
| T3 | `MonthGrid` (PT-13) with a catalog page, in the tabs "Ausgaben" and "Einnahmen" with the views and the popover "Begriffe". | T2 |
| T4 | Tab "Unterschiede": `ListTable`, `DetailFlyout`, link "Verlauf ansehen" to `EventDetailPage`. | T2 |
| T5 | Tab "Prognose": balance chart with the overdraft band, forecast, "Heute" and the year change; horizon; the two lists; the warning callout on each tab. | T2 |
| T6 | Export of a local book to `local.json` (Python, tests); the report shows it in place of the demo data, with the error banner for a file that cannot be read. | T2 |

After the merge of T0 to T6: delete the branch `claude/wonderful-feynman-036dsc` (R2).
