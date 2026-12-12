# Review: Rebuild the report UI prototype from the components of plugin/ui

## 1. Automatic check

Command: `python3 tools/check_ui_standard.py dev/design/runs/2026-12-11-report-rebuild/plan.md`
Result: 0 findings. The run has no prototype, so no UI file changed. The tickets run the checker on
each changed file.

## 2. Checklist

**Classification and context**

- [x] Is the UI class correct (`develop/classify.md`)? Yes: K3, new pages in `plugin/ui`.
- [x] Did you load each module that the load matrix names? Yes, after the review: design `pages`,
  `charts`, `flows`, `status`, `implementation`; language `text`, `numbers`, `help`, `glossary`,
  and `messages` for the error banner of `local.json` (finding 29).
- [x] Does the design use the pattern and the base from the plan? Yes: PT-1, PT-4, PT-8 to PT-11,
  and the new PT-12 and PT-13.

**Text (CR-1 to CR-3, CR-6)**

- [x] Is all UI text German (Austria), in sentence case? Yes (plan, section 4).
- [x] Does each button have a verb and a noun? Yes. "Begriffe" is a link that opens a definition
  popover (H-25), not an action.
- [x] Are amounts, dates and account names in the format of section 17? Yes, with 3 new format
  functions (finding 21).

**Structure**

- [x] Is the view within the budget (BU-1 to BU-11)? Yes (plan, section 6).
- [x] Is no anti-pattern AP-1 to AP-15 present? Yes. No metric row (AP-1); no page with only a
  sentence (AP-14).
- [x] Does each area that can be empty have an empty state (ST-1)? Yes, after finding 12.
- [x] Is there one primary action for each group (S-9, PG-1)? Yes: no primary action on the page,
  in the flyout and on the event page, because the budget changes only in the chat.
- [x] Does the code use each EUI component as its page shows (CR-15)? Not applicable: no code.
  The plan names the pages (section 10); the tickets read `EuiPopover` and `EuiCallOut` before the
  build.

**Charts and tables (if present)**

- [x] Does the chart title tell measure, unit, period and split (D-7)? Yes, after findings 2 to 4.
- [x] Does each chart have an accessible name and description (D-31, D-33)? Yes (plan, section 4).
- [x] Are amounts right-aligned, with digits of equal width (PG-4, PG-7)? Yes, through
  `ListTable` and `MonthGrid`.

**Errors and flows (if present)**

- [x] Does each error use the pattern of its type (E-1 to E-4)? Yes: E-2 with the error banner
  (E-16) for `local.json`.
- [x] Does a flow that writes to the book show a preview (FL-6)? Not applicable: the report does not
  write to the book.
- [x] Is there a confirmation or an undo action for each change that the end user cannot see back
  (FL-1)? Not applicable: the report changes nothing.

**Render and look**

- [x] Did you look at the screenshot of each variant? Not applicable: no prototype (Q10). The
  tickets run `tools/check.sh --look`.

## 3. Review with a fresh context

A sub-agent with a fresh context reviewed `brief.md`, `research.md` and `plan.md` (2026-12-12).
It found 34 findings. The table gives each finding in short form. "plan" means `plan.md` before the
repair.

