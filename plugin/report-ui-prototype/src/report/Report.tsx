import { useEffect, useMemo, useState } from 'react';
import { EuiPanel, EuiSpacer, EuiTab, EuiTabs } from '@elastic/eui';
import type { Book, Kind } from '../data';
import { endOfMonthAfter, rows as buildRows, todayParts } from '../model';
import { PlanActualChart } from './PlanActualChart';
import { BalanceChart } from './BalanceChart';
import { YearGrid } from './YearGrid';
import { ForecastTab } from './ForecastTab';
import { deviations, VarianceTable } from './VarianceTable';
import { go } from '../router';

export type TabId = 'ausgaben' | 'einnahmen' | 'abweichungen' | 'prognose';
const TAB_IDS: TabId[] = ['ausgaben', 'einnahmen', 'abweichungen', 'prognose'];

export const tabOf = (hash: string): TabId => (TAB_IDS.includes(hash as TabId) ? (hash as TabId) : 'ausgaben');

/**
 * One chart at full width, then one card with tabs. The chart follows the
 * tab: plan vs. actual for the year tabs, the balance curve for the forecast.
 */
export function Report({ book, tab }: { book: Book; tab: TabId }) {
  // The variance tab keeps the chart of the last year tab.
  const [kind, setKind] = useState<Kind>(tab === 'einnahmen' ? 'income' : 'expense');
  const [horizon, setHorizon] = useState('12');
  useEffect(() => {
    if (tab === 'ausgaben') setKind('expense');
    if (tab === 'einnahmen') setKind('income');
  }, [tab]);

  const all = useMemo(() => buildRows(book), [book]);
  const { month, share } = todayParts(book);
  const until = endOfMonthAfter(book, Number(horizon));
  const variance = deviations(all, month);

  const choose = (t: TabId) => go(t);

  const tabs: { id: TabId; name: string }[] = [
    { id: 'ausgaben', name: 'Ausgaben' },
    { id: 'einnahmen', name: 'Einnahmen' },
    { id: 'abweichungen', name: `Abweichungen (${variance.length})` },
    { id: 'prognose', name: 'Prognose' },
  ];

  return (
    <>
      <EuiPanel hasBorder paddingSize="l">
        {tab === 'prognose' ? (
          <BalanceChart book={book} until={until} horizon={horizon} onHorizon={setHorizon} />
        ) : (
          <PlanActualChart
            rows={all.filter((r) => r.category.kind === kind)}
            month={month}
            title={`${kind === 'expense' ? 'Ausgaben' : 'Einnahmen'} ${book.year} je Monat in €: Plan und Ist`}
          />
        )}
      </EuiPanel>
      <EuiSpacer size="l" />
      <EuiPanel hasBorder paddingSize="l">
        <EuiTabs size="s">
          {tabs.map((t) => (
            <EuiTab key={t.id} isSelected={tab === t.id} onClick={() => choose(t.id)}>
              {t.name}
            </EuiTab>
          ))}
        </EuiTabs>
        <EuiSpacer size="m" />
        {tab === 'ausgaben' && <YearGrid rows={all.filter((r) => r.category.kind === 'expense')} currentMonth={month} share={share} />}
        {tab === 'einnahmen' && <YearGrid rows={all.filter((r) => r.category.kind === 'income')} currentMonth={month} share={share} />}
        {tab === 'abweichungen' && <VarianceTable items={variance} />}
        {tab === 'prognose' && <ForecastTab book={book} until={until} />}
      </EuiPanel>
    </>
  );
}
