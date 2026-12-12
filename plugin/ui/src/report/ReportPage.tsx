// Page "Bericht" (PT-1) of the app "Haushaltsbuch": the warning for a low balance under the page
// header, the chart of the selected tab in panel 1, the tabs in panel 2. Put it into AppFrame
// (PT-11) as a child.
// EUI pages (read December 2026, CR-15, IM-1): components/templates/page-template/ (a fully empty
// page uses EuiPageTemplate.EmptyPrompt without a page header), components/layout/page-header/
// (pageTitle, description, rightSideItems: the first item is at the right end),
// components/containers/tabs/ (EuiTab with href for primary page content; the selected tab follows
// the URL hash), components/display/badge/ (default color), components/display/callout/ (always a
// title; title and text, the text can hold an EuiLink; the default icon of the color; the warning
// color for something that needs attention but stopped nothing; stack a warning before an info
// callout), components/navigation/link/, components/display/empty-prompt/,
// components/display/skeleton/ (EuiSkeletonRectangle with isLoading and contentAriaLabel),
// components/forms/selection/basic-select/ (EuiSelect in EuiFormRow with a label),
// components/containers/panel/; see src/chart/TimeChart.tsx for the chart.
// Rules: AP-1, B-1, B-3 and B-5a (no metric row: the chart that answers the primary goal is first),
// PG-1 (title and a description of one sentence), PG-2 (breadcrumbs in AppFrame), PG-3 (tabs of
// size "m", the tab in the hash "#bericht/<tab>"; the tab "Prognose" also keeps its view and its
// horizon: "#bericht/prognose/<view>/<months>"), FL-8 (the year in the page header, a select only
// for more years, the selected year in the hash; the horizon of the forecast in the chart panel,
// exception Q7 of spec #73), E-20, T-2, CR-2 and A-4 (warning callout on each tab when the expected
// balance goes below zero: fact, cause, recommendation and one link of verb and noun), CR-10 and ST-1 to ST-4 (empty states without a
// button: the action is only in the chat; a skeleton with a label while the data loads), HS-7 and
// CR-13 (the badge "Testbuch" has the default color, not a severity color), D-32 (the chart is the
// main content: its title is a heading of level 2), T-1 (info callout), F-8, F-10 and F-13 (each
// value through format.ts), V-11 and the glossary (target group "Private").
import { useEffect, useMemo, useState } from 'react';
import {
  EuiBadge,
  EuiCallOut,
  EuiContext,
  EuiEmptyPrompt,
  EuiFormRow,
  EuiLink,
  EuiPageTemplate,
  EuiPanel,
  EuiSelect,
  EuiSkeletonRectangle,
  EuiSpacer,
  EuiTab,
  EuiTabs,
} from '@elastic/eui';
import { TimeChart } from '../chart/TimeChart';
import { formatLongDate, formatWholeAmount } from '../format';
import { euiI18nMapping } from '../i18n';
import { balanceChartConfig, balanceWarning } from './balanceChart';
import { dailyBalance, DEFAULT_HORIZON, hasForecast, HORIZONS, upcomingPayments, variableBudget, type Horizon } from './forecast';
import { DEFAULT_FORECAST_VIEW, FORECAST_VIEWS, ForecastTab, HorizonControl, type ForecastViewId } from './ForecastTab';
import { loadReportData } from './loadBook';
import { bookedUntil, categoryRows, hasBooked, hasBudget, hasTransactions, monthTotals } from './model';
import { monthChartConfig } from './monthChart';
import type { Book, CategoryKind, ReportData } from './types';

export const REPORT_HASH = '#bericht';

/**
 * The tabs of the page, in their order. A tab with a `kind` shows the chart of the months of this
 * kind. Ticket #78 of spec #73 adds the tab "Unterschiede".
 */
const TABS = [
  { id: 'ausgaben', label: 'Ausgaben', kind: 'expense' },
  { id: 'einnahmen', label: 'Einnahmen', kind: 'income' },
  { id: 'prognose', label: 'Prognose', kind: undefined },
] as const satisfies ReadonlyArray<{ id: string; label: string; kind: CategoryKind | undefined }>;

export type ReportTabId = (typeof TABS)[number]['id'];

/** The tab of the balance forecast. */
export const FORECAST_TAB: ReportTabId = 'prognose';

/** The view and the horizon of the tab "Prognose" (PG-3). */
export interface ForecastState {
  view: ForecastViewId;
  months: Horizon;
}

/** The empty state of a tab without a booked amount (ST-1, ST-2: the action is only in the chat). */
const NO_BOOKED = {
  expense: {
    title: 'Noch keine Ausgaben',
    body: 'Der Bericht zeigt Ausgaben, sobald eine Buchung auf eine Ausgaben-Kategorie geht.',
  },
  income: {
    title: 'Noch keine Einnahmen',
    body: 'Der Bericht zeigt Einnahmen, sobald eine Buchung auf eine Einnahmen-Kategorie geht.',
  },
} as const;

