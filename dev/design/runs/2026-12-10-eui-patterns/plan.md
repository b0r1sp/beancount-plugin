# Plan: Reusable EUI components from the pattern screenshots

## 1. Goal

- End user: the end user of the report UI (all three target groups). The end user sees the same
  frame, lists and details on each page.
- Users of the components: the developer and the agents that build the views of this plugin.
- Time of the end user: each view is read in less than one minute. Lists are scanned, not read.
- Primary goal: one set of reusable components on `main` that applies the design standard, so that
  each new view starts from a pattern and not from an empty file.
- Secondary goals: rebuild the report UI prototype from these components (separate spec, R3-Q9).
  Move the components to a separate package when a second project needs them (R2-Q2).

## 2. Pattern and base

- Patterns (new in `dev/design/patterns.md`):

  | ID | Pattern | Component | Source |
  | --- | --- | --- | --- |
  | PT-7 | Grouped table with trend and expandable examples | `GroupedTrendTable` | S1 |
  | PT-8 | Detail flyout from a list | `DetailFlyout` | S2 |
  | PT-9 | Event detail page with a threshold chart | `EventDetailPage`, `ThresholdChart` | S3 |
  | PT-10 | List page: base for all lists | `ListTable`, `ListPage` | S4 |
  | PT-11 | App frame | `AppFrame` | S3 |

- PT-2, PT-4, PT-5 and PT-6 use PT-10 for their lists (R2-Q7b).
- Base in the code: new package `plugin/ui/` on `main` (Vite, React 18, `@elastic/eui` 124,
  `@elastic/charts` 74). The components import only React, EUI and the charts library, never
  an app framework. Models: the list page of an earlier private EUI project of the developer
  (structure only) and the prototype layout. Adapt them and write the code again (`research.md`).
- Data source: demo data in `plugin/ui/src/demo/`. No real book data (`CLAUDE.md`).

## 3. Layout

`AppFrame` (PT-11), `EuiPageTemplate`:

```
+--------------------------------------------------------------------------+
| Header row 1 (dark): logo "Beancount" | sitewide search | help           |
| Header row 2 (light): breadcrumbs "Beancount › Buchungen" | page link     |
+----------------+---------------------------------------------------------+
| Side menu      | Page (EuiPageTemplate.Header + .Section)                |
| (EuiSideNav)   |                                                         |
| heading        |                                                         |
| group title    |                                                         |
|   link         |                                                         |
|   link (bold)  |                                                         |
| group title    |                                                         |
|   link         |                                                         |
+----------------+---------------------------------------------------------+
```

`ListPage` (PT-10) inside the frame, from top to bottom:

1. Page header: title, optional description of one sentence, actions on the right. Empty buttons,
   then secondary buttons, then one primary button at the right end (CR-8, S-9, PG-1).
2. Optional metric row: up to 4 metrics, each in its own panel (BU-5, B-6, C-21). A data type
   shows the metric row only if it answers the primary goal of the page (B-1). The plan of the data
   type gives the reason (decision R2-Q7).
3. Toolbar: search field, filter buttons with the count of options, "Filter zurücksetzen" when a
   filter is active (FL-9), "Spalten auswählen" on the right.
4. Count line: only the count "1–25 von 45 Buchungen" on the left (TB-2), or the bulk-action
   button "2 ausgewählt" (TB-4).
5. Table: check boxes on the left (TB-1), row actions on the right (TB-1, PG-10), 25 rows (CR-9).
6. Pagination: "Zeilen pro Seite: 25" on the left, page numbers on the right (TB-9). The selected
   number of rows is saved in `localStorage` (TB-10).
7. Empty state in place of the table (ST-1, ST-2).

`ListTable` is items 3 to 7. A tab of a page uses it without the page header (R3-Q10).

`DetailFlyout` (PT-8), `EuiFlyout` with `type="push"`: title, subtitle (date), header actions,
tabs (BU-6), a row of up to 4 key facts, a reason sentence with value tokens, a field table,
collapsible related sections, one primary action in the footer.

`EventDetailPage` (PT-9): the title is a sentence with the value, a status badge, one primary
action, tabs, a grid of facts (actual, expected, period, status), a panel with
`ThresholdChart` at full width, then the history panel. The threshold band and the marker have a
text label (D-36, CR-4).

