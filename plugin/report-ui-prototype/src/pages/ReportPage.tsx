import { EuiBadge } from '@elastic/eui';
import type { Book } from '../data';
import { Page } from '../layout/Page';
import { Report, type TabId } from '../report/Report';

export function ReportPage({ book, isDemo, tab }: { book: Book; isDemo: boolean; tab: TabId }) {
  const [y, m, d] = book.today.split('-').map(Number);
  return (
    <Page
      title={book.title}
      description={`Stand ${d}.${m}.${y} · Baseline v1`}
      actions={isDemo ? [<EuiBadge color="accent" key="demo">Prototyp</EuiBadge>] : undefined}
    >
      <Report book={book} tab={tab} />
    </Page>
  );
}
