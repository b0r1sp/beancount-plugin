import { Fragment, useMemo, useState } from 'react';
import { AnnotationDomainType, Axis, Chart, LineAnnotation, LineSeries, Position, ScaleType, Settings, Tooltip } from '@elastic/charts';
import {
  EuiBadge,
  EuiBasicTable,
  EuiButtonGroup,
  EuiCallOut,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiSpacer,
  EuiTabbedContent,
  EuiTable,
  EuiTableBody,
  EuiTableHeader,
  EuiTableHeaderCell,
  EuiTableRow,
  EuiTableRowCell,
  EuiText,
  EuiTitle,
  useEuiTheme,
} from '@elastic/eui';
import type { Book } from '../data';
import { balance, daysIn, isoDate, MONTHS, MONTHS_LONG, parts, timeOf, todayParts, upcoming, variablePlan, type Status } from '../model';
import { axisNumber, dayMonth, money, money2, plain } from '../format';
import { baseTheme, COLORS, theme } from '../chartTheme';

const HORIZONS = [
  { id: '3', label: '3 Monate' },
  { id: '6', label: '6 Monate' },
  { id: '12', label: '12 Monate' },
];

const LIST = [
  { id: 'month', label: 'Dieser Monat' },
  { id: 'quarter', label: 'Nächste 3 Monate' },
  { id: 'year', label: 'Nächste 12 Monate' },
];

const STATUS: Record<Status, { color: string; label: string }> = {
  bezahlt: { color: 'hollow', label: 'bezahlt' },
  überfällig: { color: 'danger', label: 'überfällig' },
  fällig: { color: 'warning', label: 'fällig' },
  geplant: { color: 'default', label: 'geplant' },
};

function endOfMonthAfter(book: Book, months: number) {
  const { month } = todayParts(book);
  const total = month - 1 + months;
  const y = book.year + Math.floor(total / 12);
  const m = (total % 12) + 1;
  return isoDate(y, m, daysIn(y, m));
}

