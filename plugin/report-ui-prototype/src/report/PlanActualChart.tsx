import { Axis, BarSeries, Chart, LineSeries, Position, ScaleType, Settings, Tooltip } from '@elastic/charts';
import { EuiSpacer, EuiTitle } from '@elastic/eui';
import { MONTHS, MONTHS_LONG, sum, type Row } from '../model';
import { axisNumber, money } from '../format';
import { baseTheme, COLORS, theme } from '../chartTheme';

/** Actual per month as bars, the running month with its projection, plan as a line. */
export function PlanActualChart({ rows, title, month }: { rows: Row[]; title: string; month: number }) {
  const data = MONTHS.flatMap((m, i) => {
    const plan = sum(rows.map((r) => r.plan[i]));
    const actual = i + 1 <= month ? sum(rows.map((r) => r.actual[i])) : 0;
    const projected = i + 1 === month ? Math.max(plan - actual, 0) : 0;
    return [
      { m, series: 'Ist', value: actual },
      { m, series: 'Hochrechnung', value: projected },
      { m, series: 'Plan', value: plan },
    ];
  });

  return (
    <>
      <EuiTitle size="s"><h2>{title}</h2></EuiTitle>
      <EuiSpacer size="m" />
      <div style={{ height: 340 }}>
        <Chart>
          <Settings baseTheme={baseTheme} theme={theme} showLegend legendPosition={Position.Bottom} locale="de-AT" />
          <Tooltip headerFormatter={({ value }) => MONTHS_LONG[MONTHS.indexOf(value)]} />
          <Axis id="x" position={Position.Bottom} />
          <Axis id="y" position={Position.Left} tickFormat={axisNumber} ticks={5} />
          <BarSeries
            id="Ist"
            name="Ist"
            data={data.filter((d) => d.series !== 'Plan')}
            xScaleType={ScaleType.Ordinal}
            xAccessor="m"
            yAccessors={['value']}
            splitSeriesAccessors={['series']}
            stackAccessors={['m']}
            color={({ splitAccessors }) => (splitAccessors.get('series') === 'Hochrechnung' ? COLORS.actualLight : COLORS.actual)}
            tickFormat={(v) => money(v)}
          />
          <LineSeries
            id="Plan"
            name="Plan"
            data={data.filter((d) => d.series === 'Plan')}
            xScaleType={ScaleType.Ordinal}
            xAccessor="m"
            yAccessors={['value']}
            color={COLORS.plan}
            lineSeriesStyle={{ line: { strokeWidth: 2, dash: [6, 4] }, point: { visible: 'always', radius: 3 } }}
            tickFormat={(v) => money(v)}
          />
        </Chart>
      </div>
    </>
  );
}