`GroupedTrendTable` (PT-7): count or amount (right-aligned), sparkline with 12 values or fewer
(C-19), change with sign and text, group name, status, expand button. An expanded row shows the
newest 5 entries of the group. It uses the count line and the pagination of `ListTable` (CR-9,
TB-2, TB-7).

`AppFrame`: the current link of the side menu is bold and has `aria-current="page"`. Color is not
the only signal (CR-4).

## 4. UI text

| Element | Text (German) | Rule |
| --- | --- | --- |
| Page title (demo) | "Buchungen", "Regeln" | L-3 |
| Primary button (demo) | "Buchung anlegen", "Regel anlegen" | V-10, S-10 |
| Count line | "1–25 von 1.234 Buchungen" (shared number function) | TB-2, F-13 |
| Bulk actions | "2 ausgewählt", "Alle 45 auswählen", "Alle 45 ausgewählt", "Auswahl aufheben" | TB-4 to TB-6 |
| Search field (placeholder) | "Buchungen durchsuchen" | A-2 |
| Filter | "Filter zurücksetzen" | FL-9 |
| Columns | "Spalten auswählen" | CR-2 |
| Pagination | "Zeilen pro Seite: 25" | TB-9 |
| Empty state, first use | "Noch keine Buchungen" / "Nach dem Import eines Kontoauszugs stehen die Buchungen hier." / "Kontoauszug importieren" | ST-1, ST-2 |
| Empty state, no results | "Keine Buchungen gefunden" / "Keine Buchung passt zur Suche oder zum Filter." / "Filter zurücksetzen" | ST-2, V-11 |
| Loading | "Buchungen werden geladen" | ST-4 |
| Delete a rule (the book can undo it) | Toast "Regel gelöscht" with the action "Rückgängig machen" | FL-1, ST-6 |
| Confirmation for an action that cannot be undone | Title "Diese Regel löschen?" / body: one sentence with the consequence / "Regel löschen", "Abbrechen" | FL-2, FL-3 |
| Side menu on small screens | "Menü öffnen" | CR-2 |
| Accessible names of icon buttons | "Hilfe öffnen", "Weitere Aktionen", "Zeile aufklappen", "Zeile zuklappen", "Details schließen" | A-2, CR-2 |
| Change in PT-7 | "+105 %", "−12 %", "±0 %", "Neu" (no-break space U+00A0 before "%") | F-4, F-2, F-7, L-3 |
| Columns of PT-7 (demo) | "Empfänger", "Betrag", "Verlauf", "Änderung" | L-3 |
| Primary action of PT-8 (demo) | "Buchung bearbeiten" | CR-2 |
| Primary action of PT-9 (demo) | "Plan anpassen" | CR-2 |
| Title of `ThresholdChart` (demo) | "Ausgaben für Lebensmittel in € pro Tag, November 2026" | D-7 |
| Labels in `ThresholdChart` (demo) | "Über Plan", "Plan überschritten am 18.11.2026" | D-36, CR-4 |

The review of step 7 checks each text with `tools/check_ui_standard.py`.

## 5. Rules that apply