export function VariantC({ book }: { book: Book }) {
  const [horizon, setHorizon] = useState('12');
  const [list, setList] = useState('quarter');
  const { euiTheme } = useEuiTheme();
  const until = endOfMonthAfter(book, Number(horizon));
  const points = useMemo(() => balance(book, until), [book, until]);

  const forecast = points.filter((p) => p.series === 'Prognose');
  const low = forecast.reduce((a, b) => (b.y < a.y ? b : a), forecast[0]);
  const todayBalance = forecast[0].y;
  const yearStarts = [...new Set(points.map((p) => new Date(p.x).getUTCFullYear()))].slice(1).map((y) => timeOf(isoDate(y, 1, 1)));

  const listUntil = list === 'month' ? endOfMonthAfter(book, 0) : endOfMonthAfter(book, list === 'quarter' ? 2 : 11);
  const items = upcoming(book, listUntil);
  // Running balance after each open payment.
  let run = todayBalance;
  const withBalance = items.map((u) => {
    if (u.status === 'bezahlt') return { ...u, after: null as number | null };
    run += u.amount;
    return { ...u, after: run };
  });
  const months = [...new Set(withBalance.map((u) => u.date.slice(0, 7)))];

  const variable = variablePlan(book, until);
  const fmtMonth = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    return m === 1 && y !== book.year ? `${MONTHS_LONG[m - 1]} ${y}` : MONTHS_LONG[m - 1];
  };

  const tabs = [
    {
      id: 'upcoming',
      name: 'Kommende Zahlungen',
      content: (
        <>
          <EuiSpacer size="m" />
          <EuiButtonGroup legend="Zeitraum" options={LIST} idSelected={list} onChange={setList} buttonSize="compressed" />
          <EuiSpacer size="m" />
          <EuiTable compressed>
            <EuiTableHeader>
              <EuiTableHeaderCell width="80px">Datum</EuiTableHeaderCell>
              <EuiTableHeaderCell>Empfänger</EuiTableHeaderCell>
              <EuiTableHeaderCell>Kategorie</EuiTableHeaderCell>
              <EuiTableHeaderCell align="right" width="120px">Betrag</EuiTableHeaderCell>
              <EuiTableHeaderCell width="110px">Status</EuiTableHeaderCell>
              <EuiTableHeaderCell align="right" width="130px">Kontostand danach</EuiTableHeaderCell>
            </EuiTableHeader>
            <EuiTableBody>
              {months.map((ym) => (
                <Fragment key={ym}>
                  <EuiTableRow>
                    <EuiTableRowCell colSpan={6} style={{ background: euiTheme.colors.backgroundBaseSubdued }}>
                      <strong>{fmtMonth(ym)}</strong>
                    </EuiTableRowCell>
                  </EuiTableRow>
                  {withBalance
                    .filter((u) => u.date.startsWith(ym))
                    .map((u, k) => (
                      <EuiTableRow key={`${ym}-${k}`}>
                        <EuiTableRowCell>{u.variable ? '' : dayMonth(u.date)}</EuiTableRowCell>
                        <EuiTableRowCell>
                          <span style={u.variable ? { color: euiTheme.colors.textSubdued, fontStyle: 'italic' } : undefined}>{u.payee}</span>
                        </EuiTableRowCell>
                        <EuiTableRowCell>{u.label}</EuiTableRowCell>
                        <EuiTableRowCell align="right">
                          <span style={{ color: u.amount > 0 ? euiTheme.colors.textSuccess : undefined }}>{money2(u.amount)}</span>
                        </EuiTableRowCell>
                        <EuiTableRowCell>
                          <EuiBadge color={STATUS[u.status].color}>{STATUS[u.status].label}</EuiBadge>
                        </EuiTableRowCell>
                        <EuiTableRowCell align="right">
                          {u.after === null ? '' : (
                            <span style={{ color: u.after < 0 ? euiTheme.colors.textDanger : undefined }}>{plain(u.after)}</span>
                          )}
                        </EuiTableRowCell>
                      </EuiTableRow>
                    ))}
                </Fragment>
              ))}
            </EuiTableBody>
          </EuiTable>
          <EuiSpacer size="s" />
          <EuiText size="xs" color="subdued">
            Bezahlt: eine Buchung passt (gleiche Kategorie, ±2 Tage, ±7,5 %). Überfällig: das Datum ist vorbei, aber keine Buchung passt – die Prognose
            rechnet sie morgen ein. Variable Ausgaben erscheinen als eine Zeile pro Monat.
          </EuiText>
        </>
      ),
    },
    {
      id: 'variable',
      name: 'Variable Ausgaben laut Plan',
      content: (
        <>
          <EuiSpacer size="m" />
          <EuiBasicTable
            compressed
            tableCaption="Variable Ausgaben laut Plan"
            items={variable.map((v) => ({ ...v, id: `${v.year}-${v.month}` }))}
            columns={[
              { name: 'Monat', render: (v: (typeof variable)[number]) => fmtMonth(`${v.year}-${String(v.month).padStart(2, '0')}`) },
              { field: 'plan', name: 'Plan', align: 'right', render: (x: number) => plain(x) },
              { field: 'spent', name: 'Schon ausgegeben', align: 'right', render: (x: number) => plain(x) },
              { field: 'rest', name: 'In der Prognose', align: 'right', render: (x: number) => plain(x) },
            ]}
          />
          <EuiSpacer size="s" />
          <EuiText size="xs" color="subdued">
            Für {book.year + 1} gilt die aktuelle Baseline weiter. Die Prognose verteilt den Rest gleichmäßig auf die verbleibenden Tage des Monats.
          </EuiText>
        </>
      ),
    },
  ];

  const lowDate = new Date(low.x).toISOString().slice(0, 10);
  const lowMonth = MONTHS_LONG[parts(lowDate)[1] - 1];

  return (
    <>
      <EuiPanel hasBorder paddingSize="l">
        <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiTitle size="s"><h2>Kontostand Girokonto: Verlauf und Prognose</h2></EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonGroup legend="Horizont" options={HORIZONS} idSelected={horizon} onChange={setHorizon} buttonSize="compressed" />
          </EuiFlexItem>
        </EuiFlexGroup>
        <EuiSpacer size="s" />
        {low.y < 0 && (
          <>
            <EuiCallOut
              size="s"
              color={low.y < book.overdraftLimit * 0.5 ? 'danger' : 'warning'}
              iconType="warning"
              title={`Tiefster Stand: ${money(low.y)} am ${dayMonth(lowDate)} (${lowMonth}) – Rahmen ${money(book.overdraftLimit)}`}
            />
            <EuiSpacer size="s" />
          </>
        )}
        <div style={{ height: 340 }}>
          <Chart>
            <Settings baseTheme={baseTheme} theme={[{ chartMargins: { top: 22, right: 56, bottom: 0, left: 0 } }, theme]} showLegend legendPosition={Position.Bottom} locale="de-AT" />
            <Tooltip headerFormatter={({ value }) => new Date(value).toLocaleDateString('de-AT', { timeZone: 'UTC' })} />
            <Axis
              id="x"
              position={Position.Bottom}
              timeAxisLayerCount={0}
              tickFormat={(v) => MONTHS[new Date(v).getUTCMonth()]}
              ticks={Math.min(24, Number(horizon) + 12)}
            />
            <Axis id="y" position={Position.Left} tickFormat={axisNumber} ticks={6} domain={{ min: Math.min(book.overdraftLimit * 1.15, low.y), max: NaN }} />
            <LineAnnotation
              id="limit"
              domainType={AnnotationDomainType.YDomain}
              dataValues={[{ dataValue: book.overdraftLimit, details: 'Überziehungsrahmen' }]}
              style={{ line: { stroke: COLORS.warn, strokeWidth: 1.5, opacity: 1, dash: [6, 4] } }}
              marker={<EuiText size="xs" color="danger">Rahmen</EuiText>}
              markerPosition={Position.Right}
            />
            <LineAnnotation
              id="zero"
              domainType={AnnotationDomainType.YDomain}
              dataValues={[{ dataValue: 0 }]}
              style={{ line: { stroke: COLORS.neutral, strokeWidth: 1, opacity: 1 } }}
            />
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
            <LineSeries
              id="Ist"
              name="Ist"
              data={points.filter((p) => p.series === 'Ist')}
              xScaleType={ScaleType.Time}
              xAccessor="x"
              yAccessors={['y']}
              color={COLORS.actual}
              tickFormat={(v) => money(v)}
            />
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
      </EuiPanel>
      <EuiSpacer size="l" />
      <EuiPanel hasBorder paddingSize="l">
        <EuiTabbedContent tabs={tabs} initialSelectedTab={tabs[0]} size="s" />
      </EuiPanel>
    </>
  );
}
