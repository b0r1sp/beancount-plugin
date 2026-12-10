# Review: Reusable EUI components from the pattern screenshots

## 1. Automatic check

Command: `python3 tools/check_ui_standard.py <files>`
Result: not applicable. The run changed no UI file: no prototype (`plan.md`, section 8). The
tickets T2 to T6 run the checker on each component.

## 2. Checklist

**Classification and context**

- [x] Is the UI class correct? Yes: K3, a catalog page is a new page (`brief.md`).
- [x] Did you load each module that the load matrix names? Yes: design `pages`, `flows`,
  `status`, `charts`, `implementation`; language `text`, `numbers`. `messages` and `help` are not
  applicable: no input form, no error message, no syntax.
- [x] Does the design use the pattern and the base from the plan? Yes: PT-7 to PT-11 and the bases
  of `research.md`.

**Text (CR-1 to CR-3, CR-6)**

- [x] Is all UI text German (Austria), in sentence case? Yes (`plan.md`, section 4).
- [x] Does each button have a verb and a noun? Yes: "Buchung anlegen", "Regel löschen",
  "Filter zurücksetzen", "Kontoauszug importieren".
- [x] Are amounts, dates and account names in the format of section 17? Yes: one module
  `format.ts` (F-13); the tickets test F-1, F-2, F-8, F-9.

**Structure**

- [x] Is the view within the budget? Yes (`plan.md`, section 6).
- [x] Is no anti-pattern present? One accepted conflict: AP-1, the optional metric row
  (decision of the developer, `plan.md`, section 7).
- [x] Does each area that can be empty have an empty state? Yes: `ListTable`,
  `GroupedTrendTable`, the history panel of PT-9.
- [x] Is there one primary action for each group? Yes: `ListPage`, `DetailFlyout`,
  `EventDetailPage` take one primary action.

**Charts and tables**

- [x] Does the chart title tell measure, unit, period and split? Required for `ThresholdChart`
  (ticket T6).
- [x] Does each chart have an accessible name and description? Required (tickets T5, T6).
- [x] Are amounts right-aligned, with digits of equal width? Yes: column type `amount`.

**Errors and flows**

- [ ] Each error uses the pattern of its type: not applicable, no error messages.
- [ ] A flow that writes to the book shows a preview: not applicable, no flow writes.
- [x] Confirmation or undo: "Regel löschen" asks first (FL-1 to FL-3).

**Render and look**

- [ ] Screenshot of each variant: not applicable, no prototype. Each ticket runs
  `tools/check.sh --look` on its catalog page.

## 3. Review with a fresh context

| # | File | Rule | Finding | Repair | Status |
| --- | --- | --- | --- | --- | --- |
| R1 | plan.md, section 3, item 4 | TB-2 | "Spalten" on the count line. | Moved to the toolbar. | repaired |
| R2 | plan.md, section 4 | CR-2, V-10 | "Spalten" has no verb. | "Spalten auswählen". | repaired |
| R3 | plan.md, section 4 | F-13 | Count formatted as an amount (F-1). | Shared number function, "1–25 von 1.234 Buchungen". | repaired |
| R4 | plan.md, section 4 | TB-6 | Text for all rows of all pages selected is missing. | "Alle 45 ausgewählt". | repaired |
| R5 | plan.md, section 4 | L-3, F-4, F-7 | "neu" in lower case, no zero case, no no-break space. | "Neu", "±0 %", U+00A0 before "%". | repaired |
| R6 | plan.md, section 4 | FL-3 | Confirmation without body text. | Body: one sentence with the consequence. | repaired |
| R7 | plan.md, sections 4 and 5 | FL-1, ST-6 | Choice between dialog and toast is open. | Undo toast "Regel gelöscht" for book changes; dialog only for actions that cannot be undone. | repaired |
| R8 | plan.md, section 4 | ST-1, V-11 | Reason names only the filter; "Zeilen" for "Buchungen". | "Keine Buchung passt zur Suche oder zum Filter." | repaired |
| R9 | plan.md, section 4 | CR-2 | "Menü" has no verb. | "Menü öffnen". | repaired |
| R10 | plan.md, section 3 | CR-4, A-10 | Current menu link marked by color only. | Bold text and `aria-current="page"`. | repaired |
| R11 | plan.md, section 3, item 2 | B-6, AP-1 | 4 metrics in one divided panel; no condition. | One panel per metric; shown only if it answers the primary goal (B-1). | repaired |
| R12 | plan.md, section 3 | CR-9, TB-2, TB-7 | `GroupedTrendTable` has no count and no pagination. | Uses the count line and pagination of `ListTable`. | repaired |
| R13 | plan.md, section 5 | TB-10, TB-11 | Rows per page not saved; TB-11 not mentioned. | TB-10 with `localStorage`; TB-11 out of scope. | repaired |
| R14 | plan.md, section 3 | CR-4, D-36 | Threshold band and marker without a text label. | Labels "Über Plan" and "Plan überschritten am …". | repaired |
| R15 | plan.md, section 4 | A-2, D-7, CR-2 | Texts missing for PT-7 to PT-9 and accessible names. | Added to section 4. | repaired |
| R16 | plan.md, section 6 | BU-1, BU-5, BU-8 | Budget rows missing. | Added. | repaired |
| R17 | plan.md, section 1 | Developer text 5 | "End user" used for the developer. | "Users of the components" for the developer. | repaired |
| R18 | plan.md, adr.md, review.md | Developer text 5 | "count row", "count tiles" and "count line" mixed. | "metric row" and "count line". | repaired |
| R19 | plan.md, brief.md, research.md | Developer text 7 | Four forms of decision references. | "R<round>-Q<n>" everywhere. | repaired |
| R20 | plan.md, section 2 | Developer text 7 | PT-4 missing in R2-Q7b. | Added. | repaired |
| R21 | research.md | Developer text 1, 2 | Long sentences in the screenshot descriptions and the differences of the private project. | Split into bulleted lists. | repaired |
| R22 | references.md, REF-E8 | Developer text 2 | Two ideas joined with a semicolon. | Two sentences. | repaired |

## Gaps in the standard

- No rule for a side menu (PT-11 describes it).
- No rule for a change indicator in a cell, a reason sentence with value tokens, a threshold band
  and a status badge with a menu (spec decision Q10).
- TB-4 ("2 ausgewählt" as a button label) does not agree with CR-2 (verb and noun). Proposal: an
  exception in CR-2 for the selection button. This run follows TB-4.
- TB-2 and TB-4 to TB-6 give only English examples. Proposal: add the German forms of
  `plan.md`, section 4.
- No rule sets the form of address in German ("Sie" or "du"). This run writes the texts without
  an address. Proposal: a rule in `text.md`.
- AP-1 and B-6 are for dashboards. No rule covers a metric row on a list page (S4). This run
  records decision R2-Q7.
- Section 16 of the design standard has no rule identifiers. IM-1 starts a new prefix. Ticket T1
  adds the prefix to the rule of unique identifiers in section 0.
- The row "Page" of section 16 says "`EuiBreadcrumbs` in the header". It does not say which
  header. `AppFrame` puts them in the second `EuiHeader` row. Ticket T2 makes the row exact.

## Render and look

- automatisch geprüft, nicht visuell geprüft (no prototype)
