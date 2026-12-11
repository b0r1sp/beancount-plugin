// Catalog pages "Buchungen", "Details" and "Regeln": ListPage (PT-10) with demo data. A row of
// "Buchungen" opens its details in DetailFlyout (PT-8); the hash keeps the open row:
// "#buchungen/b-60". "#details" opens the newest transaction.
// EUI pages (read December 2026, CR-15, IM-1): components/templates/page-template/,
// components/forms/selection/button-group/ (EuiButtonGroup with legend and idSelected).
// Under the list, the catalog has a control for the state of the demo data: with data, without
// data (empty state ST-1) and loading (skeleton ST-4). The real plugin has no such control.
import { useCallback, useMemo, useState } from 'react';
import { EuiButtonGroup, EuiPageTemplate, EuiTitle, EuiSpacer } from '@elastic/eui';
import { formatCount } from '../format';
import { findItemLink } from '../list/columns';
import { ListPage } from '../list/ListPage';
import type { ListPageProps } from '../list/ListPage';
import type { ActionResult, ListConfig } from '../list/types';
import { buchungenConfig, demoBuchungen, type Buchung } from '../demo/buchungen';
import { regelnConfig, demoRegeln, type Regel } from '../demo/regeln';
import type { DemoStore } from '../demo/store';
import { BuchungDetails } from './BuchungDetails';

export type DemoState = 'data' | 'empty' | 'loading';

const STATE_OPTIONS: Array<{ id: DemoState; label: string }> = [
  { id: 'data', label: 'Mit Demodaten' },
  { id: 'empty', label: 'Ohne Daten' },
  { id: 'loading', label: 'Wird geladen' },
];

export function DemoStateControl({ state, onChange }: { state: DemoState; onChange: (state: DemoState) => void }) {
  return (
    <EuiPageTemplate.Section color="subdued">
      <EuiTitle size="xxs">
        <h2>Zustand im Katalog</h2>
      </EuiTitle>
      <EuiSpacer size="s" />
      <EuiButtonGroup
        legend="Zustand im Katalog"
        options={STATE_OPTIONS}
        idSelected={state}
        onChange={(id) => onChange(id as DemoState)}
      />
    </EuiPageTemplate.Section>
  );
}

function useDemoList<T>(load: () => T[]) {
  const [items, setItems] = useState<T[]>(load);
  const [state, setState] = useState<DemoState>('data');
  const changeState = (next: DemoState) => {
    setState(next);
    setItems(next === 'empty' ? [] : load());
  };
  const store: DemoStore<T> = { items, setItems };
  return { items, store, state, changeState };
}

function DemoListPage<T extends object>({
  config,
  items,
  state,
  changeState,
  ...details
}: {
  config: ListConfig<T>;
  items: T[];
  state: DemoState;
  changeState: (state: DemoState) => void;
} & Pick<ListPageProps<T>, 'onOpenItem' | 'openItemId' | 'renderDetails'>) {
  return (
    <>
      <ListPage config={config} items={state === 'loading' ? [] : items} isLoading={state === 'loading'} {...details} />
      <DemoStateControl state={state} onChange={changeState} />
    </>
  );
}

/** Write the open row into the hash, so that a reload shows the same details. No new history entry. */
function replaceHash(hash: string) {
  window.history.replaceState(null, '', hash);
}

export const BUCHUNGEN_HASH = '#buchungen';
export const DETAILS_HASH = '#details';

export function BuchungenPage({ subPath, pageHash = BUCHUNGEN_HASH }: { subPath?: string; pageHash?: string }) {
  const { items, store, state, changeState } = useDemoList<Buchung>(demoBuchungen);
  const regeln = useMemo(demoRegeln, []);
  // "#details" without a row opens the newest transaction.
  const [openId, setOpenId] = useState<string | undefined>(() =>
    subPath ?? (pageHash === DETAILS_HASH ? newestId(items) : undefined),
  );
  // The demo import loads the demo data again.
  const onImport = (): ActionResult => {
    const loaded = demoBuchungen();
    changeState('data');
    return { message: `${formatCount(loaded.length)} Buchungen importiert` };
  };
  const config = useMemo(() => buchungenConfig(store, onImport), [items]); // The actions read the current items.

  const openItem = useCallback(
    (item: Buchung) => {
      setOpenId(item.id);
      replaceHash(`${pageHash}/${item.id}`);
    },
    [pageHash],
  );
  const close = useCallback(() => {
    setOpenId(undefined);
    replaceHash(pageHash);
  }, [pageHash]);
  const open = openId && state === 'data' ? items.find((item) => item.id === openId) : undefined;

  return (
    <DemoListPage
      config={config}
      items={items}
      state={state}
      changeState={changeState}
      onOpenItem={openItem}
      openItemId={open?.id}
      renderDetails={(onResult) =>
        open && (
          <BuchungDetails
            buchung={open}
            buchungen={items}
            regeln={regeln}
            onClose={close}
            onResult={onResult}
            returnFocusTo={() => findItemLink(open.id)}
          />
        )
      }
    />
  );
}

/** The id of the newest transaction (PG-9). */
function newestId(items: Buchung[]): string | undefined {
  return [...items].sort((a, b) => b.date.localeCompare(a.date))[0]?.id;
}

export function DetailsPage({ subPath }: { subPath?: string }) {
  return <BuchungenPage subPath={subPath} pageHash={DETAILS_HASH} />;
}

export function RegelnPage() {
  const { items, store, state, changeState } = useDemoList<Regel>(demoRegeln);
  const config = useMemo(() => regelnConfig(store), [items]); // The actions read the current items.
  return <DemoListPage config={config} items={items} state={state} changeState={changeState} />;
}
