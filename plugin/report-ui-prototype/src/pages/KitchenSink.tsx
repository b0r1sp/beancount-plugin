// Every pattern of docs/ui-standard.md, once, with Beancount content.
// A catalogue to pick from: not every pattern belongs in the report (the
// report has no key-figure tiles, for example).

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Chart, LayoutDirection, Metric, Settings, type MetricDatum } from '@elastic/charts';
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
  EuiFlyoutFooter,
  EuiFlyoutHeader,
  EuiFieldText,
  EuiForm,
  EuiFormRow,
  EuiGlobalToastList,
  EuiHealth,
  EuiIcon,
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
  EuiText,
  EuiTextArea,
  EuiTitle,
  useEuiTheme,
  type Criteria,
  type EuiBasicTableColumn,
  type EuiCommentProps,
  type EuiTableSelectionType,
  type SearchFilterConfig,
} from '@elastic/eui';
import type { Book } from '../data';
import { money2Signed, dayMonth } from '../format';
import { baseTheme } from '../chartTheme';
import { LevelBadge, type Level } from '../status';
import { Concept, Definition } from '../help';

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

// Severity levels (standard HS-1 to HS-3) and labels in sentence case.
const STATUS: Record<Status, { level: Level; label: string }> = {
  gebucht: { level: 'success', label: 'Gebucht' },
  'zu prüfen': { level: 'warning', label: 'Zu prüfen' },
  neu: { level: 'neutral', label: 'Neu' },
};

// ---------------------------------------------------------------------------
// Section frame

