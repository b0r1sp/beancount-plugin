// Every pattern from the findesk test pages, once, with Beancount content.
// A catalogue to pick from: not every pattern belongs in the report (the
// report has no key-figure tiles, for example).

import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  EuiAvatar,
  EuiBadge,
  EuiButton,
  EuiButtonEmpty,
  EuiButtonIcon,
  EuiCallOut,
  EuiCollapsibleNavGroup,
  EuiCommentList,
  EuiEmptyPrompt,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFlyout,
  EuiFlyoutBody,
  EuiFlyoutHeader,
  EuiHealth,
  EuiIcon,
  EuiIconTip,
  EuiInMemoryTable,
  EuiKeyPadMenu,
  EuiKeyPadMenuItem,
  EuiLink,
  EuiListGroup,
  EuiPageHeader,
  EuiPanel,
  EuiPopover,
  EuiPopoverFooter,
  EuiPopoverTitle,
  EuiSearchBar,
  EuiSelect,
  EuiSpacer,
  EuiSplitPanel,
  EuiStat,
  EuiText,
  EuiTextArea,
  EuiTitle,
  type EuiBasicTableColumn,
  type EuiCommentProps,
  type EuiTableSelectionType,
  type SearchFilterConfig,
} from '@elastic/eui';
import type { Book } from '../data';
import { money2, dayMonth } from '../format';

// ---------------------------------------------------------------------------
// Data for the examples, taken from the demo book

type Status = 'gebucht' | 'zu prüfen' | 'neu';

interface Booking {
  id: string;
  date: string;
  payee: string;
  category: string;
  group: string;
  amount: number;
  status: Status;
  rule: string;
}

function bookings(book: Book): Booking[] {
  const cat = new Map(book.categories.map((c) => [c.account, c]));
  return book.transactions
    .slice(-60)
    .reverse()
    .map((t, i) => {
      const c = cat.get(t.account);
      const status: Status = i < 4 ? 'neu' : i % 7 === 3 ? 'zu prüfen' : 'gebucht';
      return {
        id: String(i),
        date: t.date,
        payee: t.payee,
        category: c?.label ?? t.account,
        group: c?.group ?? '',
        amount: (c?.kind === 'income' ? 1 : -1) * t.amount,
        status,
        rule: status === 'zu prüfen' ? '—' : `Regel ${1 + (i % 13)}`,
      };
    });
}

const STATUS_COLOR: Record<Status, string> = { gebucht: 'default', 'zu prüfen': 'warning', neu: 'primary' };

// ---------------------------------------------------------------------------
// Section frame

const SECTIONS = [
  ['header', 'Seitenkopf'],
  ['stats', 'Kennzahlenleiste'],
  ['table', 'Suche und Tabelle'],
  ['status', 'Status'],
  ['callouts', 'Hinweise'],
  ['empty', 'Leerer Zustand'],
  ['flyout', 'Seitenpanel mit Verlauf'],
  ['assistant', 'Assistent'],
  ['nav', 'Aufklappbare Navigation'],
  ['menus', 'Kachelmenü und Popover'],
] as const;

function Section({ id, title, use, children }: { id: string; title: string; use: string; children: ReactNode }) {
  return (
    <section id={`ks-${id}`} style={{ scrollMarginTop: 72 }}>
      <EuiTitle size="s"><h2>{title}</h2></EuiTitle>
      <EuiText size="s" color="subdued"><p>{use}</p></EuiText>
      <EuiSpacer size="m" />
      {children}
      <EuiSpacer size="xxl" />
    </section>
  );
}

// ---------------------------------------------------------------------------

