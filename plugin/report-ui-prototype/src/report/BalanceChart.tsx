import { useMemo } from 'react';
import { AnnotationDomainType, Axis, Chart, LineAnnotation, LineSeries, Position, ScaleType, Settings, Tooltip } from '@elastic/charts';
import { EuiButtonGroup, EuiCallOut, EuiFlexGroup, EuiFlexItem, EuiSpacer, EuiText, EuiTitle, useGeneratedHtmlId } from '@elastic/eui';
import type { Book } from '../data';
import { balance, MONTHS_LONG, parts, timeOf } from '../model';
import { axisNumber, money } from '../format';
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
  const titleId = useGeneratedHtmlId({ prefix: 'balance' });
  const [, lowMonth] = parts(lowDate);
  const below = low.y < book.overdraftLimit;
  const description = `Tiefster Stand der Prognose: ${money(low.y)} am ${parts(lowDate)[2]}. ${MONTHS_LONG[parts(lowDate)[1] - 1]}. Überziehungsrahmen: ${money(book.overdraftLimit)}.`;

  return (
    <>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiTitle size="s"><h2 id={titleId}>Kontostand {book.bank.split(':').pop()} in €: Verlauf und Prognose</h2></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonGroup legend="Horizont der Prognose" options={HORIZONS} idSelected={horizon} onChange={onHorizon} buttonSize="compressed" />
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="s" />
      {low.y < 0 && (
        <>
          {/* Problem as title, then cause and recommendation (standard E-12 to E-14, tone T-2). */}
          <EuiCallOut
            size="s"
            color={low.y < book.overdraftLimit * 0.5 ? 'danger' : 'warning'}
            iconType="warning"
            title={`Kontostand sinkt im ${MONTHS_LONG[lowMonth - 1]} auf ${money(low.y)}`}
          >
            <p>
              Der tiefste Stand ist am {parts(lowDate)[2]}. {MONTHS_LONG[lowMonth - 1]}. Der Überziehungsrahmen ist {money(book.overdraftLimit)}.{' '}
              {below
                ? 'Der Stand liegt unter dem Rahmen. Verschiebe eine große Zahlung oder plane eine Einzahlung vor diesem Datum.'
                : 'Prüfe, ob du eine große Zahlung verschieben kannst.'}
            </p>
          </EuiCallOut>
          <EuiSpacer size="s" />
        </>
      )}
      <div style={{ height: 340 }}>
        <Chart>
          <Settings
            baseTheme={baseTheme}
            theme={[{ chartMargins: { top: 22, right: 120, bottom: 0, left: 0 } }, theme]}
            showLegend
            legendPosition={Position.Bottom}
            locale="de-AT"
            ariaLabelledBy={titleId}
            ariaDescription={description}
            ariaUseDefaultSummary={false}
          />
          <Tooltip headerFormatter={({ value }) => new Date(value).toLocaleDateString('de-AT', { timeZone: 'UTC' })} />
          {/* Two-level time axis: months at their grid lines, the year as the second level (standard D-10a, D-12a). */}
          <Axis id="x" position={Position.Bottom} timeAxisLayerCount={2} />
          <Axis id="y" position={Position.Left} tickFormat={axisNumber} ticks={6} domain={{ min: Math.min(book.overdraftLimit * 1.15, low.y - 300), max: NaN }} />
          <LineAnnotation
            id="limit"
            domainType={AnnotationDomainType.YDomain}
            dataValues={[{ dataValue: book.overdraftLimit, details: 'Überziehungsrahmen' }]}
            style={{ line: { stroke: COLORS.warn, strokeWidth: 1.5, opacity: 1, dash: [6, 4] } }}
            marker={<EuiText size="xs" color="danger">Überziehungsrahmen</EuiText>}
            markerPosition={Position.Right}
          />
          <LineAnnotation id="zero" domainType={AnnotationDomainType.YDomain} dataValues={[{ dataValue: 0 }]} style={{ line: { stroke: COLORS.neutral, strokeWidth: 1, opacity: 1 } }} />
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
