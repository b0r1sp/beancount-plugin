import { Fragment, useState } from 'react';
import {
  EuiButtonGroup,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
  EuiSpacer,
  EuiTable,
  EuiTableBody,
  EuiTableHeader,
  EuiTableHeaderCell,
  EuiTableRow,
  EuiTableRowCell,
  EuiToolTip,
  useEuiTheme,
} from '@elastic/eui';
import { MONTHS, sum, type Row } from '../model';
import { moneyOrDash, signed } from '../format';
import { Concept, Definition } from '../help';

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
    if (mode === 'plan') return { text: moneyOrDash(p), color: undefined, over: false };
    if (future) return { text: '', color: undefined, over: false };
    if (mode === 'actual') {
      const bad = !partial && sign * (a - p) > Math.max(20, 0.05 * p);
      return { text: moneyOrDash(a), color: bad ? over : undefined, over: bad };
    }
    // diff: for the running month compare with the plan so far
    const d = a - (partial ? p * share : p);
    const color = Math.abs(d) < Math.max(20, 0.05 * p) ? undefined : sign * d > 0 ? over : under;
    return { text: signed(d), color, over: false };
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
          // Color is not the only signal: an arrow marks a month over plan, an icon marks a note.
          const content = (
            <span style={{ color: c.color, whiteSpace: 'nowrap', ...style }}>
              {c.over && <EuiIcon type="sortUp" size="s" aria-label="über Plan" style={{ marginRight: 2 }} />}
              {c.text}
            </span>
          );
          return (
            <EuiTableRowCell key={i} align="right" style={i + 1 === currentMonth ? { background: euiTheme.colors.backgroundBaseSubdued } : undefined}>
              {note ? (
                <EuiToolTip content={note}>
                  <span tabIndex={0} style={{ whiteSpace: 'nowrap' }}>
                    <EuiIcon type="comment" size="s" color="subdued" aria-label="Notiz" style={{ marginRight: 4 }} />
                    {content}
                  </span>
                </EuiToolTip>
              ) : (
                content
              )}
            </EuiTableRowCell>
          );
        })}
        <EuiTableRowCell align="right"><span style={style}>{moneyOrDash(t.actual)}</span></EuiTableRowCell>
        <EuiTableRowCell align="right"><span style={style}>{moneyOrDash(t.planYear)}</span></EuiTableRowCell>
        <EuiTableRowCell align="right"><span style={style}>{moneyOrDash(t.forecast)}</span></EuiTableRowCell>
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
      <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiButtonGroup legend="Anzeige" options={modes} idSelected={mode} onChange={(id) => setMode(id as Mode)} buttonSize="compressed" />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <Concept title="So rechnet die Tabelle">
            <p>Der laufende Monat hat einen grauen Hintergrund. Die Ansicht <strong>Abweichung</strong> vergleicht ihn mit dem Plan bis heute.</p>
            <p>Die <strong>Hochrechnung</strong> nimmt für den laufenden Monat den größeren Wert aus Plan und Ist. Für die restlichen Monate nimmt sie den Plan.</p>
            <p>Ein Pfeil zeigt einen Monat über Plan. Ein Sprechblasen-Icon zeigt eine Notiz zur Abweichung.</p>
          </Concept>
        </EuiFlexItem>
      </EuiFlexGroup>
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
            <EuiTableHeaderCell align="right">
              <span style={{ whiteSpace: 'nowrap' }}>
                Hochrechnung <Definition label="Hochrechnung" text="Die Hochrechnung ist der erwartete Betrag für das ganze Jahr: Ist der vergangenen Monate plus Plan der restlichen Monate." />
              </span>
            </EuiTableHeaderCell>
            <EuiTableHeaderCell align="right">Abweichung</EuiTableHeaderCell>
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
    </>
  );
}