| Rule | How the design applies it |
| --- | --- |
| CR-4, PG-11 | Status always as a badge or a dot with text. |
| CR-6, F-1, F-2, F-8, F-13 | One shared module `plugin/ui/src/format.ts`. No `de-AT` number format (F-14). |
| CR-8, S-9, PG-1, BU-4 | `ListPage` and `EventDetailPage` take one primary action and put it at the right end. |
| CR-9, TB-7, TB-8 | `ListTable` sets 25 rows and the options 10, 25, 50, 100. A configuration cannot change them. |
| TB-1 to TB-6 | Selection and bulk actions inside `ListTable`. |
| PG-4 to PG-7 | Column type `amount`, `number`, `date`, `text`, `status` sets the alignment, the width in `em` and tabular numerals. |
| PG-10, BU-7 | 2 visible row actions at maximum; more go into the "…" menu. |
| PG-2 | `AppFrame` shows one row of breadcrumbs. The last item is not a link. |
| PG-3, BU-6 | Tabs in `DetailFlyout` and `EventDetailPage`: 6 at maximum, the selected tab in `location.hash` for pages. |
| ST-1 to ST-4 | Empty state and skeleton inside `ListTable` and `GroupedTrendTable`. |
| FL-1 to FL-3, ST-6 | A change that the book can undo (each change is a git commit) gives a toast with "Rückgängig machen". Only an action that cannot be undone asks with `EuiConfirmModal`. |
| TB-10 | `ListTable` saves the number of rows in `localStorage`. TB-11 (a setting) is out of scope. |
| D-36 | The threshold band and the marker of `ThresholdChart` have a text label. |
| FL-9 | Active filters near the table, "Filter zurücksetzen". |
| C-18 to C-20, BU-3 | Sparkline in PT-7 without axes, labels and tooltips, 12 values or fewer. |
| D-2, D-5, D-7, D-31, D-33 | `ThresholdChart` uses the chart theme, a title with measure, unit and period, an accessible name and description. |
| HS-0 to HS-8 | Severity and status colors from the theme; text in status colors uses the text tokens. |
| AP-15, B-7 | No fixed colors, fonts or spacing; only theme tokens. |
| CR-15 (new) | Each component names the EUI pages that it is based on, in a comment at the top. |

### Rule CR-15 / IM-1: places in the design workflow

Ticket T1 adds the rule to each step of the workflow where an agent selects, plans, builds or
reviews an EUI component:

| # | File | Step | Change |
| --- | --- | --- | --- |
| 1 | `dev/design-standard.md` | Core rules, section 0 | Core rule CR-15. A bullet in "How to use this standard". |
| 2 | `dev/design-standard/implementation.md` | Section 16 | Full text IM-1. A column "EUI page" in the component table, with the path of each page. |
| 3 | `.claude/skills/feature-design/research.md` | Step 3, research | The EUI docs become a fixed item of the order, after the reference catalog, for K2 and K3. |
| 4 | `.claude/skills/feature-design/SKILL.md` | Gates of steps 3 and 4 | `research.md` and `plan.md` name the EUI pages that were read. |
| 5 | `.claude/skills/feature-design/templates/plan.md` | Step 4, plan | A section "EUI pages": component, page, props used, "Do" and "Don't" items. |
| 6 | `.claude/skills/feature-design/prototype.md` | Step 6, prototype | Read the EUI page before you use a component. Use the props of its examples. |
| 7 | `.claude/skills/feature-design/review.md` | Step 7, checklist | "Does the code use each EUI component as its page shows (CR-15)?" |
| 8 | `.claude/skills/develop/templates/ticket.md` | Step 4, tickets | Section "Rules": a line "EUI pages: <paths>". |
| 9 | `.claude/skills/develop/afk.md` | Step 6, build; step 9, review | Start: read the EUI pages of the ticket. Review instruction: check CR-15. |
| 10 | `CLAUDE.md` | Mistakes that agents often make | "Using an EUI component without reading its page on eui.elastic.co." |

`dev/workflow.html` shows the steps, not the rules. It does not change. The write-docs review of
T1 checks this.

## 6. Budget

| Budget | Value in this design | Maximum |
| --- | --- | --- |
| BU-3 | Sparkline in PT-7: 12 values | 12 |
| BU-4 | One primary action in each header | 1 |
| BU-5 | Optional metric row: up to 4 metrics | 4 |
| BU-6 | Tabs in `DetailFlyout` and `EventDetailPage` | 6 |
| BU-7 | Visible row actions in `ListTable` | 2 |
| BU-1 | Series in `ThresholdChart`: actual and plan | 5 |
| BU-5 | Key facts in `DetailFlyout`, facts in one row of `EventDetailPage` | 4 |
| BU-8 | Actions in the toast "Regel gelöscht" | 1 |

## 7. Conflicts and gaps

