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
`src/data/types.ts`. To look at real figures, write a `Book` as JSON to
`src/data/local.json`: it is ignored by git and replaces the demo data when present.
Never commit real figures.

## Run

Needs Node 20 or later.

```bash
npm install
npm run dev        # http://localhost:5173/?tab=prognose  (ausgaben, einnahmen, abweichungen, prognose)
npm run build      # static files in dist/
```

Screenshots of the Ausgaben and Prognose tabs are in `screenshots/`.

## Licence

`@elastic/eui` and `@elastic/charts` are dual-licensed under the Elastic License 2.0 and the
SSPL; both texts are in `licenses/` and must ship with any bundle.