// "Bericht wird geladen": the skeleton label of src/i18n.ts is for a plural ("Buchungen werden
// geladen"), so the page sets the singular form for its skeleton.
const SKELETON_MAPPING = {
  ...euiI18nMapping,
  'euiSkeletonLoading.loadingAriaText': '{contentAriaLabel} wird geladen',
  'euiSkeletonLoading.loadedAriaText': '{contentAriaLabel} geladen',
};

/**
 * "einnahmen?jahr=2025" → the tab "einnahmen" and the year 2025. An unknown tab gives "ausgaben".
 * "prognose/variabel/3" → the tab "prognose", the view "variabel" and the horizon of 3 months. An
 * unknown view gives "zahlungen", an unknown horizon gives 6 months.
 */
export function parseReportPath(subPath?: string): { tab: ReportTabId; year?: number } & ForecastState {
  const [path, query = ''] = (subPath ?? '').split('?');
  const [tabPart, viewPart, monthsPart] = path.split('/');
  const tab = TABS.find((item) => item.id === tabPart)?.id ?? TABS[0].id;
  const year = Number(new URLSearchParams(query).get('jahr'));
  const isForecast = tab === FORECAST_TAB;
  return {
    tab,
    year: Number.isInteger(year) && year > 0 ? year : undefined,
    view: (isForecast && FORECAST_VIEWS.find((item) => item.id === viewPart)?.id) || DEFAULT_FORECAST_VIEW,
    months: (isForecast && HORIZONS.find((value) => String(value) === monthsPart)) || DEFAULT_HORIZON,
  };
}

/** The hash of a tab. The newest year is the default and has no part in the hash (PG-3, FL-8). */
export function reportHash(tab: ReportTabId, year?: number): string {
  return `${REPORT_HASH}/${tab}${year === undefined ? '' : `?jahr=${year}`}`;
}

/** The hash of the tab "Prognose" with its view and its horizon: "#bericht/prognose/zahlungen/6" (PG-3). */
export function forecastHash({ view, months }: ForecastState, year?: number): string {
  return `${REPORT_HASH}/${FORECAST_TAB}/${view}/${months}${year === undefined ? '' : `?jahr=${year}`}`;
}

export interface ReportPageProps {
  /** The part of the hash after "#bericht/": the tab and the year. */
  subPath?: string;
  /** Loads the books. Default: the data loader of the app. */
  load?: () => Promise<ReportData>;
  /**
   * Called with the new hash when the user selects a year, a view of the forecast or a horizon.
   * Default: it sets `location.hash`.
   */
  onNavigate?: (hash: string) => void;
}

export function ReportPage({
  subPath,
  load = loadReportData,
  onNavigate = (hash) => {
    window.location.hash = hash;
  },
}: ReportPageProps) {
  const [data, setData] = useState<ReportData | null>(null);
  useEffect(() => {
    let current = true;
    void load().then((loaded) => {
      if (current) setData(loaded);
    });
    return () => {
      current = false;
    };
  }, [load]);

  if (!data) {
    return (
      <>
        <EuiPageTemplate.Header pageTitle="Bericht" />
        <EuiPageTemplate.Section>
          <EuiContext i18n={{ mapping: SKELETON_MAPPING }}>
            <EuiSkeletonRectangle isLoading contentAriaLabel="Bericht" width="100%" height={320} borderRadius="m" />
          </EuiContext>
        </EuiPageTemplate.Section>
      </>
    );
  }

  // The newest year is first in the select and is the default.
  const books = [...data.books].sort((a, b) => b.year - a.year);
  const { tab, year, view, months } = parseReportPath(subPath);
  const book = books.find((item) => item.year === year) ?? books[0];

  // ST-3: the whole page is empty, so the empty state replaces the page header and the content.
  if (!book || !books.some(hasTransactions)) {
    return (
      <EuiPageTemplate.EmptyPrompt
        title={<h2>Noch keine Buchungen</h2>}
        body={<p>Importiere im Chat einen Kontoauszug. Dann zeigt der Bericht deine Ausgaben und Einnahmen.</p>}
      />
    );
  }

  const newestYear = books[0].year;
  const yearPart = (ofYear: number) => (ofYear === newestYear ? undefined : ofYear);
  const hashOf = (tabId: ReportTabId, ofYear: number = book.year) => reportHash(tabId, yearPart(ofYear));
  const forecastHashOf = (state: ForecastState, ofYear: number = book.year) => forecastHash(state, yearPart(ofYear));
  // A change of the year keeps the tab, and on the tab "Prognose" its view and its horizon.
  const hashOfYear = (ofYear: number) =>
    tab === FORECAST_TAB ? forecastHashOf({ view, months }, ofYear) : hashOf(tab, ofYear);

  // The first item of rightSideItems is at the right end (page-header page).
  const rightSideItems = [
    ...(books.length > 1
      ? [
          <EuiFormRow key="year" label="Jahr" display="columnCompressed">
            <EuiSelect
              compressed
              options={books.map((item) => ({ value: String(item.year), text: String(item.year) }))}
              value={String(book.year)}
              onChange={(event) => onNavigate(hashOfYear(Number(event.target.value)))}
            />
          </EuiFormRow>,
        ]
      : []),
    ...(data.isDemo ? [<EuiBadge key="demo">Testbuch</EuiBadge>] : []),
  ];

  return (
    <>
      <EuiPageTemplate.Header
        pageTitle={`Bericht ${book.year}`}
        description={`Buchungen bis ${formatLongDate(bookedUntil(book))}.`}
        rightSideItems={rightSideItems}
      />
      <EuiPageTemplate.Section>
        <ReportContent
          book={book}
          tab={tab}
          forecast={{ view, months }}
          tabHref={hashOf}
          forecastHref={forecastHashOf}
          onNavigate={onNavigate}
        />
      </EuiPageTemplate.Section>
    </>
  );
}