const SECTIONS = [
  ['header', 'Seitenkopf'],
  ['stats', 'Kennzahlen'],
  ['table', 'Suche und Tabelle'],
  ['status', 'Status'],
  ['callouts', 'Hinweise'],
  ['empty', 'Leerer Zustand'],
  ['help', 'Hilfe'],
  ['form', 'Formular mit Prüfung'],
  ['errors', 'Fehlermeldungen'],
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
        title="Kennzahlen"
        use="Ein Wert je Kachel: Titel und Untertitel oben links, Icon oben rechts, Wert unten rechts. Höchstens eine Zusatzgrafik: Fortschrittsbalken oder Verlauf. Im Bericht nicht verwenden, dort gilt: keine Kennzahl-Kacheln."
      >
        <Metrics items={items} />
      </Section>

      <Section id="table" title="Suche und Tabelle" use="Suchfeld mit Filtern, Anzahl über der Tabelle, Sammelaktion erst nach einer Auswahl, 25 Zeilen je Seite. Für Buchungen, Regeln und Konten.">
        <BookingTable items={items} />
      </Section>

      <Section id="status" title="Status" use="Sechs Stufen mit festen Farben: unbekannt, gut, neutral, Warnung, Risiko, Gefahr. Die Wörter passen sich dem Kontext an, die Farben nicht.">
        <StatusLevels />
      </Section>

      <Section id="callouts" title="Hinweise" use="Für Zustände, die man nicht übersehen soll. Der Titel nennt das Problem oder das Ergebnis, ohne Punkt. Der Text nennt Ursache und nächsten Schritt.">
        <EuiCallOut size="s" color="success" iconType="check" title="42 Buchungen importiert und zugeordnet" />
        <EuiSpacer size="s" />
        <EuiCallOut size="s" color="warning" iconType="warning" title="Kontostand sinkt im April auf −1.421 €">
          <p>Der tiefste Stand ist am 26. April. Der Überziehungsrahmen ist −3.000 €. Prüfe, ob du eine große Zahlung verschieben kannst.</p>
        </EuiCallOut>
        <EuiSpacer size="s" />
        <EuiCallOut size="s" color="danger" iconType="warning" title="Saldo des Girokontos stimmt am 31. Oktober nicht">
          <p>Die Buchungen ergeben 12,40 € mehr als der Kontoauszug. Prüfe die Buchungen vom Oktober und ergänze die fehlende Buchung.</p>
        </EuiCallOut>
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

      <Section id="help" title="Hilfe" use="Kurze Definition im Tooltip hinter einem Fragezeichen. Erklärung mit Titel im Popover hinter einem Info-Icon. Lange Hilfe im Seitenpanel neben der Arbeit.">
        <HelpDemo />
      </Section>

      <Section id="form" title="Formular mit Prüfung" use="Alle Felder sind Pflicht, außer „(optional)“. Fehler stehen oben als Liste mit Links und direkt unter jedem Feld. Speichern ist der gefüllte Button rechts außen.">
        <RuleForm />
      </Section>

      <Section id="errors" title="Fehlermeldungen" use="Fehlerbanner, wenn die Seite noch erscheint. Toast für einen Fehler an anderer Stelle. Fehlerseite, wenn die Seite nicht erscheinen kann.">
        <ErrorDemos />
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

const iconOf = (type: string) =>
  function MetricIcon({ width, height, color }: { width: number; height: number; color: string }) {
    return <EuiIcon type={type} color={color} style={{ width, height }} />;
  };

function Metrics({ items }: { items: Booking[] }) {
  const { euiTheme } = useEuiTheme();
  const count = (st: Status) => items.filter((b) => b.status === st).length;
  // White tiles. The progress bar takes the primary color. A trend tile is light blue, its area
  // darker blue: the chart library colors the whole trend tile.
  const plain = { color: euiTheme.colors.emptyShade };
  const progress = { color: euiTheme.colors.primary, background: euiTheme.colors.emptyShade };
  const trend = { color: euiTheme.colors.backgroundLightPrimary };
  const data: (MetricDatum | undefined)[][] = [
    [
      { ...plain, title: 'Neue Buchungen', subtitle: 'Letzter Import', value: count('neu'), valueFormatter: String, icon: iconOf('upload') },
      {
        ...plain,
        title: 'Zu prüfen',
        subtitle: 'Ohne passende Regel',
        value: count('zu prüfen'),
        valueFormatter: String,
        icon: iconOf('warning'),
        extra: <span>von <b>{items.length}</b> Buchungen</span>,
      },
      {
        ...progress,
        title: 'Automatisch zugeordnet',
        subtitle: 'Anteil der Buchungen mit Regel',
        value: 88.6,
        valueFormatter: (v: number) => `${v.toLocaleString('de-AT')} %`,
        domainMax: 100,
        progressBarDirection: LayoutDirection.Horizontal,
        icon: iconOf('filter'),
      },
      {
        ...trend,
        title: 'Kontostand',
        subtitle: 'Girokonto, letzte 30 Tage',
        value: 4669,
        valueFormatter: (v: number) => `${v.toLocaleString('de-AT')} €`,
        trend: Array.from({ length: 30 }, (_, i) => ({ x: i, y: 5200 - i * 25 + ((i * 37) % 300) })),
        trendShape: 'area',
        icon: iconOf('money'),
      },
    ],
  ];
  return (
    <EuiPanel hasBorder paddingSize="s">
      <Chart size={{ height: 150 }}>
        <Settings baseTheme={baseTheme} locale="de-AT" ariaLabel="Kennzahlen zum Import" />
        <Metric id="ks-metrics" data={data} />
      </Chart>
    </EuiPanel>
  );
}

function StatusLevels() {
  const levels: [Level, string, string][] = [
    ['unknown', 'Unbekannt', 'Kein Wert, keine Bewertung'],
    ['success', 'Gut', 'Gebucht, bezahlt, im Plan'],
    ['neutral', 'Neutral', 'Neu, geplant'],
    ['warning', 'Warnung', 'Zu prüfen, fällig, knapp'],
    ['risk', 'Risiko', 'Über Plan'],
    ['danger', 'Gefahr', 'Überfällig, unter dem Überziehungsrahmen'],
  ];
  const { euiTheme } = useEuiTheme();
  return (
    <>
      <EuiFlexGroup gutterSize="s" wrap responsive={false} alignItems="center">
        {levels.map(([level, name]) => (
          <EuiFlexItem grow={false} key={level}><LevelBadge level={level}>{name}</LevelBadge></EuiFlexItem>
        ))}
        <EuiFlexItem grow={false}><EuiBadge color="hollow" iconType="tag">urlaub-2026</EuiBadge></EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      <EuiFlexGroup gutterSize="l" wrap responsive={false}>
        {levels.map(([level, , use]) => (
          <EuiFlexItem grow={false} key={level}><EuiHealth color={euiTheme.colors.severity[level]}>{use}</EuiHealth></EuiFlexItem>
        ))}
      </EuiFlexGroup>
    </>
  );
}

function BookingTable({ items }: { items: Booking[] }) {
  const [selected, setSelected] = useState<Booking[]>([]);
  const [shown, setShown] = useState(items.length);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  const selection: EuiTableSelectionType<Booking> = {
    selectable: (b) => b.status !== 'gebucht',
    selectableMessage: (ok) => (ok ? 'Auswählen' : 'Schon gebucht'),
    onSelectionChange: setSelected,
  };

  const columns: EuiBasicTableColumn<Booking>[] = [
    { field: 'date', name: 'Datum', sortable: true, render: (d: string) => dayMonth(d), width: '80px' },
    { field: 'payee', name: 'Zahlungspartner', sortable: true },
    { field: 'category', name: 'Kategorie', sortable: true },
    { field: 'rule', name: 'Regel', nameTooltip: { content: 'Die Regel, die die Kategorie gesetzt hat.' } },
    {
      field: 'status',
      name: 'Status',
      sortable: true,
      render: (s: Status) => <LevelBadge level={STATUS[s].level}>{STATUS[s].label}</LevelBadge>,
    },
    {
      field: 'amount',
      name: 'Betrag',
      sortable: true,
      align: 'right',
      render: (v: number) => <EuiText size="s" color={v > 0 ? 'success' : undefined}>{money2Signed(v)}</EuiText>,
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
      options: (['neu', 'zu prüfen', 'gebucht'] as Status[]).map((s) => ({ value: s, name: STATUS[s].label })),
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
      <EuiInMemoryTable<Booking>
        childrenBetween={
          // Count when nothing is selected; the selection button only after a selection (standard TB-2 to TB-4).
          selected.length ? (
            <BulkActions count={selected.length} />
          ) : (
            <EuiText size="xs">
              {shown ? `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, shown)}` : '0'} von {shown}
            </EuiText>
          )
        }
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
            setPageIndex(0);
            return true;
          },
        }}
        sorting={{ sort: { field: 'date', direction: 'desc' } }}
        pagination={{ pageIndex, pageSize, pageSizeOptions: [10, 25, 50, 100] }}
        onTableChange={({ page }: Criteria<Booking>) => {
          if (page) {
            setPageIndex(page.index);
            setPageSize(page.size);
          }
        }}
        compressed
      />
    </EuiPanel>
  );
}

