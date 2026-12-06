# Report UI prototype (throwaway)

A prototype for the planning, forecast and plan-vs-actual format of the report feature,
built with [Elastic UI](https://eui.elastic.co) and [Elastic Charts](https://elastic.github.io/elastic-charts).
It is not part of the plugin and lives on a throwaway branch.

The first round compared three layouts (year overview, month focus, balance forecast; see the
first commit on this branch). The chosen layout is the year overview with the forecast as a
tab:

| Tab | Chart above (full width) | Table |
|---|---|---|
| Ausgaben | Actual per month as bars, the running month with its projection, plan as a dashed line | Category × 12 months: actual, plan or variance, with year projection |
| Einnahmen | The same for income | The same for income |
| Abweichungen | Keeps the chart of the last year tab | Large deviations with their notes, or "Notiz fehlt" |
| Prognose | Daily balance: actual, then the forecast (dashed), overdraft limit, today, year change; horizon 3/6/12 months | Upcoming payments with status and running balance, or the variable plan per month |

The chart follows the tab, so the page always has one chart and one tabbed card. Layout rules
from `docs/research/plan-forecast-variance.md`: chart first at full width, then the tables in
one tabbed card; month names without the year, the year change as a vertical line; no
key-figure tiles; expenses as positive amounts.

## Data

`src/data/demo.ts` generates a made-up household (fixed seed, generic payees). The shape is
`src/data/types.ts`.

To look at your own book, export it from the repository root:

```bash
uv run --project plugin python tools/export_report_ui.py ~/path/to/main.beancount --account Assets:Bank:Giro
```

This writes `src/data/local.json`. git ignores that file, and the prototype shows it instead
of the demo data (restart `npm run dev` after the first export). Never commit it. The script
reads plan, schedules and variance notes from `custom "plan"`, `custom "schedule"` and
`custom "variance-note"` entries; without them it takes the plan from the previous year's
monthly average and finds monthly payments in the last four months. See the docstring of
`tools/export_report_ui.py` for the details.

## Layout and kitchen sink

The app shell follows the findesk frontend (`src/app/test`, `src/components/header-area.tsx`):
a fixed header with logo, breadcrumbs, sitewide search, an app menu and an account menu
(`src/layout/Header.tsx`), and a `Page` with title, description and actions above a full-width
border, then the content (`src/layout/Page.tsx`).

`#kitchen-sink` shows every pattern from the findesk test pages once, with Beancount content:
page header, stat bar, search with filters and a table with selection, status badges,
callouts, empty state, a flyout with history, an assistant input, collapsible navigation, a
key pad menu and a popover. It is a catalogue to pick from; not every pattern belongs in the
report.

Pages live in the URL hash, as artifact pages pass only a plain `#name`: `#kitchen-sink` for
the catalogue, `#ausgaben`, `#einnahmen`, `#abweichungen` or `#prognose` for the report.

## Run

Needs Node 20 or later. The prototype is only on this branch, and `package.json` is in this
folder, not in the repository root:

```bash
git switch claude/wonderful-feynman-036dsc
cd plugin/report-ui-prototype
npm install
npm run dev        # http://localhost:5173/#prognose or #kitchen-sink
npm run build      # static files in dist/
```

Screenshots are in `screenshots/`.

## Licence

`@elastic/eui` and `@elastic/charts` are dual-licensed under the Elastic License 2.0 and the
SSPL; both texts are in `licenses/` and must ship with any bundle.
