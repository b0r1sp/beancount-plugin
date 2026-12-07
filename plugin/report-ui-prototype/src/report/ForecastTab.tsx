import { Fragment, useState } from 'react';
import {
  EuiBasicTable,
  EuiButtonGroup,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiTable,
  EuiTableBody,
  EuiTableHeader,
  EuiTableHeaderCell,
  EuiTableRow,
  EuiTableRowCell,
  EuiText,
  useEuiTheme,
} from '@elastic/eui';
import type { Book } from '../data';
import { balanceToday, endOfMonthAfter, monthName, upcoming, variablePlan, type Status } from '../model';
import { date, money2, money2Flow, moneyOrDash } from '../format';
import { LevelBadge, type Level } from '../status';
import { Concept, Definition } from '../help';

const VIEWS = [
  { id: 'payments', label: 'Kommende Zahlungen' },
  { id: 'variable', label: 'Variable Ausgaben laut Plan' },
];

const WINDOWS = [
  { id: '0', label: 'Dieser Monat' },
  { id: '2', label: 'Nächste 3 Monate' },
  { id: '11', label: 'Nächste 12 Monate' },
];

// Severity levels (standard HS-1 to HS-5) and labels in sentence case.
const STATUS: Record<Status, { level: Level; label: string }> = {
  bezahlt: { level: 'success', label: 'Bezahlt' },
  überfällig: { level: 'danger', label: 'Überfällig' },
  fällig: { level: 'warning', label: 'Fällig' },
  geplant: { level: 'neutral', label: 'Geplant' },
};

/** Tables of the forecast tab; the balance chart above follows this tab. */
export function ForecastTab({ book, until }: { book: Book; until: string }) {
  const [view, setView] = useState('payments');
  const [span, setSpan] = useState('2');

  return (
    <>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" responsive={false} wrap>
        <EuiFlexItem grow={false}>
          <EuiButtonGroup legend="Ansicht" options={VIEWS} idSelected={view} onChange={setView} buttonSize="compressed" />
        </EuiFlexItem>
        {view === 'payments' && (
          <EuiFlexItem grow={false}>
            <EuiButtonGroup legend="Zeitraum" options={WINDOWS} idSelected={span} onChange={setSpan} buttonSize="compressed" />
          </EuiFlexItem>
        )}
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      {view === 'payments' ? <Payments book={book} until={endOfMonthAfter(book, Number(span))} /> : <VariablePlan book={book} until={until} />}
    </>
  );
}

function Payments({ book, until }: { book: Book; until: string }) {
  const { euiTheme } = useEuiTheme();
  let run = balanceToday(book);
  const items = upcoming(book, until).map((u) => {
    if (u.status === 'bezahlt') return { ...u, after: null as number | null };
    run += u.amount;
    return { ...u, after: run };
  });
  const months = [...new Set(items.map((u) => u.date.slice(0, 7)))];

  return (
    <>
      <EuiTable compressed>
        <EuiTableHeader>
          <EuiTableHeaderCell width="100px">Datum</EuiTableHeaderCell>
          <EuiTableHeaderCell>Zahlungspartner</EuiTableHeaderCell>
          <EuiTableHeaderCell>Kategorie</EuiTableHeaderCell>
          <EuiTableHeaderCell align="right" width="120px">Betrag</EuiTableHeaderCell>
          <EuiTableHeaderCell width="130px">
            <span>Status</span>&nbsp;
            <Concept title="So ordnet die Prognose Zahlungen zu">
              <p>Eine Zahlung ist <strong>bezahlt</strong>, wenn eine Buchung passt: gleiche Kategorie, höchstens 2 Tage und 7,5 % Unterschied.</p>
              <p>Eine Zahlung ist <strong>überfällig</strong>, wenn das Datum vorbei ist und keine Buchung passt. Die Prognose rechnet sie für morgen ein.</p>
              <p>Variable Ausgaben stehen als eine Zeile je Monat.</p>
            </Concept>
          </EuiTableHeaderCell>
          <EuiTableHeaderCell align="right" width="140px">Kontostand danach</EuiTableHeaderCell>
        </EuiTableHeader>
        <EuiTableBody>
          {months.map((ym) => {
            const [y, m] = ym.split('-').map(Number);
            return (
              <Fragment key={ym}>
                <EuiTableRow>
                  <EuiTableRowCell colSpan={6} style={{ background: euiTheme.colors.backgroundBaseSubdued }}>
                    <strong>{monthName(book, y, m)}</strong>
                  </EuiTableRowCell>
                </EuiTableRow>
                {items
                  .filter((u) => u.date.startsWith(ym))
                  .map((u, k) => (
                    <EuiTableRow key={`${ym}-${k}`}>
                      <EuiTableRowCell>{u.variable ? '' : date(u.date)}</EuiTableRowCell>
                      <EuiTableRowCell>
                        <span style={u.variable ? { color: euiTheme.colors.textSubdued, fontStyle: 'italic' } : undefined}>{u.payee}</span>
                      </EuiTableRowCell>
                      <EuiTableRowCell>{u.label}</EuiTableRowCell>
                      <EuiTableRowCell align="right">
                        <span style={{ color: u.amount > 0 ? euiTheme.colors.textSuccess : undefined }}>{money2Flow(u.amount)}</span>
                      </EuiTableRowCell>
                      <EuiTableRowCell>
                        <LevelBadge level={STATUS[u.status].level}>{STATUS[u.status].label}</LevelBadge>
                      </EuiTableRowCell>
                      <EuiTableRowCell align="right">
                        {u.after !== null && <span style={{ color: u.after < 0 ? euiTheme.colors.textDanger : undefined }}>{money2(u.after)}</span>}
                      </EuiTableRowCell>
                    </EuiTableRow>
                  ))}
              </Fragment>
            );
          })}
        </EuiTableBody>
      </EuiTable>
    </>
  );
}

function VariablePlan({ book, until }: { book: Book; until: string }) {
  const rows = variablePlan(book, until).map((v) => ({ ...v, id: `${v.year}-${v.month}` }));
  return (
    <>
      <EuiBasicTable
        compressed
        tableCaption="Variable Ausgaben laut Plan"
        items={rows}
        columns={[
          { name: 'Monat', render: (v: (typeof rows)[number]) => monthName(book, v.year, v.month) },
          { field: 'plan', name: 'Plan', align: 'right', render: (x: number) => moneyOrDash(x) },
          { field: 'spent', name: 'Schon ausgegeben', align: 'right', render: (x: number) => moneyOrDash(x) },
          {
            field: 'rest',
            name: (
              <>
                In der Prognose <Definition label="In der Prognose" text="In der Prognose ist der Plan minus die Ausgaben, die im Monat schon gebucht sind. Die Prognose verteilt diesen Betrag gleichmäßig auf die restlichen Tage des Monats." />
              </>
            ),
            align: 'right',
            render: (x: number) => moneyOrDash(x),
          },
        ]}
      />
      <EuiSpacer size="s" />
      <EuiText size="xs" color="subdued">
        Der Zeitraum ist derselbe wie im Diagramm. Für {book.year + 1} gilt der aktuelle Plan weiter.
      </EuiText>
    </>
  );
}
