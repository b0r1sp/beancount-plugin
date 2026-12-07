import { useEffect } from 'react';
import { book, isDemo } from './data';
import { AppShell } from './layout/AppShell';
import type { Crumb } from './layout/Header';
import { Page } from './layout/Page';
import { KitchenSink } from './pages/KitchenSink';
import { ReportPage } from './pages/ReportPage';
import { tabOf } from './report/Report';
import { pageOf, useHash } from './router';

const TAB_NAMES = { ausgaben: 'Ausgaben', einnahmen: 'Einnahmen', abweichungen: 'Abweichungen', prognose: 'Prognose' };

export function App() {
  const hash = useHash();
  const page = pageOf(hash);
  // A new page starts at the top; switching tabs keeps the position.
  // Block body: Chrome's scrollTo returns a Promise, and an effect must not
  // return anything but a clean-up function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  if (page === 'kitchen-sink') {
    const crumbs: Crumb[] = [{ text: 'Beancount', hash: 'ausgaben' }, { text: 'Komponenten' }];
    return (
      <AppShell crumbs={crumbs}>
        <Page title="Kitchen Sink" description="Alle Bausteine aus findesk an einem Ort, mit Inhalten aus dem Buch.">
          <KitchenSink book={book} />
        </Page>
      </AppShell>
    );
  }

  const tab = tabOf(hash);
  const crumbs: Crumb[] = [{ text: 'Beancount', hash: 'ausgaben' }, { text: 'Bericht', hash: 'ausgaben' }, { text: TAB_NAMES[tab] }];
  return (
    <AppShell crumbs={crumbs}>
      <ReportPage book={book} isDemo={isDemo} tab={tab} />
    </AppShell>
  );
}