| # | Place | Rule | Finding | Repair | Status |
| --- | --- | --- | --- | --- | --- |
| R1 | plan, research | HS-9 | HS-9 was not on the branch. | Merged `main` with PR #70; HS-9 exists. The count badge is now text only. | repaired |
| R2 | plan, layout | D-7 | One chart title for "Ausgaben" and "Einnahmen". | A title for each tab; "Unterschiede" shows the chart of the last year tab. | repaired |
| R3 | plan, section 4 | D-7 | Title names 2 of 3 series. | "ausgegeben, erwartet und Budget". | repaired |
| R4 | plan, section 4 | D-7, F-11, C-31 | Balance title without period. | "Jänner 2026–Juni 2027" in the title. | repaired |
| R5 | plan, section 11 | V-11 | T2 named the chart differently. | T2 uses the text of section 4. | repaired |
| R6 | plan | V-11 | "Hochrechnung" with two meanings. | "Erwartet bis Monatsende" (chart) and "Erwartet bis Jahresende" (grid) (Q11). | repaired |
| R7 | plan | V-11 | "Ist" and "Verlauf" for the actual values. | "Ausgegeben", "Gebucht" (Q11). | repaired |
| R8 | plan, goal | B-3, H-10b | The balance warning only on "Prognose". | Warning callout under the page header on each tab. | repaired |
| R9 | plan | CR-5, E-12 to E-14, T-2 | Warning without cause, action and color. | Warning callout with title, cause, recommendation and one link; rule E-20 in T0. | repaired |
| R10 | plan | ST-1, AP-14, D-7 | "Noch kein Budget" without action; title kept the budget. | Info callout with the chat sentence; title without "Budget". | repaired |
| R11 | plan | ST-1, L-18 | "Kontoauszug importieren" cannot work in `plugin/ui`. | Text with the chat instruction, no button; ST-2 row in T0. | repaired |
| R12 | plan, section 4 | ST-1, ST-2, ST-4, TB-2, D-33, A-2, CR-2 | Many UI texts missing. | Section 4 now has each text. | repaired |
| R13 | plan | glossary, V-11 | `EventDetailPage` texts with "Plan"; action "Plan anpassen" without function. | "Budget"; no primary action. | repaired |
| R14 | plan | PG-1, L-11 | Description is not a sentence. | "Buchungen bis 7. Dezember 2026." | repaired |
| R15 | plan | glossary, HS-7 | Badge "Demo-Daten" with no color. | "Testbuch", default badge color. | repaired |
| R16 | plan | glossary | Menu group "Buch". | "Daten". | repaired |
| R17 | plan | IM-1, CR-14, F-7 | Button groups without `legend`. | Legends in section 4; "3 Monate" with a no-break space. | repaired |
| R18 | plan | V-6, V-15, H-6 | Controlling words for a household. | Plain words (Q11). | repaired |
| R19 | plan | H-25 to H-27 | Definitions spread over a tooltip and a popover. | One link "Begriffe" and one popover. | repaired |
| R20 | plan | F-5, V-11 | Same values with two precisions. | Whole euros for each sum of a category and a month. | repaired |
| R21 | plan | F-13 | Format functions not named. | `formatSignedAmount()`, `formatShortMonth()`, `formatAxisAmount()` in T1. | repaired |
| R22 | plan | F-8 | Format of the date column not set. | "07.12.2026". | repaired |
| R23 | plan | A-2 | Icons without text. | "Über Budget", "Mit Notiz". | repaired |
| R24 | plan | C-6 | Wrong rule for months. | C-3; D-24 and D-35 for the projected part. | repaired |
| R25 | plan | CR-9 | `MonthGrid` without pagination not recorded. | Q12: count line, exception in section 7; PG-13 in T0. | repaired |
| R26 | plan | PG-9 | "Soonest first" not recorded. | Row in section 7; PG-9 addition in T0. | repaired |
| R27 | plan | PG-9, C-7 | Order of the categories not set. | By the amount of the year, the largest first. | repaired |
| R28 | plan | BU-9, BU-11 | Budget of the language standard missing. | Rows BU-9 and BU-11 in section 6. | repaired |
| R29 | plan, section 5 | many | Rules that apply were missing; module `messages` not loaded. | Section 5 rewritten; `messages` loaded. | repaired |
| R30 | research | D-6a | Link in the panel header not recorded. | Row in "Differences from the standard"; D-6a addition in T0. | repaired |
| R31 | research | D-29 | Position of the legend not recorded. | Row with the decision: legend under the chart. | repaired |
| R32 | research | D-23 | Value and average in two colors. | Average dark, value light, same hue. | repaired |
| R33 | research | D-3 | Time range bar not decided. | No time range bar. | repaired |
| R34 | research | D-9a | Wrong rule for the axis caption. | D-7, D-14. | repaired |

## Gaps in the standard

Ticket T0 adds these rules (Q13). The identifiers are proposals; T0 sets the final ones.

| # | Gap | Proposal |
| --- | --- | --- |
| G1 | HS-9 was missing on the branch. | Closed: PR #70 added HS-9 to `status.md`. |
| G2 | No rule for a warning that is not an error. | **E-20** Warning callout: color warning, warning icon. The title is the fact with its value and date. The body gives the cause and the recommendation. At most one link with verb and noun. |
| G3 | No empty-state type for an action that exists only in the chat. | New row in ST-2: "Action only in the chat": the description gives the chat sentence to use; no button. |
| G4 | No glossary terms for budget reports. | Rows for spent or received, projection to the end of the month and of the year, forecast, difference to the budget, booked balance, note, and a term for both directions of a payee; for each target group. |
| G5 | No rule for a grid of categories × periods. | **PG-13** A grid of categories × periods shows all rows on one page without pagination, with a count line, group rows with sums, a footer "Summe" and a sticky first column. |
| G6 | PG-9 has no order for planned items. | Add to PG-9: "Sort planned items by date, the soonest first." |
| G7 | D-6a does not allow a link in the panel header. | Add to D-6a: "or one link with verb and noun and an arrow icon (A-4)." |
| G8 | FL-8 has no ranges for a forecast and no rule for a second period. | Add to FL-8: the ranges "Nächste 3 Monate", "Nächste 6 Monate", "Nächste 12 Monate"; a period that is only for one panel goes into that panel and into the chart title (D-7). |
| G9 | PG-3 keeps only tabs in the hash. | Extend PG-3 to the selected view of a button group that replaces the content of a tab, and to the period of a panel. |
| G10 | F-5 selects the precision by the type of component. | Add to F-5: "Show one value with one precision on all components of a page." |
| G11 | No rule for a projected part of a time series. | **D-37** Show projected values in the hue of their actual series, with a texture (bars) or a dashed line (lines), and give them their own name in the legend. |
| G12 | No rule for a count in a tab label. | Add to PG-3: "Show a count as text in brackets: 'Unterschiede (12)'. Use one form for the whole product." |
| G13 | No action for a status that needs attention. | Add to HS-3: "A warning status on an object gives an action that repairs it, or a text that tells where to repair it." Example: "Notiz fehlt" with the tooltip "Schreib die Notiz im Chat." |

## Render and look

- Screenshots: none. The run has no prototype (Q10).
- The tickets run `tools/check.sh --look` on each new page.
