import { EuiBadge, EuiBasicTable, EuiText } from '@elastic/eui';
import { MONTHS_LONG, type Row } from '../model';
import { moneyOrDash, signed } from '../format';

export interface Deviation {
  id: string;
  row: Row;
  i: number;
  plan: number;
  actual: number;
  diff: number;
}

/** Months before the running one with a large deviation or a note. */
export function deviations(rows: Row[], month: number): Deviation[] {
  return rows
    .flatMap((row) =>
      row.plan.map((plan, i) => ({ id: `${row.category.account}-${i}`, row, i, plan, actual: row.actual[i], diff: row.actual[i] - plan })),
    )
    .filter((d) => d.i + 1 < month && (Math.abs(d.diff) >= Math.max(50, 0.15 * d.plan) || d.row.note[d.i + 1]))
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
}

export function VarianceTable({ items }: { items: Deviation[] }) {
  return (
    <EuiBasicTable<Deviation>
      compressed
      tableCaption="Abweichungen vom Plan"
      items={items}
      columns={[
        { name: 'Monat', render: (d: Deviation) => MONTHS_LONG[d.i], width: '110px' },
        { name: 'Kategorie', render: (d: Deviation) => d.row.category.label },
        { field: 'plan', name: 'Plan', align: 'right', render: (x: number) => moneyOrDash(x), width: '90px' },
        { field: 'actual', name: 'Ist', align: 'right', render: (x: number) => moneyOrDash(x), width: '90px' },
        {
          name: 'Abweichung',
          align: 'right',
          width: '110px',
          render: (d: Deviation) => {
            const bad = (d.row.category.kind === 'income' ? -1 : 1) * d.diff > 0;
            return <EuiText size="s" color={bad ? 'danger' : 'success'}>{signed(d.diff)}</EuiText>;
          },
        },
        { name: 'Notiz', render: (d: Deviation) => d.row.note[d.i + 1] ?? <EuiBadge color="warning">Notiz fehlt</EuiBadge> },
      ]}
    />
  );
}
