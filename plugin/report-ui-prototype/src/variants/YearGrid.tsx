import { Fragment, useState } from 'react';
import {
  EuiButtonGroup,
  EuiSpacer,
  EuiTable,
  EuiTableBody,
  EuiTableHeader,
  EuiTableHeaderCell,
  EuiTableRow,
  EuiTableRowCell,
  EuiText,
  EuiToolTip,
  useEuiTheme,
} from '@elastic/eui';
import { MONTHS, sum, type Row } from '../model';
import { plain, signed } from '../format';

type Mode = 'actual' | 'plan' | 'diff';

const modes = [
  { id: 'actual', label: 'Ist' },
  { id: 'plan', label: 'Plan' },
  { id: 'diff', label: 'Abweichung' },
];

/** Category × 12 months, grouped, with year totals. */
export function YearGrid({ rows, currentMonth, share }: { rows: Row[]; currentMonth: number; share: number }) {
  const [mode, setMode] = useState<Mode>('actual');
  const { euiTheme } = useEuiTheme();
  const groups = [...new Set(rows.map((r) => r.category.group))];
  const over = euiTheme.colors.textDanger;
  const under = euiTheme.colors.textSuccess;
  const sign = rows[0]?.category.kind === 'income' ? -1 : 1; // more income is good

  const cell = (r: { plan: number[]; actual: number[] }, i: number) => {
    const p = r.plan[i];
    const a = r.actual[i];
    const future = i + 1 > currentMonth;
    const partial = i + 1 === currentMonth;
    if (mode === 'plan') return { text: plain(p), color: undefined };
    if (future) return { text: '', color: undefined };
    if (mode === 'actual') {
      const bad = !partial && sign * (a - p) > Math.max(20, 0.05 * p);
      return { text: plain(a), color: bad ? over : undefined };
    }
    // diff: for the running month compare with the plan so far
    const d = a - (partial ? p * share : p);
    const color = Math.abs(d) < Math.max(20, 0.05 * p) ? undefined : sign * d > 0 ? over : under;
    return { text: signed(d), color };
  };

  const totals = (r: { plan: number[]; actual: number[] }) => {
    const planYear = sum(r.plan);
    const forecast = sum(r.actual.slice(0, currentMonth - 1)) + Math.max(r.actual[currentMonth - 1], r.plan[currentMonth - 1]) + sum(r.plan.slice(currentMonth));
    return { actual: sum(r.actual), planYear, forecast, diff: forecast - planYear };
  };

  const line = (label: string, r: { plan: number[]; actual: number[] }, opts: { bold?: boolean; note?: Record<number, string>; key: string }) => {
    const t = totals(r);
    const style = opts.bold ? { fontWeight: 600 } : undefined;
    const diffColor = Math.abs(t.diff) < Math.max(30, 0.03 * t.planYear) ? undefined : sign * t.diff > 0 ? over : under;
    return (
      <EuiTableRow key={opts.key}>
        <EuiTableRowCell style={style} textOnly>{label}</EuiTableRowCell>
        {MONTHS.map((_, i) => {
          const c = cell(r, i);
          const note = opts.note?.[i + 1];
          const content = <span style={{ color: c.color, ...style, textDecoration: note ? `underline dotted` : undefined }}>{c.text}</span>;
          return (
            <EuiTableRowCell key={i} align="right" style={i + 1 === currentMonth ? { background: euiTheme.colors.backgroundBaseSubdued } : undefined}>
              {note ? <EuiToolTip content={note}>{content}</EuiToolTip> : content}
            </EuiTableRowCell>
          );
        })}
        <EuiTableRowCell align="right"><span style={style}>{plain(t.actual)}</span></EuiTableRowCell>
        <EuiTableRowCell align="right"><span style={style}>{plain(t.planYear)}</span></EuiTableRowCell>
        <EuiTableRowCell align="right"><span style={style}>{plain(t.forecast)}</span></EuiTableRowCell>
        <EuiTableRowCell align="right"><span style={{ ...style, color: diffColor }}>{signed(t.diff)}</span></EuiTableRowCell>
      </EuiTableRow>
    );
  };

  const add = (rs: Row[]) => ({
    plan: MONTHS.map((_, i) => sum(rs.map((r) => r.plan[i]))),
    actual: MONTHS.map((_, i) => sum(rs.map((r) => r.actual[i]))),
  });

  return (
    <>
      <EuiButtonGroup legend="Anzeige" options={modes} idSelected={mode} onChange={(id) => setMode(id as Mode)} buttonSize="compressed" />
      <EuiSpacer size="m" />
      <div style={{ overflowX: 'auto' }}>
        <EuiTable compressed tableLayout="auto">
          <EuiTableHeader>
            <EuiTableHeaderCell>Kategorie</EuiTableHeaderCell>
            {MONTHS.map((m, i) => (
              <EuiTableHeaderCell key={m} align="right" style={i + 1 === currentMonth ? { background: euiTheme.colors.backgroundBaseSubdued } : undefined}>
                {m}
              </EuiTableHeaderCell>
            ))}
            <EuiTableHeaderCell align="right">Ist</EuiTableHeaderCell>
            <EuiTableHeaderCell align="right">Plan</EuiTableHeaderCell>
            <EuiTableHeaderCell align="right">Hochrechnung</EuiTableHeaderCell>
            <EuiTableHeaderCell align="right">Abw.</EuiTableHeaderCell>
          </EuiTableHeader>
          <EuiTableBody>
            {groups.map((g) => {
              const rs = rows.filter((r) => r.category.group === g);
              return (
                <Fragment key={g}>
                  {groups.length > 1 && line(g, add(rs), { bold: true, key: `${g}-sum` })}
                  {rs.map((r) => line(groups.length > 1 ? ` ${r.category.label}` : r.category.label, r, { note: r.note, key: r.category.account }))}
                </Fragment>
              );
            })}
            {line('Summe', add(rows), { bold: true, key: 'total' })}
          </EuiTableBody>
        </EuiTable>
      </div>
      <EuiSpacer size="s" />
      <EuiText size="xs" color="subdued">
        Der laufende Monat ist hinterlegt; Abweichung vergleicht ihn mit dem anteiligen Plan. Hochrechnung = Ist bis Vormonat + max(Plan, Ist) im laufenden
        Monat + Plan der restlichen Monate. Punktiert unterstrichen: Notiz zur Abweichung.
      </EuiText>
    </>
  );
}
