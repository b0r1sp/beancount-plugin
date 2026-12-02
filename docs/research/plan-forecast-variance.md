# Research: planning, forecast and variance analysis on Beancount

Status: research for the specification. Date: December 2026.

This document collects what exists for three functions the plugin will add to its report
feature, how budgeting apps solve them, and how household terms map to Beancount. The
decisions that follow from it are listed at the end.

## The three functions

1. **Planning (budgeting with scenarios).** Plan values per category and month. Several
   scenarios can be compared. After a decision, one scenario becomes the live **baseline**. A
   baseline can be adjusted later (re-baseline); the old version stays traceable.
2. **Forecast.** An outlook: which payments come this month, next month, this quarter and this
   year (known recurring and annual payments, expected income, plan values), and the expected
   account balance.
3. **Variance analysis (plan vs. actual).** Plan against actual per category and period, the
   deviations, and notes that explain them.

Everything stays plain Beancount: the data is in the ledger or next to it, and `bean-check` and
Fava can read it.

## What exists in the Beancount ecosystem

| Function | Existing tool | What it does | Licence, state | Reuse |
|---|---|---|---|---|
| Plan values | Fava built-in budgets | `YYYY-MM-DD custom "budget" Account "monthly" 400 EUR`; periods daily/weekly/monthly/quarterly/yearly; the latest entry applies; amounts are spread per day; children are summed | MIT, stable | format as an export of the live baseline |
| Envelope budget | fava-envelope, fork fava-envelope-airmail | YNAB-style envelopes as `custom "envelope"` entries | MIT; original barely maintained, fork active (Feb 2026) | idea only |
| Plan values as bookings | refried | books plan values as real transactions | GPL, dead | counter-example: do not do this |
| Scenarios, baseline | — | nothing exists | — | build new |
| Recurring payments | beanahead | expected transactions in a separate ledger, matched to imports (payee, date ±5 days, amount ±2 %) | MIT, active | best model for schedules and matching |
| Recurring payments | beanschedule | YAML schedules with `rrule`, loan amortisation | MIT, unfinished (1 star) | `rrule` and amortisation idea |
| Recurring payments | beancount-periodic, beancount-repete, beanlabs `forecast.py` | metadata or narration syntax for recurrence | Unlicense / AGPL / GPL | idea only |
| Balance forecast | — | nothing ready-made | — | build new |
| Plan vs. actual | Fava | "remaining budget" only | MIT | build new |
| Variance notes | — | nothing exists | — | build new |
| Matching rules | beanhub-import | idempotent YAML rules for matching transactions | MIT | pattern for matching schedules to actuals |
| Dashboards | fava-dashboards | React + ECharts panels inside Fava | MIT | proof that React runs in a Fava extension; no budget or forecast panel |

Other links checked: gabrielkoerich `beancount-analytics` (reports only), ouachitalabs
`beancount` skill (syntax and queries), quints (Swiss VAT and invoicing, GPL), romamo
`beancount-cli` (agent CLI), vanto `beanquery-mcp` (query only, covered by this plugin),
beanhub-extract (CSV parsing). None of them covers planning, forecast or variance.

**Result:** scenarios, baselines, a balance forecast and variance notes do not exist anywhere in
the ecosystem. Fava budgets and beanahead are the useful references.

## How budgeting apps solve it

| Function | YNAB | Actual Budget |
|---|---|---|
| Planning | "Give every euro a job": Ready to Assign goes to 0; per category and month Assigned / Activity / Available; targets with an "underfunded" amount and one-click assign | envelope budget, or **tracking budget** (plan vs. actual without rollover, "projected savings" vs. "saved"); goal templates in category notes (`#template 50`, `… by 2025-12`, `schedule Internet`, `average 6 months`, `remainder`, priorities) |
| Scenarios, baseline | none | none |
| Upcoming payments | scheduled transactions | schedules: amount exact, ±7.5 % or a range; recurrence with weekend shift; a real transaction matches on payee, date ±2 days and amount; scheduled payments appear in the running balance with a selectable horizon |
| Variance | Activity vs. Assigned | tracking budget; no dedicated plan-vs-actual report |

Patterns worth copying: a month grid with inline editing and fill actions (copy last month,
average, same value for all months), a header with one coloured key figure, a list of upcoming
payments with a status (due, overdue, paid, skipped), a forecast line in the balance chart, and a
progress bar with an ideal line. Actual's tracking budget is the closest model to our plan vs.
actual.