| Rule or gap | Conflict | Decision of the developer |
| --- | --- | --- |
| AP-1, B-1, B-6 | S4 starts the list with a row of 4 metrics in one divided panel. | The metric row under the page title is optional. A data type shows it only if it answers the primary goal (B-1). Each metric has its own panel (B-6). Decision R2-Q7. |
| gap | No rule for a change indicator in a cell, a reason sentence with value tokens, a threshold band, a status badge with a menu. | Describe them in the patterns only. New rules need a separate spec (R2-Q9). |
| gap | No rule for the side menu. | PT-11 describes it (R3-Q1). |
| gap | No rule makes the EUI docs mandatory. | New rule CR-15 / IM-1 (R3-Q6). |

## 8. Prototype

- Needed: no. The developer selected the layouts from the screenshots (R4-Q1). The catalog
  page of `plugin/ui/` is the object of the review in each PR.
- Branch: `claude/eui-design-patterns-hzmeoy` (the design branch of this run, no prototype code)
- Variants: none. The developer selected the layouts from the screenshots (S3 for the frame, S4
  for the list).

## 9. Decisions

| # | Question | Answer | Rules |
| --- | --- | --- | --- |
| R1-Q3 | Screenshots in the repository? | No. They make the repository large. Text descriptions only. | — |
| R1-Q4 | Meaning of PT-10 | The base for all lists: page header, buttons, toolbar and table. The data type sets the content. | PG-1, TB |
| R2-Q1 | UI class | K3 | `classify.md` |
| R2-Q2 | Home of the components | New package `plugin/ui/` on `main`; no imports of an app framework; a separate package later if a second project needs it. | — |
| R2-Q3 | Reuse of the private project | Use the structure of its list page, write the code again, fix the differences. | CR-8, CR-9, PG-4, PG-11 |
| R2-Q4 | Versions | `@elastic/eui` 124, `@elastic/charts` 74 | — |
| R2-Q5 | Configuration by data type | One generic component with one configuration object per data type. | — |
| R2-Q6 | First data types | "Buchungen" and "Regeln", with demo data. | FL-1 |
| R2-Q7 | Metric row | Counts in the filter buttons and the count line. The metric row under the page title is optional. | AP-1, TB-2, FL-9 |
| R2-Q7b | Existing lists | The lists of PT-2, PT-4, PT-5 and PT-6 become configurations of PT-10. | — |
| R2-Q8 | PT-7 to PT-9 | Also reusable components. | — |
| R2-Q9 | New elements without rules | Describe them in the patterns only. | — |
| R3-Q1 | App frame | PT-11 with `EuiPageTemplate`, `.Sidebar` + `EuiSideNav`, `EuiHeader`, breadcrumbs. | PG-2 |
| R3-Q2 | Footer | None. | — |
| R3-Q3 | Hamburger menu | None. The side menu has its own mobile button. | — |
| R3-Q4 | Header rows | Two rows, as in S3. | — |
| R3-Q5 | Content of the side menu | A configuration object. Demo entries on the catalog page. | — |
| R3-Q6 | EUI docs rule | CR-15 (short form) and IM-1 (full text). | CR-15, IM-1 |
| R3-Q7 | Where the rule applies | Also `feature-design/research.md`, `develop/afk.md`, `CLAUDE.md`. | — |
| R3-Q8 | Ticket for the rule | The first ticket, no blocker. | — |
| R3-Q9 | Rebuild of the prototype | A separate spec after the tickets of this spec are merged. | — |
| R3-Q10 | Split of PT-10 | `ListTable` (without page header) and `ListPage`. | — |
| R3-Q11 | Kitchen Sink | The catalog page of `plugin/ui/` replaces it in the rebuild. | — |
| R4-Q1 | Prototype (step 6) | No prototype. The screenshots set the layouts. | — |
| R4-Q2 | Tests | Vitest and `@testing-library/react` in `plugin/ui/`, run by `tools/check.sh`. | — |
| R4-Q3 | Slices | T1 docs and rule; T2 package and `AppFrame`; T3 `ListTable` and `ListPage`; T4 `DetailFlyout`; T5 `GroupedTrendTable`; T6 `EventDetailPage` and `ThresholdChart`. | — |
| R4-Q4 | Shared understanding | Confirmed. | — |
| R4-Q5 | Places of the EUI docs rule | The 10 places of section 5 ("Rule CR-15 / IM-1"). | CR-15, IM-1 |
