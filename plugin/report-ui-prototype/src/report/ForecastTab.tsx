import { Fragment, useState } from 'react';
import {
  EuiBadge,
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
import { dayMonth, money2, plain } from '../format';

const VIEWS = [
  { id: 'payments', label: 'Kommende Zahlungen' },
  { id: 'variable', label: 'Variable Ausgaben laut Plan' },
];

const WINDOWS = [
  { id: '0', label: 'Dieser Monat' },
  { id: '2', label: 'Nächste 3 Monate' },
  { id: '11', label: 'Nächste 12 Monate' },
];

const STATUS: Record<Status, string> = { bezahlt: 'hollow', überfällig: 'danger', fällig: 'warning', geplant: 'default' };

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
          <EuiTableHeaderCell width="80px">Datum</EuiTableHeaderCell>
          <EuiTableHeaderCell>Empfänger</EuiTableHeaderCell>
          <EuiTableHeaderCell>Kategorie</EuiTableHeaderCell>
          <EuiTableHeaderCell align="right" width="120px">Betrag</EuiTableHeaderCell>
          <EuiTableHeaderCell width="110px">Status</EuiTableHeaderCell>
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
                      <EuiTableRowCell>{u.variable ? '' : dayMonth(u.date)}</EuiTableRowCell>
                      <EuiTableRowCell>
                        <span style={u.variable ? { color: euiTheme.colors.textSubdued, fontStyle: 'italic' } : undefined}>{u.payee}</span>
                      </EuiTableRowCell>
                      <EuiTableRowCell>{u.label}</EuiTableRowCell>
                      <EuiTableRowCell align="right">
                        <span style={{ color: u.amount > 0 ? euiTheme.colors.textSuccess : undefined }}>{money2(u.amount)}</span>
                      </EuiTableRowCell>
                      <EuiTableRowCell>
                        <EuiBadge color={STATUS[u.status]}>{u.status}</EuiBadge>
                      </EuiTableRowCell>
                      <EuiTableRowCell align="right">
                        {u.after !== null && <span style={{ color: u.after < 0 ? euiTheme.colors.textDanger : undefined }}>{plain(u.after)}</span>}
                      </EuiTableRowCell>
                    </EuiTableRow>
                  ))}
              </Fragment>
            );
          })}
        </EuiTableBody>
      </EuiTable>
      <EuiSpacer size="s" />
      <EuiText size="xs" color="subdued">
        Bezahlt: eine Buchung passt (gleiche Kategorie, ±2 Tage, ±7,5 %). Überfällig: das Datum ist vorbei, aber keine Buchung passt – die Prognose rechnet
        sie morgen ein. Variable Ausgaben erscheinen als eine Zeile pro Monat.
      </EuiText>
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
          { field: 'plan', name: 'Plan', align: 'right', render: (x: number) => plain(x) },
          { field: 'spent', name: 'Schon ausgegeben', align: 'right', render: (x: number) => plain(x) },
          { field: 'rest', name: 'In der Prognose', align: 'right', render: (x: number) => plain(x) },
        ]}
      />
      <EuiSpacer size="s" />
      <EuiText size="xs" color="subdued">
        Zeitraum wie im Diagramm. Für {book.year + 1} gilt die aktuelle Baseline weiter. Die Prognose verteilt den Rest gleichmäßig auf die verbleibenden
        Tage des Monats.
      </EuiText>
    </>
  );
}