Sources: Actual from its documentation repository (actualbudget/docs). ynab.com, actualbudget.org,
beancount.io and accounting.penrose.com could not be reached from the research environment;
YNAB details come from secondary sources and are marked as unverified in the notes.

## Mapping household terms to Beancount

| Term | Model in Beancount | Example |
|---|---|---|
| Children's savings | the account plus an equal trust liability, so it does not count to the parent's net worth; child costs under `Expenses:Kinder:<Name>` | `Assets:Kinder:Lena:Sparbuch` / `Liabilities:Treuhand:Kinder:Lena` |
| Net worth | Assets − Liabilities; securities as commodities with cost and `price` entries; an employee share discount as income; bound assets under `Assets:Gebunden` with `liquiditaet: "gebunden"` (in net worth, not in the forecast) | `2026-01-31 price ACN 280.00 USD` |
| Loans | instalment split into principal (`Liabilities:Kredit:…`) and interest (`Expenses:…:Kreditzinsen`); the amortisation plan is computed, not booked; annual statements as `balance`; an overdraft limit as `rahmen:` metadata on the account (a warning level for the forecast) | `open Assets:Giro EUR` with `rahmen: "-3000"` |
| Pension | entitlements as a memo unit without a EUR price (they are a monthly pension, not capital); anything with a surrender value under `Assets:Gebunden:Vorsorge` | `PKGUT` units |
| Sinking funds | sub-accounts of the bank account; tags only for analysis | `Assets:Giro:Urlaub` |
| Annual payments | actual and plan in the month they are due, plus a "one twelfth per month" view as the sinking-fund target | — |
| 13th/14th salary | own income accounts as yearly schedules | `Income:Gehalt:Sonderzahlung:Urlaubszuschuss` |
| Scenario, baseline | see decisions below | — |

Checked with `bean-check` (Beancount 3): a `balance` on a parent account includes its
sub-accounts, so sinking funds as sub-accounts keep the bank balance assertions valid. Beancount
does **not** check accounts in `custom` entries against `open`; the plugin's write tools must do
that.

## Decisions

- **Planning:** one plan value per account and calendar month
  (`custom "plan" Account "2026-03" 400 EUR`), also on group accounts. Annual payments in the month
  they are due. Fill actions as in YNAB and Actual. Fava's per-day spreading is not used.
- **Scenarios and baseline:** one file per scenario (`plan/2026/<scenario>.beancount`), not
  included in the main ledger. A decision freezes a copy (`baseline-vN`) and writes
  `custom "plan-baseline"` into the ledger, with `gilt_ab`, `grund` and an optional git tag. A
  re-baseline creates `vN+1`; older versions stay. A generated `budget-live.beancount` lets Fava
  show the live baseline.
- **Forecast:** recurring payments as `custom "schedule"` with recurrence metadata, computed at
  run time and never booked; matched to real transactions by payee or IBAN, ±2 days, ±7.5 %.
  Variable categories use the remaining baseline plan, else the median of the last 6 months.
  Output: upcoming payments (month, quarter, year) and a balance curve with a warning at the
  overdraft limit.
- **Plan vs. actual:** the calendar month is the unit; quarter, year and year-to-date are sums.
  Compared against the baseline version valid for each period. The current month adds an ideal
  line and a projection. Notes as `custom "variance-note"`.
- **Writing:** narrow tools (`set_plan`, `create_scenario`, `set_baseline`, `add_schedule`,
  `note_variance`) write only their own `custom` entries and check the accounts. The general
  block on `custom` stays.
- **Model:** a tracking budget (plan vs. actual, no rollover). An envelope view may follow later.
- **Interface:** an additional format of the report feature, built with `@elastic/eui` and
  `@elastic/charts`. Their licence (Elastic License 2.0 / SSPL) must be shipped with the bundle.
  Layout rules: chart first at full width, then the tables in one tabbed card; month names
  without the year, the year change as a vertical line; no small key-figure tiles.
- **Interface details (from the prototype):**
  - Planning uses a year grid (category × 12 months) for editing; plan vs. actual adds a
    single-month view with Plan / Actual / Remaining as in YNAB.
  - Expenses are shown as positive amounts, with income and expenses in separate blocks.
  - In the forecast list, the plan values of variable categories are one line per month
    ("variable expenses according to plan"); the list shows mainly the concrete payments.
- **Terms:** the mapping above becomes recommended conventions in the accounting skill and the
  starter chart of accounts; it is not enforced.
