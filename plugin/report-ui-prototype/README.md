# Report UI prototype (throwaway)

A prototype for the planning, forecast and plan-vs-actual format of the report feature,
built with [Elastic UI](https://eui.elastic.co) and [Elastic Charts](https://elastic.github.io/elastic-charts).
It answers one question: which of three layouts to build. It is not part of the plugin and
lives on a throwaway branch.

| Variant | Chart (full width) | Tabs |
|---|---|---|
| A · Jahresübersicht | Actual per month as bars, the current month with its projection, plan as a dashed line | Ausgaben, Einnahmen (category × 12 months: actual, plan or variance), Abweichungen with notes |
| B · Monatsfokus | Share of the monthly plan used per category, with the "ideal line" for today | Ausgaben and Einnahmen (Plan / Ist / Rest), Buchungen of the month |
| C · Kontostand-Prognose | Daily balance: actual, then the forecast (dashed), overdraft limit, year change | Kommende Zahlungen (status, running balance), Variable Ausgaben laut Plan |

Layout rules from `docs/research/plan-forecast-variance.md`: chart first at full width, then
the tables in one tabbed card; month names without the year, the year change as a vertical
line; no key-figure tiles; expenses as positive amounts.

## Data

`src/data/demo.ts` generates a made-up household (fixed seed, generic payees). The shape is
`src/data/types.ts`. To look at real figures, write a `Book` as JSON to
`src/data/local.json`: it is ignored by git and replaces the demo data when present.
Never commit real figures.

## Run

Needs Node 20 or later.

```bash
npm install
npm run dev        # http://localhost:5173/?v=A  (or B, C)
npm run build      # static files in dist/
```

Screenshots of all three variants are in `screenshots/`.

## Licence

`@elastic/eui` and `@elastic/charts` are dual-licensed under the Elastic License 2.0 and the
SSPL; both texts are in `licenses/` and must ship with any bundle.
