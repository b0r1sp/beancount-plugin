import { useMemo, useState } from 'react';
import { Axis, BarSeries, Chart, LineSeries, Position, ScaleType, Settings, Tooltip } from '@elastic/charts';
import {
  EuiBadge,
  EuiBasicTable,
  EuiButtonGroup,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiSpacer,
  EuiTabbedContent,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import type { Book } from '../data';
import { MONTHS, MONTHS_LONG, rows as buildRows, sum, todayParts } from '../model';
import { axisNumber, money, plain, signed } from '../format';
import { baseTheme, COLORS, theme } from '../chartTheme';
import { YearGrid } from './YearGrid';

type View = 'expense' | 'income';

export function VariantA({ book }: { book: Book }) {
  const [view, setView] = useState<View>('expense');
  const all = useMemo(() => buildRows(book), [book]);
  const { month, share } = todayParts(book);
  const rows = all.filter((r) => r.category.kind === view);

  const chartData = MONTHS.flatMap((m, i) => {
    const plan = sum(rows.map((r) => r.plan[i]));
    const actual = i + 1 <= month ? sum(rows.map((r) => r.actual[i])) : null;
    const projected = i + 1 === month ? Math.max(plan - (actual ?? 0), 0) : 0;
    return [
      { m, series: 'Ist', value: actual ?? 0 },
      { m, series: 'Hochrechnung', value: projected },
      { m, series: 'Plan', value: plan },
    ];
  });

  const deviations = all
    .flatMap((r) =>
      r.plan.map((p, i) => ({ r, i, plan: p, actual: r.actual[i], diff: r.actual[i] - p })).filter(
        ({ i, plan, diff, r: row }) => i + 1 < month && (Math.abs(diff) >= Math.max(50, 0.15 * plan) || row.note[i + 1]),
      ),
    )
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

  const tabs = [
    { id: 'expense', name: 'Ausgaben', content: <><EuiSpacer size="m" /><YearGrid rows={all.filter((r) => r.category.kind === 'expense')} currentMonth={month} share={share} /></> },
    { id: 'income', name: 'Einnahmen', content: <><EuiSpacer size="m" /><YearGrid rows={all.filter((r) => r.category.kind === 'income')} currentMonth={month} share={share} /></> },
    {
      id: 'variance',
      name: `Abweichungen (${deviations.length})`,
      content: (
        <>
          <EuiSpacer size="m" />
          <EuiBasicTable
            compressed
            tableCaption="Abweichungen vom Plan"
            items={deviations.map((d) => ({ ...d, key: `${d.r.category.account}-${d.i}` }))}
            columns={[
              { name: 'Monat', render: (d: (typeof deviations)[number]) => MONTHS_LONG[d.i], width: '110px' },
              { name: 'Kategorie', render: (d: (typeof deviations)[number]) => d.r.category.label },
              { name: 'Plan', align: 'right', render: (d: (typeof deviations)[number]) => plain(d.plan), width: '90px' },
              { name: 'Ist', align: 'right', render: (d: (typeof deviations)[number]) => plain(d.actual), width: '90px' },
              {
                name: 'Abw.',
                align: 'right',
                width: '90px',
                render: (d: (typeof deviations)[number]) => {
                  const bad = (d.r.category.kind === 'income' ? -1 : 1) * d.diff > 0;
                  return <EuiText size="s" color={bad ? 'danger' : 'success'}>{signed(d.diff)}</EuiText>;
                },
              },
              {
                name: 'Notiz',
                render: (d: (typeof deviations)[number]) =>
                  d.r.note[d.i + 1] ?? <EuiBadge color="warning">Notiz fehlt</EuiBadge>,
              },
            ]}
          />
        </>
      ),
    },
  ];

  return (
    <>
      <EuiPanel hasBorder paddingSize="l">
        <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiTitle size="s"><h2>{view === 'expense' ? 'Ausgaben' : 'Einnahmen'} {book.year}: Plan und Ist je Monat</h2></EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonGroup
              legend="Ausgaben oder Einnahmen"
              options={[{ id: 'expense', label: 'Ausgaben' }, { id: 'income', label: 'Einnahmen' }]}
              idSelected={view}
              onChange={(id) => setView(id as View)}
              buttonSize="compressed"
            />
          </EuiFlexItem>
        </EuiFlexGroup>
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
              data={chartData.filter((d) => d.series !== 'Plan')}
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
              data={chartData.filter((d) => d.series === 'Plan')}
              xScaleType={ScaleType.Ordinal}
              xAccessor="m"
              yAccessors={['value']}
              color={COLORS.plan}
              lineSeriesStyle={{ line: { strokeWidth: 2, dash: [6, 4] }, point: { visible: 'always', radius: 3 } }}
              tickFormat={(v) => money(v)}
            />
          </Chart>
        </div>
      </EuiPanel>
      <EuiSpacer size="l" />
      <EuiPanel hasBorder paddingSize="l">
        <EuiTabbedContent tabs={tabs} initialSelectedTab={tabs[0]} size="s" />
      </EuiPanel>
    </>
  );
}