function ReportContent({
  book,
  tab,
  forecast: selected,
  tabHref,
  forecastHref,
  onNavigate,
}: {
  book: Book;
  tab: ReportTabId;
  /** The view and the horizon of the hash. They apply only on the tab "Prognose". */
  forecast: ForecastState;
  tabHref: (tab: ReportTabId) => string;
  forecastHref: (state: ForecastState) => string;
  onNavigate: (hash: string) => void;
}) {
  const isForecast = tab === FORECAST_TAB;
  // The other tabs keep the last view and horizon of the tab "Prognose": the warning and the link
  // of the tab use them.
  const [remembered, setRemembered] = useState(selected);
  useEffect(() => {
    if (isForecast) setRemembered({ view: selected.view, months: selected.months });
  }, [isForecast, selected.view, selected.months]);
  const forecast = isForecast ? selected : remembered;

  const kind: CategoryKind = TABS.find((item) => item.id === tab)?.kind ?? 'expense';
  // The callout is about the book. The chart shows a budget only when the rows of its tab have one.
  const withBudget = useMemo(() => hasBudget(book), [book]);
  const rows = useMemo(() => categoryRows(book, kind), [book, kind]);
  const monthChart = useMemo(() => {
    if (!hasBooked(rows)) return null;
    const tabHasBudget = rows.some((row) => row.budget > 0);
    return monthChartConfig(kind, book.year, monthTotals(rows), tabHasBudget);
  }, [rows, kind, book.year]);

  // The forecast of the horizon: the warning shows on each tab (B-3, E-20).
  const days = useMemo(() => dailyBalance(book, forecast.months), [book, forecast.months]);
  const payments = useMemo(() => upcomingPayments(book, forecast.months), [book, forecast.months]);
  const variable = useMemo(() => variableBudget(book, forecast.months), [book, forecast.months]);
  const warning = useMemo(() => balanceWarning(days, payments), [days, payments]);
  const balanceChart = useMemo(
    () => (isForecast ? balanceChartConfig(book, forecast.months, days) : null),
    [isForecast, book, forecast.months, days],
  );

  return (
    <>
      {warning && (
        <>
          {/* E-20: the warning color and its default icon, the warning icon. Not the danger color. */}
          <EuiCallOut
            color="warning"
            title={warning.title}
            text={
              <p>
                {warning.body}{' '}
                <EuiLink href={forecastHref({ view: DEFAULT_FORECAST_VIEW, months: forecast.months })}>
                  Kommende Zahlungen ansehen
                </EuiLink>
              </p>
            }
          />
          <EuiSpacer size="l" />
        </>
      )}
      {!withBudget && (
        <>
          <EuiCallOut
            title="Noch kein Budget"
            text={`Lege im Chat ein Budget an, zum Beispiel „Budget für Lebensmittel: ${formatWholeAmount(
              400,
            )} im Monat“. Dann zeigt der Bericht den Unterschied zum Budget.`}
          />
          <EuiSpacer size="l" />
        </>
      )}
      {balanceChart ? (
        <TimeChart
          {...balanceChart}
          titleLevel={2}
          control={
            hasForecast(book) ? (
              <HorizonControl
                months={forecast.months}
                onChange={(months) => onNavigate(forecastHref({ view: forecast.view, months }))}
              />
            ) : undefined
          }
        />
      ) : monthChart ? (
        <TimeChart {...monthChart} titleLevel={2} />
      ) : (
        <EuiPanel hasBorder>
          <EuiEmptyPrompt
            hasBorder={false}
            title={<h2>{NO_BOOKED[kind].title}</h2>}
            body={<p>{NO_BOOKED[kind].body}</p>}
          />
        </EuiPanel>
      )}
      <EuiSpacer size="l" />
      <EuiPanel hasBorder>
        <EuiTabs size="m" bottomBorder={isForecast}>
          {TABS.map((item) => (
            <EuiTab
              key={item.id}
              href={item.id === FORECAST_TAB ? forecastHref(forecast) : tabHref(item.id)}
              isSelected={item.id === tab}
            >
              {item.label}
            </EuiTab>
          ))}
        </EuiTabs>
        {isForecast && (
          <>
            <EuiSpacer size="m" />
            <ForecastTab
              book={book}
              view={forecast.view}
              months={forecast.months}
              payments={payments}
              variable={variable}
              onViewChange={(view) => onNavigate(forecastHref({ view, months: forecast.months }))}
            />
          </>
        )}
      </EuiPanel>
    </>
  );
}
