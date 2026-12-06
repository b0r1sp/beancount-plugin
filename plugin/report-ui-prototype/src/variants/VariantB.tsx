import { Fragment, useMemo, useState } from 'react';
import { AnnotationDomainType, Axis, BarSeries, Chart, LineAnnotation, Position, ScaleType, Settings, Tooltip } from '@elastic/charts';
import {
  EuiBasicTable,
  EuiButtonIcon,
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
import type { Book, Txn } from '../data';
import { MONTHS_LONG, parts, rows as buildRows, sum, todayParts, type Row } from '../model';
import { dayMonth, money, money2, percent, plain, signed } from '../format';
import { baseTheme, COLORS, theme } from '../chartTheme';

export function VariantB({ book }: { book: Book }) {
  const today = todayParts(book);
  const [month, setMonth] = useState(today.month);
  const all = useMemo(() => buildRows(book), [book]);
  const { euiTheme } = useEuiTheme();
  const i = month - 1;
  const running = month === today.month;
  const ideal = running ? today.share : 1;

  const expenses = all.filter((r) => r.category.kind === 'expense' && (r.plan[i] > 0 || r.actual[i] > 0));
  const income = all.filter((r) => r.category.kind === 'income' && (r.plan[i] > 0 || r.actual[i] > 0));

  // Share of plan used, capped so one outlier does not squash the rest.
  const CAP = 1.6;
  const chartData = expenses
    .map((r) => ({ label: r.category.label, used: r.plan[i] > 0 ? r.actual[i] / r.plan[i] : r.actual[i] > 0 ? CAP : 0, plan: r.plan[i], actual: r.actual[i] }))
    .sort((a, b) => b.plan - a.plan);

  const labelOf = (account: string) => book.categories.find((c) => c.account === account)?.label ?? account;
  const txns = book.transactions.filter((t) => parts(t.date)[0] === book.year && parts(t.date)[1] === month);

  const groupTable = (rs: Row[], kind: 'expense' | 'income') => {
    const groups = [...new Set(rs.map((r) => r.category.group))];
    const line = (label: string, plan: number, actual: number, opts: { bold?: boolean; note?: string; key: string }) => {
      const rest = plan - actual;
      const bad = kind === 'expense' ? rest < -Math.max(5, 0.02 * plan) : false;
      const style = opts.bold ? { fontWeight: 600 } : undefined;
      const used = plan > 0 ? actual / plan : actual > 0 ? 1 : 0;
      return (
        <EuiTableRow key={opts.key}>
          <EuiTableRowCell><span style={style}>{label}</span></EuiTableRowCell>
          <EuiTableRowCell align="right"><span style={style}>{plain(plan)}</span></EuiTableRowCell>
          <EuiTableRowCell align="right"><span style={style}>{plain(actual)}</span></EuiTableRowCell>
          <EuiTableRowCell align="right">
            <span style={{ ...style, color: bad ? euiTheme.colors.textDanger : undefined }}>{kind === 'expense' ? signed(rest) : plain(Math.max(rest, 0))}</span>
          </EuiTableRowCell>
          <EuiTableRowCell width="22%" textOnly={false}>
            {!opts.bold && (
              <div
                role="meter"
                aria-valuenow={Math.round(used * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${label.trim()}: ${percent(used)} vom Plan`}
                style={{ width: '100%', height: 6, borderRadius: 3, background: euiTheme.colors.backgroundBaseFormsControlDisabled ?? '#E3E8F2' }}
              >
                <div
                  style={{
                    width: `${Math.min(used, 1) * 100}%`,
                    height: '100%',
                    borderRadius: 3,
                    background: kind === 'income' ? COLORS.income : used > 1.02 ? COLORS.over : COLORS.actual,
                  }}
                />
              </div>
            )}
          </EuiTableRowCell>
          <EuiTableRowCell><EuiText size="xs" color="subdued">{opts.note}</EuiText></EuiTableRowCell>
        </EuiTableRow>
      );
    };
    return (
      <EuiTable compressed>
        <EuiTableHeader>
          <EuiTableHeaderCell>Kategorie</EuiTableHeaderCell>
          <EuiTableHeaderCell align="right">Plan</EuiTableHeaderCell>
          <EuiTableHeaderCell align="right">Ist</EuiTableHeaderCell>
          <EuiTableHeaderCell align="right">{kind === 'expense' ? 'Rest' : 'Offen'}</EuiTableHeaderCell>
          <EuiTableHeaderCell>{kind === 'expense' ? 'Verbraucht' : 'Eingegangen'}</EuiTableHeaderCell>
          <EuiTableHeaderCell>Notiz</EuiTableHeaderCell>
        </EuiTableHeader>
        <EuiTableBody>
          {groups.map((g) => {
            const gr = rs.filter((r) => r.category.group === g);
            return (
              <Fragment key={g}>
                {groups.length > 1 && line(g, sum(gr.map((r) => r.plan[i])), sum(gr.map((r) => r.actual[i])), { bold: true, key: g })}
                {gr.map((r) =>
                  line(groups.length > 1 ? ` ${r.category.label}` : r.category.label, r.plan[i], r.actual[i], { note: r.note[month], key: r.category.account }),
                )}
              </Fragment>
            );
          })}
          {line('Summe', sum(rs.map((r) => r.plan[i])), sum(rs.map((r) => r.actual[i])), { bold: true, key: 'total' })}
        </EuiTableBody>
      </EuiTable>
    );
  };

  const tabs = [
    { id: 'expense', name: 'Ausgaben', content: <><EuiSpacer size="m" />{groupTable(expenses, 'expense')}</> },
    { id: 'income', name: 'Einnahmen', content: <><EuiSpacer size="m" />{groupTable(income, 'income')}</> },
    {
      id: 'txns',
      name: `Buchungen (${txns.length})`,
      content: (
        <>
          <EuiSpacer size="m" />
          <EuiBasicTable<Txn & { id: string }>
            compressed
            tableCaption={`Buchungen ${MONTHS_LONG[i]}`}
            items={txns.map((t, k) => ({ ...t, id: String(k) }))}
            columns={[
              { field: 'date', name: 'Datum', render: (d: string) => dayMonth(d), width: '80px' },
              { field: 'payee', name: 'Empfänger' },
              { field: 'account', name: 'Kategorie', render: (a: string) => labelOf(a) },
              {
                field: 'amount',
                name: 'Betrag',
                align: 'right',
                width: '120px',
                render: (v: number, t: Txn) =>
                  book.categories.find((c) => c.account === t.account)?.kind === 'income' ? (
                    <EuiText size="s" color="success">{money2(v)}</EuiText>
                  ) : (
                    money2(v)
                  ),
              },
            ]}
          />
        </>
      ),
    },
  ];

  const planSum = sum(expenses.map((r) => r.plan[i]));
  const actualSum = sum(expenses.map((r) => r.actual[i]));

  return (
    <>
      <EuiPanel hasBorder paddingSize="l">
        <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiButtonIcon iconType="chevronSingleLeft" aria-label="Vormonat" disabled={month === 1} onClick={() => setMonth(month - 1)} />
          </EuiFlexItem>
          <EuiFlexItem grow={false} style={{ minWidth: 220, textAlign: 'center' }}>
            <EuiTitle size="s"><h2>{MONTHS_LONG[i]} {book.year}</h2></EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonIcon iconType="chevronSingleRight" aria-label="Nächster Monat" disabled={month === today.month} onClick={() => setMonth(month + 1)} />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiText size="s" color="subdued" textAlign="right">
              {running
                ? `Tag ${today.day} von ${Math.round(today.day / today.share)}: ${money(actualSum)} von ${money(planSum)} ausgegeben, ${money(Math.max(planSum - actualSum, 0))} übrig.`
                : `${money(actualSum)} von ${money(planSum)} ausgegeben (${signed(actualSum - planSum)} €).`}
            </EuiText>
          </EuiFlexItem>
        </EuiFlexGroup>
        <EuiSpacer size="m" />
        <div style={{ height: Math.max(300, chartData.length * 26 + 60) }}>
          <Chart>
            <Settings baseTheme={baseTheme} theme={[{ chartMargins: { top: 22, right: 8, bottom: 0, left: 0 } }, theme]} rotation={90} locale="de-AT" />
            <Tooltip
              headerFormatter={({ value }) => {
                const d = chartData.find((c) => c.label === value);
                return d ? `${value}: ${plain(d.actual)} von ${plain(d.plan)} €` : String(value);
              }}
            />
            <Axis id="x" position={Position.Left} />
            <Axis id="y" position={Position.Bottom} tickFormat={(v) => percent(v)} domain={{ min: 0, max: CAP }} ticks={8} />
            <BarSeries
              id="used"
              name="vom Plan verbraucht"
              data={chartData}
              xScaleType={ScaleType.Ordinal}
              xAccessor="label"
              yAccessors={['used']}
              tickFormat={(v) => percent(v)}
              styleAccessor={(d) => (d.datum.used > (running ? 1 : 1.02) ? COLORS.over : COLORS.actual)}
            />
            <LineAnnotation
              id="full"
              domainType={AnnotationDomainType.YDomain}
              dataValues={[{ dataValue: 1, details: 'Plan ausgeschöpft' }]}
              style={{ line: { stroke: COLORS.plan, strokeWidth: 1.5, opacity: 1 } }}
            />
            {running && (
              <LineAnnotation
                id="ideal"
                domainType={AnnotationDomainType.YDomain}
                dataValues={[{ dataValue: ideal, details: `Ideallinie: heute ${percent(ideal)} des Monats` }]}
                style={{ line: { stroke: COLORS.neutral, strokeWidth: 1.5, dash: [4, 4], opacity: 1 } }}
                marker={<EuiText size="xs" color="subdued">heute</EuiText>}
                markerPosition={Position.Top}
              />
            )}
          </Chart>
        </div>
        <EuiText size="xs" color="subdued">
          Balken: Anteil des Monatsplans, der schon ausgegeben ist (über {percent(CAP)} abgeschnitten). Durchgezogene Linie: Plan ausgeschöpft.
          {running && ' Gestrichelt: Ideallinie für den heutigen Tag – gilt für variable Ausgaben, Fixkosten sind meist am Monatsanfang ganz bezahlt.'}
        </EuiText>
      </EuiPanel>
      <EuiSpacer size="l" />
      <EuiPanel hasBorder paddingSize="l">
        <EuiTabbedContent tabs={tabs} initialSelectedTab={tabs[0]} size="s" />
      </EuiPanel>
    </>
  );
}
