import { EuiBadge } from '@elastic/eui';
import type { Book } from '../data';
import { dateLong } from '../format';
import { Page } from '../layout/Page';
import { Report, type TabId } from '../report/Report';

export function ReportPage({ book, isDemo, tab }: { book: Book; isDemo: boolean; tab: TabId }) {
  return (
    <Page
      title={book.title}
      description={`Stand ${dateLong(book.today)}`}
      actions={isDemo ? [<EuiBadge color="accent" key="demo">Prototyp</EuiBadge>] : undefined}
    >
      <Report book={book} tab={tab} />
    </Page>
  );
}
