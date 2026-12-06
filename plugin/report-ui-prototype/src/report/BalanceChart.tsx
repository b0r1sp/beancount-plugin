import { useMemo } from 'react';
import { AnnotationDomainType, Axis, Chart, LineAnnotation, LineSeries, Position, ScaleType, Settings, Tooltip } from '@elastic/charts';
import { EuiButtonGroup, EuiCallOut, EuiFlexGroup, EuiFlexItem, EuiSpacer, EuiText, EuiTitle } from '@elastic/eui';
import type { Book } from '../data';
import { balance, isoDate, MONTHS, MONTHS_LONG, parts, timeOf } from '../model';
import { axisNumber, dayMonth, money } from '../format';
import { baseTheme, COLORS, theme } from '../chartTheme';

export const HORIZONS = [
  { id: '3', label: '3 Monate' },
  { id: '6', label: '6 Monate' },
  { id: '12', label: '12 Monate' },
];

/** Daily balance: actual, then the forecast, with overdraft limit, today and year change. */
export function BalanceChart({ book, until, horizon, onHorizon }: { book: Book; until: string; horizon: string; onHorizon: (h: string) => void }) {
  const points = useMemo(() => balance(book, until), [book, until]);
  const forecast = points.filter((p) => p.series === 'Prognose');
  const low = forecast.reduce((a, b) => (b.y < a.y ? b : a), forecast[0]);
  const lowDate = new Date(low.x).toISOString().slice(0, 10);
  const yearStarts = [...new Set(points.map((p) => new Date(p.x).getUTCFullYear()))].slice(1).map((y) => timeOf(isoDate(y, 1, 1)));

  return (
    <>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiTitle size="s"><h2>Kontostand {book.bank.split(':').pop()}: Verlauf und Prognose</h2></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonGroup legend="Horizont der Prognose" options={HORIZONS} idSelected={horizon} onChange={onHorizon} buttonSize="compressed" />
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="s" />
      {low.y < 0 && (
        <>
          <EuiCallOut
            size="s"
            color={low.y < book.overdraftLimit * 0.5 ? 'danger' : 'warning'}
            iconType="warning"
            title={`Tiefster Stand: ${money(low.y)} am ${dayMonth(lowDate)} (${MONTHS_LONG[parts(lowDate)[1] - 1]}) – Rahmen ${money(book.overdraftLimit)}`}
          />
          <EuiSpacer size="s" />
        </>
      )}
      <div style={{ height: 340 }}>
        <Chart>
          <Settings baseTheme={baseTheme} theme={[{ chartMargins: { top: 22, right: 56, bottom: 0, left: 0 } }, theme]} showLegend legendPosition={Position.Bottom} locale="de-AT" />
          <Tooltip headerFormatter={({ value }) => new Date(value).toLocaleDateString('de-AT', { timeZone: 'UTC' })} />
          <Axis id="x" position={Position.Bottom} timeAxisLayerCount={0} tickFormat={(v) => MONTHS[new Date(v).getUTCMonth()]} ticks={Math.min(24, Number(horizon) + 12)} />
          <Axis id="y" position={Position.Left} tickFormat={axisNumber} ticks={6} domain={{ min: Math.min(book.overdraftLimit * 1.15, low.y - 300), max: NaN }} />
          <LineAnnotation
            id="limit"
            domainType={AnnotationDomainType.YDomain}
            dataValues={[{ dataValue: book.overdraftLimit, details: 'Überziehungsrahmen' }]}
            style={{ line: { stroke: COLORS.warn, strokeWidth: 1.5, opacity: 1, dash: [6, 4] } }}
            marker={<EuiText size="xs" color="danger">Rahmen</EuiText>}
            markerPosition={Position.Right}
          />
          <LineAnnotation id="zero" domainType={AnnotationDomainType.YDomain} dataValues={[{ dataValue: 0 }]} style={{ line: { stroke: COLORS.neutral, strokeWidth: 1, opacity: 1 } }} />
          <LineAnnotation
            id="years"
            domainType={AnnotationDomainType.XDomain}
            dataValues={yearStarts.map((x) => ({ dataValue: x, details: String(new Date(x).getUTCFullYear()) }))}
            style={{ line: { stroke: COLORS.plan, strokeWidth: 1, opacity: 1 } }}
            marker={(d) => <EuiText size="xs" color="subdued">{d.details}</EuiText>}
            markerPosition={Position.Top}
          />
          <LineAnnotation
            id="today"
            domainType={AnnotationDomainType.XDomain}
            dataValues={[{ dataValue: timeOf(book.today), details: 'heute' }]}
            style={{ line: { stroke: COLORS.neutral, strokeWidth: 1, opacity: 1, dash: [2, 3] } }}
            marker={<EuiText size="xs" color="subdued">heute</EuiText>}
            markerPosition={Position.Top}
          />
          <LineSeries id="Ist" name="Ist" data={points.filter((p) => p.series === 'Ist')} xScaleType={ScaleType.Time} xAccessor="x" yAccessors={['y']} color={COLORS.actual} tickFormat={(v) => money(v)} />
          <LineSeries
            id="Prognose"
            name="Prognose"
            data={forecast}
            xScaleType={ScaleType.Time}
            xAccessor="x"
            yAccessors={['y']}
            color={COLORS.actual}
            lineSeriesStyle={{ line: { strokeWidth: 2, dash: [5, 4] } }}
            tickFormat={(v) => money(v)}
          />
        </Chart>
      </div>
      <EuiText size="xs" color="subdued">
        Prognose aus Daueraufträgen und wiederkehrenden Zahlungen plus dem Plan der variablen Ausgaben. Nichts davon ist gebucht.
      </EuiText>
    </>
  );
}