function BulkActions({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  return (
    <EuiPopover
      button={
        <EuiButton size="s" color="primary" iconType="chevronSingleDown" iconSide="right" onClick={() => setOpen(!open)}>
          {count} ausgewählt
        </EuiButton>
      }
      isOpen={open}
      closePopover={() => setOpen(false)}
      panelPaddingSize="none"
    >
      <EuiListGroup
        listItems={[
          { label: 'Als geprüft markieren', iconType: 'check', onClick: () => setOpen(false) },
          { label: 'Regel vorschlagen', iconType: 'filter', onClick: () => setOpen(false) },
        ]}
      />
    </EuiPopover>
  );
}

function HelpDemo() {
  const [open, setOpen] = useState(false);
  return (
    <EuiPanel hasBorder>
      <EuiFlexGroup gutterSize="xs" alignItems="center" responsive={false}>
        <EuiFlexItem grow={false}><EuiTitle size="xs"><h3>Hochrechnung</h3></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <Definition label="Hochrechnung" text="Die Hochrechnung ist der erwartete Betrag für das ganze Jahr: Ist der vergangenen Monate plus Plan der restlichen Monate." />
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      <EuiFlexGroup gutterSize="xs" alignItems="center" responsive={false}>
        <EuiFlexItem grow={false}><EuiText size="s"><b>Plan aus dem Vorjahr übernehmen</b></EuiText></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <Concept title="Wann verwende ich das?">
            <p>Verwende es, wenn du noch keinen Plan für das Jahr hast. Der Plan jeder Kategorie wird dann der Monatsdurchschnitt des Vorjahres.</p>
            <p>Einmalige Zahlungen des Vorjahres erhöhen diesen Durchschnitt. Prüfe den Plan danach.</p>
          </Concept>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiText size="xs" color="subdued">
        <p>Der Plan ersetzt <b>alle bestehenden Planwerte</b> des Jahres.</p>
      </EuiText>
      <EuiSpacer size="m" />
      <EuiButtonEmpty iconType="documentation" size="s" onClick={() => setOpen(true)}>So funktionieren Regeln</EuiButtonEmpty>
      {open && (
        <EuiFlyout type="push" size="s" onClose={() => setOpen(false)} aria-labelledby="ks-help-title">
          <EuiFlyoutHeader hasBorder>
            <EuiTitle size="s"><h2 id="ks-help-title">Buchungen mit Regeln zuordnen</h2></EuiTitle>
          </EuiFlyoutHeader>
          <EuiFlyoutBody>
            <EuiText size="s">
              <p>Eine Regel ordnet eine Buchung beim Import einer Kategorie zu. Sie prüft den Zahlungspartner und den Verwendungszweck.</p>
              <h3>Reihenfolge</h3>
              <p>Die erste passende Regel gilt. Ordne genaue Regeln vor allgemeine Regeln.</p>
              <h3>Beispiel</h3>
              <pre><code>Zahlungspartner enthält „Supermarkt“ → Lebensmittel</code></pre>
            </EuiText>
          </EuiFlyoutBody>
          <EuiFlyoutFooter>
            <EuiButtonEmpty onClick={() => setOpen(false)}>Schließen</EuiButtonEmpty>
          </EuiFlyoutFooter>
        </EuiFlyout>
      )}
    </EuiPanel>
  );
}

function RuleForm() {
  const [payee, setPayee] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [checked, setChecked] = useState(false);
  // Validate after cleaning the input (standard P-6, P-7).
  const errors: { id: string; text: string }[] = [];
  if (!payee.trim()) errors.push({ id: 'ks-rule-payee', text: 'Der Zahlungspartner darf nicht leer sein' });
  if (!category.trim()) errors.push({ id: 'ks-rule-category', text: 'Die Kategorie darf nicht leer sein' });
  else if (!/^(Expenses|Income|Assets|Liabilities):/.test(category.trim())) {
    errors.push({ id: 'ks-rule-category', text: 'Die Kategorie muss mit Expenses:, Income:, Assets: oder Liabilities: beginnen' });
  }
  const show = checked && errors.length > 0;
  const errorOf = (id: string) => (checked ? errors.find((e) => e.id === id)?.text : undefined);

  return (
    <EuiPanel hasBorder style={{ maxWidth: 560 }}>
      {show && (
        <>
          <EuiCallOut color="danger" iconType="warning" title="Korrigiere diese Angaben" size="s">
            <ul>
              {errors.map((e) => (
                <li key={e.id}>
                  <EuiLink onClick={() => document.getElementById(e.id)?.focus()}>{e.text}</EuiLink>
                </li>
              ))}
            </ul>
          </EuiCallOut>
          <EuiSpacer size="m" />
        </>
      )}
      <EuiForm component="form" onSubmit={(e) => { e.preventDefault(); setChecked(true); }}>
        <EuiFormRow label="Zahlungspartner" helpText="Ein Teil des Namens genügt. Beispiel: Supermarkt" isInvalid={!!errorOf('ks-rule-payee')} error={errorOf('ks-rule-payee')}>
          <EuiFieldText id="ks-rule-payee" value={payee} onChange={(e) => setPayee(e.target.value)} isInvalid={!!errorOf('ks-rule-payee')} />
        </EuiFormRow>
        <EuiFormRow label="Kategorie" isInvalid={!!errorOf('ks-rule-category')} error={errorOf('ks-rule-category')}>
          <EuiFieldText id="ks-rule-category" placeholder="Expenses:Lebensmittel" value={category} onChange={(e) => setCategory(e.target.value)} isInvalid={!!errorOf('ks-rule-category')} />
        </EuiFormRow>
        <EuiFormRow label="Notiz (optional)">
          <EuiFieldText value={note} onChange={(e) => setNote(e.target.value)} />
        </EuiFormRow>
        <EuiSpacer size="m" />
        <EuiFlexGroup justifyContent="flexEnd" gutterSize="s" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={() => { setPayee(''); setCategory(''); setNote(''); setChecked(false); }}>Abbrechen</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton type="submit" fill>Regel speichern</EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiForm>
    </EuiPanel>
  );
}

function ErrorDemos() {
  const [toasts, setToasts] = useState<{ id: string; title: string; color: 'danger'; iconType: string; text: ReactNode }[]>([]);
  return (
    <>
      <EuiCallOut color="danger" iconType="warning" title="Wir konnten den Kontoauszug nicht laden">
        <p>Die Bank hat nicht rechtzeitig geantwortet. Das ist wahrscheinlich nur vorübergehend. Warte 1 Minute und versuche es noch einmal.</p>
        <EuiButton color="danger" size="s">Noch einmal versuchen</EuiButton>
      </EuiCallOut>
      <EuiSpacer size="m" />
      <EuiButton
        size="s"
        onClick={() =>
          setToasts([
            {
              id: String(Date.now()),
              title: 'Fehler beim Abgleich mit der Bank',
              color: 'danger',
              iconType: 'warning',
              text: (
                <p>
                  Neue Buchungen kommen erst wieder, wenn der Zugang funktioniert. <EuiLink href="#kitchen-sink">Zugang zur Bank prüfen</EuiLink>
                </p>
              ),
            },
          ])
        }
      >
        Fehler-Toast zeigen
      </EuiButton>
      <EuiGlobalToastList toasts={toasts} dismissToast={() => setToasts([])} toastLifeTimeMs={8000} />
      <EuiSpacer size="m" />
      <EuiPanel hasBorder>
        <EuiEmptyPrompt
          iconType="search"
          title={<h3>Wir finden die Seite nicht</h3>}
          body={<p>Wenn du die Adresse eingegeben hast, prüfe sie. Wenn du einem Link gefolgt bist, ist der Link falsch.</p>}
          actions={[
            <EuiButton fill href="#ausgaben" key="home">Zum Bericht</EuiButton>,
            <EuiButtonEmpty iconType="chevronSingleLeft" onClick={() => window.history.back()} key="back">Zurück</EuiButtonEmpty>,
          ]}
        />
      </EuiPanel>
    </>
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
            <EuiText size="s" color="subdued">{dayMonth(item.date)} · {money2Signed(item.amount)} · <LevelBadge level={STATUS[item.status].level}>{STATUS[item.status].label}</LevelBadge></EuiText>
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
        placeholder="Beispiel: Reicht der Kontostand bis zum nächsten Gehalt?"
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
              <EuiButtonEmpty size="s" onClick={() => setText('')} isDisabled={!text}>Eingabe leeren</EuiButtonEmpty>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton size="s" fill iconType="send" iconSide="right" isDisabled={!text.trim()}>Frage senden</EuiButton>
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