export function KitchenSink({ book }: { book: Book }) {
  const items = useMemo(() => bookings(book), [book]);

  return (
    <>
      <EuiFlexGroup gutterSize="s" wrap responsive={false}>
        {SECTIONS.map(([id, label]) => (
          <EuiFlexItem grow={false} key={id}>
            <EuiButtonEmpty size="xs" onClick={() => document.getElementById(`ks-${id}`)?.scrollIntoView({ behavior: 'smooth' })}>
              {label}
            </EuiButtonEmpty>
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>
      <EuiSpacer size="l" />

      <Section id="header" title="Seitenkopf" use="Titel, Beschreibung und die Aktionen der Seite rechts. Jede Seite im Layout beginnt so.">
        <EuiPanel hasBorder>
          <EuiPageHeader
            pageTitle="Buchungen"
            description="Alle Buchungen des Girokontos, neueste zuerst."
            rightSideItems={[
              <EuiButton iconType="plusCircle" fill key="new">Buchung erfassen</EuiButton>,
              <EuiButton iconType="upload" color="text" key="import">Auszug importieren</EuiButton>,
            ]}
          />
        </EuiPanel>
      </Section>

      <Section
        id="stats"
        title="Kennzahlenleiste"
        use="Wenige Zahlen in einer Leiste mit Trennlinien, mit Hilfetext. Im Bericht nicht verwenden (dort gilt: keine Kennzahl-Kacheln); passend etwa für den Import."
      >
        <StatBar items={items} />
      </Section>

      <Section id="table" title="Suche und Tabelle" use="Suchfeld mit Filtern, Auswahl mit Sammelaktion, Sortierung und Seiten. Für Buchungen, Regeln und Konten.">
        <BookingTable items={items} />
      </Section>

      <Section id="status" title="Status" use="Badges für Zustände, Health-Punkte für Ampeln, hohle Badges für Tags.">
        <EuiFlexGroup gutterSize="s" wrap responsive={false} alignItems="center">
          <EuiFlexItem grow={false}><EuiBadge color="primary">neu</EuiBadge></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiBadge color="warning">zu prüfen</EuiBadge></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiBadge color="danger">überfällig</EuiBadge></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiBadge color="success">abgeglichen</EuiBadge></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiBadge color="default">gebucht</EuiBadge></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiBadge color="hollow">bezahlt</EuiBadge></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiBadge color="hollow" iconType="tag">urlaub-2026</EuiBadge></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiBadge color="accent">Prototyp</EuiBadge></EuiFlexItem>
        </EuiFlexGroup>
        <EuiSpacer size="m" />
        <EuiFlexGroup gutterSize="l" wrap responsive={false}>
          <EuiFlexItem grow={false}><EuiHealth color="success">im Plan</EuiHealth></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiHealth color="warning">knapp</EuiHealth></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiHealth color="danger">über Plan</EuiHealth></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiHealth color="subdued">kein Plan</EuiHealth></EuiFlexItem>
        </EuiFlexGroup>
      </Section>

      <Section id="callouts" title="Hinweise" use="Für Zustände, die man nicht übersehen soll: Warnung der Prognose, Prüfergebnis von bean-check, Erfolg nach dem Import.">
        <EuiCallOut size="s" color="success" iconType="check" title="Import fertig: 42 Buchungen, alle zugeordnet." />
        <EuiSpacer size="s" />
        <EuiCallOut size="s" color="warning" iconType="warning" title="Tiefster Stand −1.421 € am 26.4. – Rahmen −3.000 €" />
        <EuiSpacer size="s" />
        <EuiCallOut size="s" color="danger" iconType="error" title="bean-check: Saldo von Assets:Bank:Giro passt am 31.10. nicht (Differenz 12,40 €)" />
      </Section>

      <Section id="empty" title="Leerer Zustand" use="Wenn eine Liste noch nichts enthält: sagen, was fehlt, und den nächsten Schritt anbieten.">
        <EuiPanel hasBorder>
          <EuiEmptyPrompt
            iconType="filter"
            title={<h3>Noch keine Regeln</h3>}
            body={<p>Regeln ordnen Buchungen beim Import automatisch einer Kategorie zu.</p>}
            actions={<EuiButton fill>Erste Regel anlegen</EuiButton>}
            footer={
              <>
                <EuiTitle size="xxs"><h4>Mehr dazu?</h4></EuiTitle>
                <EuiLink href="#kitchen-sink">Wie Regeln funktionieren</EuiLink>
              </>
            }
          />
        </EuiPanel>
      </Section>

      <Section id="flyout" title="Seitenpanel mit Verlauf" use="Details zu einer Zeile, ohne die Seite zu verlassen: Herkunft, Regel, Notizen.">
        <FlyoutDemo item={items[5]} />
      </Section>

      <Section id="assistant" title="Assistent" use="Eingabe mit Schnellaktionen. Nur die Oberfläche: hier antwortet niemand.">
        <Assistant />
      </Section>

      <Section id="nav" title="Aufklappbare Navigation" use="Gruppen, die man auf- und zuklappt, etwa der Kontenplan.">
        <AccountNav book={book} />
      </Section>

      <Section id="menus" title="Kachelmenü und Popover" use="Kachelmenü für Bereiche (auch oben rechts im Kopf), Popover mit Titel und Fußzeile für kurze Auswahl.">
        <Menus />
      </Section>
    </>
  );
}

// ---------------------------------------------------------------------------

function StatBar({ items }: { items: Booking[] }) {
  const count = (s: Status) => items.filter((b) => b.status === s).length;
  return (
    <EuiSplitPanel.Outer direction="row" hasShadow={false} hasBorder>
      <EuiSplitPanel.Inner><EuiStat title={count('neu')} description="Neue Buchungen" titleSize="m" textAlign="left" /></EuiSplitPanel.Inner>
      <EuiSplitPanel.Inner><EuiStat title={count('zu prüfen')} description="Zu prüfen" titleSize="m" textAlign="left" titleColor="warning" /></EuiSplitPanel.Inner>
      <EuiSplitPanel.Inner><EuiStat title={count('gebucht')} description="Gebucht" titleSize="m" textAlign="left" /></EuiSplitPanel.Inner>
      <EuiSplitPanel.Inner>
        <EuiFlexGroup gutterSize="s" responsive={false}>
          <EuiFlexItem grow={false}><EuiStat title="88,6 %" description="Automatisch zugeordnet" titleSize="m" textAlign="left" /></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiIconTip content="Anteil der Buchungen, die eine Regel der richtigen Kategorie zugeordnet hat." position="right" /></EuiFlexItem>
        </EuiFlexGroup>
      </EuiSplitPanel.Inner>
    </EuiSplitPanel.Outer>
  );
}

function BookingTable({ items }: { items: Booking[] }) {
  const [selected, setSelected] = useState<Booking[]>([]);
  const [shown, setShown] = useState(items.length);

  const selection: EuiTableSelectionType<Booking> = {
    selectable: (b) => b.status !== 'gebucht',
    selectableMessage: (ok) => (ok ? 'Auswählen' : 'Schon gebucht'),
    onSelectionChange: setSelected,
  };

  const columns: EuiBasicTableColumn<Booking>[] = [
    { field: 'date', name: 'Datum', sortable: true, render: (d: string) => dayMonth(d), width: '80px' },
    { field: 'payee', name: 'Empfänger', sortable: true },
    { field: 'category', name: 'Kategorie', sortable: true },
    { field: 'rule', name: 'Regel', nameTooltip: { content: 'Die Regel, die die Kategorie gesetzt hat.' } },
    {
      field: 'status',
      name: 'Status',
      sortable: true,
      render: (s: Status) => <EuiBadge color={STATUS_COLOR[s]}>{s}</EuiBadge>,
    },
    {
      field: 'amount',
      name: 'Betrag',
      sortable: true,
      align: 'right',
      render: (v: number) => <EuiText size="s" color={v > 0 ? 'success' : undefined}>{money2(v)}</EuiText>,
    },
    {
      name: 'Aktionen',
      width: '80px',
      actions: [
        { name: 'Bearbeiten', description: 'Buchung bearbeiten', icon: 'pencil', type: 'icon', onClick: () => {} },
        { name: 'Notiz', description: 'Notiz hinzufügen', icon: 'comment', type: 'icon', onClick: () => {} },
      ],
    },
  ];

  const filters: SearchFilterConfig[] = [
    {
      type: 'field_value_selection',
      field: 'status',
      name: 'Status',
      multiSelect: 'or',
      options: (['neu', 'zu prüfen', 'gebucht'] as Status[]).map((s) => ({ value: s, name: s })),
    },
    {
      type: 'field_value_selection',
      field: 'group',
      name: 'Gruppe',
      multiSelect: 'or',
      options: [...new Set(items.map((b) => b.group))].map((g) => ({ value: g, name: g })),
    },
  ];

  return (
    <EuiPanel hasBorder>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiText size="s" color="subdued">{shown} von {items.length} Buchungen</EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton size="s" color="primary" isDisabled={!selected.length} iconType="check">
            {selected.length ? `${selected.length} als geprüft markieren` : 'Auswahl als geprüft markieren'}
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      <EuiInMemoryTable<Booking>
        tableCaption="Buchungen"
        items={items}
        itemId="id"
        columns={columns}
        selection={selection}
        search={{
          box: { placeholder: 'Buchungen durchsuchen', incremental: true, schema: true },
          filters,
          onChange: ({ query }) => {
            setShown(query ? EuiSearchBar.Query.execute(query, items).length : items.length);
            return true;
          },
        }}
        sorting={{ sort: { field: 'date', direction: 'desc' } }}
        pagination={{ initialPageSize: 10, pageSizeOptions: [10, 25, 50] }}
        compressed
      />
    </EuiPanel>
  );
}

function FlyoutDemo({ item }: { item: Booking }) {
  const [open, setOpen] = useState(false);
  const comments: EuiCommentProps[] = [
    {
      username: 'Import',
      event: `hat die Buchung aus dem Kontoauszug übernommen`,
      timestamp: `am ${dayMonth(item.date)}`,
      timelineAvatar: <EuiAvatar name="Import" iconType="upload" size="l" color="subdued" />,
    },
    {
      username: 'Regeln',
      event: (
        <>
          hat <EuiBadge color="hollow">{item.category}</EuiBadge> zugeordnet ({item.rule})
        </>
      ),
      timestamp: 'beim Import',
      timelineAvatar: <EuiAvatar name="Regeln" iconType="filter" size="l" color="subdued" />,
    },
    {
      username: 'Du',
      event: 'hast eine Notiz geschrieben',
      timestamp: 'gestern',
      timelineAvatar: <EuiAvatar name="Du" size="l" />,
      children: (
        <EuiText size="s">
          <p>Betrag passt zur Rechnung vom Vormonat, war nur spät abgebucht.</p>
        </EuiText>
      ),
    },
  ];

  return (
    <>
      <EuiButton iconType="tableInfo" onClick={() => setOpen(true)}>Details zu „{item.payee}“ öffnen</EuiButton>
      {open && (
        <EuiFlyout onClose={() => setOpen(false)} size="s" ownFocus aria-labelledby="ks-flyout-title">
          <EuiFlyoutHeader hasBorder>
            <EuiTitle size="s"><h2 id="ks-flyout-title">{item.payee}</h2></EuiTitle>
            <EuiSpacer size="xs" />
            <EuiText size="s" color="subdued">{dayMonth(item.date)} · {money2(item.amount)} · <EuiBadge color={STATUS_COLOR[item.status]}>{item.status}</EuiBadge></EuiText>
          </EuiFlyoutHeader>
          <EuiFlyoutBody>
            <EuiTitle size="xs"><h3>Verlauf</h3></EuiTitle>
            <EuiSpacer size="m" />
            <EuiCommentList comments={comments} aria-label="Verlauf der Buchung" />
          </EuiFlyoutBody>
        </EuiFlyout>
      )}
    </>
  );
}

const QUICK = [
  { label: 'Abweichungen erklären', text: 'Erkläre die größten Abweichungen vom Plan im November.' },
  { label: 'Regel vorschlagen', text: 'Schlage Regeln für die Buchungen vor, die noch zu prüfen sind.' },
  { label: 'Prognose prüfen', text: 'Reicht der Kontostand bis zum nächsten Gehalt?' },
  { label: 'Plan anpassen', text: 'Passe den Plan für Lebensmittel an den Durchschnitt der letzten 6 Monate an.' },
];

function Assistant() {
  const [text, setText] = useState('');
  const [scope, setScope] = useState('buch');
  const area = useRef<HTMLTextAreaElement>(null);
  return (
    <EuiPanel hasBorder>
      <EuiFlexGroup gutterSize="s" wrap responsive={false}>
        {QUICK.map((q) => (
          <EuiFlexItem grow={false} key={q.label}>
            <EuiBadge
              color="hollow"
              iconType="sparkles"
              onClick={() => {
                setText(q.text);
                area.current?.focus();
              }}
              onClickAriaLabel={`Vorlage: ${q.label}`}
            >
              {q.label}
            </EuiBadge>
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      <EuiTextArea
        inputRef={area}
        fullWidth
        rows={4}
        placeholder="Frage zum Buch stellen …"
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Frage"
      />
      <EuiSpacer size="s" />
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiSelect
            compressed
            prepend="Kontext"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            options={[
              { value: 'buch', text: 'Ganzes Buch' },
              { value: 'monat', text: 'Laufender Monat' },
              { value: 'auswahl', text: 'Auswahl in der Tabelle' },
            ]}
            aria-label="Kontext"
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s" responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiButtonEmpty size="s" onClick={() => setText('')} isDisabled={!text}>Leeren</EuiButtonEmpty>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton size="s" fill iconType="send" iconSide="right" isDisabled={!text.trim()}>Senden</EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPanel>
  );
}

const GROUP_ICON: Record<string, string> = { Einnahmen: 'download', Fixkosten: 'list', 'Sparen & Kredit': 'money', Variabel: 'chartBarVertical' };

function AccountNav({ book }: { book: Book }) {
  const groups = [...new Set(book.categories.map((c) => c.group))];
  return (
    <EuiPanel hasBorder paddingSize="none" style={{ maxWidth: 360 }}>
      {groups.map((g, i) => (
        <EuiCollapsibleNavGroup
          key={g}
          title={g}
          iconType={GROUP_ICON[g] ?? 'list'}
          isCollapsible
          initialIsOpen={i === 0}
          titleSize="xs"
          borders="horizontal"
        >
          <EuiListGroup
            listItems={book.categories
              .filter((c) => c.group === g)
              .map((c) => ({ label: c.label, title: c.account, onClick: () => {} }))}
          />
        </EuiCollapsibleNavGroup>
      ))}
    </EuiPanel>
  );
}

function Menus() {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState('Monat');
  return (
    <EuiFlexGroup gutterSize="xl" alignItems="flexStart" wrap>
      <EuiFlexItem grow={false}>
        <EuiPanel hasBorder paddingSize="s">
          <EuiKeyPadMenu style={{ width: 288 }}>
            <EuiKeyPadMenuItem label="Bericht" href="#ausgaben"><EuiIcon type="chartBarVerticalStack" size="l" /></EuiKeyPadMenuItem>
            <EuiKeyPadMenuItem label="Prognose" href="#prognose"><EuiIcon type="chartLine" size="l" /></EuiKeyPadMenuItem>
            <EuiKeyPadMenuItem label="Komponenten" href="#kitchen-sink"><EuiIcon type="grid" size="l" /></EuiKeyPadMenuItem>
            <EuiKeyPadMenuItem label="Buchungen" isDisabled betaBadgeLabel="Bald"><EuiIcon type="table" size="l" /></EuiKeyPadMenuItem>
            <EuiKeyPadMenuItem label="Regeln" isDisabled betaBadgeLabel="Bald"><EuiIcon type="filter" size="l" /></EuiKeyPadMenuItem>
            <EuiKeyPadMenuItem label="Import" isDisabled betaBadgeLabel="Bald"><EuiIcon type="upload" size="l" /></EuiKeyPadMenuItem>
          </EuiKeyPadMenu>
        </EuiPanel>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiPopover
          button={
            <EuiButton iconType="calendar" iconSide="left" onClick={() => setOpen(!open)}>
              Zeitraum: {period}
            </EuiButton>
          }
          isOpen={open}
          closePopover={() => setOpen(false)}
          panelPaddingSize="none"
        >
          <EuiPopoverTitle paddingSize="s">Zeitraum</EuiPopoverTitle>
          <EuiListGroup
            listItems={['Monat', 'Quartal', 'Jahr', 'Seit Jahresbeginn'].map((p) => ({
              label: p,
              isActive: p === period,
              onClick: () => {
                setPeriod(p);
                setOpen(false);
              },
            }))}
          />
          <EuiPopoverFooter paddingSize="s">
            <EuiButtonIcon iconType="gear" aria-label="Zeiträume verwalten" display="empty" />
          </EuiPopoverFooter>
        </EuiPopover>
      </EuiFlexItem>
    </EuiFlexGroup>
  );
}
