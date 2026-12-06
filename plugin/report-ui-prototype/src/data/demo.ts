// Made-up figures for a two-earner household with one child. No real data:
// every payee is generic and every amount comes from the generator below.

import type { Book, Category, Group, Kind, Schedule, Txn, VarianceNote } from './types';

const YEAR = 2026;
const TODAY = '2026-12-06';

// Deterministic random numbers, so the screenshots stay the same.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(2026);
const between = (lo: number, hi: number) => lo + (hi - lo) * rand();
const round2 = (x: number) => Math.round(x * 100) / 100;
const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

interface Def {
  account: string;
  label: string;
  kind: Kind;
  group: Group;
  // Recurring payment: plan follows the schedule.
  schedule?: { payee: string; amount: number; day: number; months?: number[]; jitter?: number };
  // Variable spending: plan per month, spread over several bookings.
  variable?: { plan: number[]; payees: string[]; bookings: [number, number]; spread: [number, number] };
}

const flat = (x: number) => ALL.map(() => x);
const only = (base: number, extra: Record<number, number>) => ALL.map((m) => extra[m] ?? base);

const defs: Def[] = [
  // Income
  { account: 'Income:Gehalt:Person-A', label: 'Gehalt A', kind: 'income', group: 'Einnahmen',
    schedule: { payee: 'Arbeitgeber A', amount: 3450, day: 27 } },
  { account: 'Income:Gehalt:Person-B', label: 'Gehalt B', kind: 'income', group: 'Einnahmen',
    schedule: { payee: 'Arbeitgeber B', amount: 1650, day: 28 } },
  { account: 'Income:Gehalt:Sonderzahlung', label: 'Sonderzahlungen', kind: 'income', group: 'Einnahmen',
    schedule: { payee: 'Arbeitgeber A', amount: 3000, day: 27, months: [6, 11] } },
  { account: 'Income:Familienbeihilfe', label: 'Familienbeihilfe', kind: 'income', group: 'Einnahmen',
    schedule: { payee: 'Finanzamt', amount: 330, day: 4 } },

  // Fixed costs
  { account: 'Expenses:Wohnen:Miete', label: 'Miete', kind: 'expense', group: 'Fixkosten',
    schedule: { payee: 'Hausverwaltung', amount: 1180, day: 1 } },
  { account: 'Expenses:Wohnen:Energie', label: 'Energie', kind: 'expense', group: 'Fixkosten',
    schedule: { payee: 'Energieversorger', amount: 165, day: 5 } },
  { account: 'Expenses:Wohnen:Internet-Mobil', label: 'Internet & Mobil', kind: 'expense', group: 'Fixkosten',
    schedule: { payee: 'Mobilfunkanbieter', amount: 72, day: 10, jitter: 0.06 } },
  { account: 'Expenses:Versicherungen', label: 'Versicherungen', kind: 'expense', group: 'Fixkosten',
    schedule: { payee: 'Versicherung', amount: 118, day: 1 } },
  { account: 'Expenses:Versicherungen:Haushalt', label: 'Haushaltsversicherung', kind: 'expense', group: 'Fixkosten',
    schedule: { payee: 'Versicherung', amount: 286, day: 15, months: [3] } },
  { account: 'Expenses:KFZ:Versicherung', label: 'KFZ-Versicherung', kind: 'expense', group: 'Fixkosten',
    schedule: { payee: 'KFZ-Versicherung', amount: 214, day: 1, months: [3, 6, 9, 12] } },
  { account: 'Expenses:Kinder:Betreuung', label: 'Kinderbetreuung', kind: 'expense', group: 'Fixkosten',
    schedule: { payee: 'Kindergarten', amount: 240, day: 3 } },
  { account: 'Expenses:Abos', label: 'Abos & Rundfunk', kind: 'expense', group: 'Fixkosten',
    schedule: { payee: 'Streamingdienst', amount: 66, day: 20 } },

  // Savings and loan (outflows from the bank account)
  { account: 'Liabilities:Kredit:Wohnung', label: 'Kreditrate', kind: 'expense', group: 'Sparen & Kredit',
    schedule: { payee: 'Bank (Kredit)', amount: 640, day: 15 } },
  { account: 'Assets:Depot:Sparplan', label: 'Sparplan', kind: 'expense', group: 'Sparen & Kredit',
    schedule: { payee: 'Depot (Sparplan)', amount: 1200, day: 2 } },

  // Variable spending
  { account: 'Expenses:Lebensmittel', label: 'Lebensmittel', kind: 'expense', group: 'Variabel',
    variable: { plan: flat(720), payees: ['Supermarkt', 'Diskonter', 'Bäckerei', 'Bauernmarkt'], bookings: [10, 15], spread: [0.88, 1.08] } },
  { account: 'Expenses:KFZ:Treibstoff', label: 'Treibstoff', kind: 'expense', group: 'Variabel',
    variable: { plan: flat(170), payees: ['Tankstelle'], bookings: [2, 4], spread: [0.8, 1.15] } },
  { account: 'Expenses:Freizeit', label: 'Freizeit & Essen gehen', kind: 'expense', group: 'Variabel',
    variable: { plan: flat(260), payees: ['Restaurant', 'Kino', 'Café', 'Schwimmbad'], bookings: [3, 7], spread: [0.7, 1.2] } },
  { account: 'Expenses:Kleidung', label: 'Kleidung', kind: 'expense', group: 'Variabel',
    variable: { plan: flat(140), payees: ['Modehaus', 'Schuhgeschäft', 'Online-Versand'], bookings: [1, 3], spread: [0.5, 1.3] } },
  { account: 'Expenses:Gesundheit', label: 'Gesundheit', kind: 'expense', group: 'Variabel',
    variable: { plan: flat(70), payees: ['Apotheke', 'Drogerie', 'Arztpraxis'], bookings: [1, 3], spread: [0.5, 1.3] } },
  { account: 'Expenses:Haushalt', label: 'Haushalt', kind: 'expense', group: 'Variabel',
    variable: { plan: flat(110), payees: ['Drogerie', 'Baumarkt', 'Möbelhaus'], bookings: [2, 4], spread: [0.7, 1.25] } },
  { account: 'Expenses:Geschenke', label: 'Geschenke', kind: 'expense', group: 'Variabel',
    variable: { plan: only(40, { 12: 450 }), payees: ['Spielwarengeschäft', 'Buchhandlung', 'Online-Versand'], bookings: [1, 3], spread: [0.6, 1.3] } },
  { account: 'Expenses:Urlaub', label: 'Urlaub', kind: 'expense', group: 'Variabel',
    variable: { plan: only(0, { 2: 600, 7: 2800 }), payees: ['Reisebüro', 'Hotel', 'Bahn'], bookings: [2, 4], spread: [0.95, 1.05] } },
];

// Deliberate deviations, each with the note a person would write.
const deviations: { account: string; month: number; factor?: number; extra?: { payee: string; amount: number; day: number }; note: string }[] = [
  { account: 'Expenses:Wohnen:Energie', month: 2, extra: { payee: 'Energieversorger', amount: 385, day: 12 },
    note: 'Nachzahlung aus der Jahresabrechnung' },
  { account: 'Expenses:Lebensmittel', month: 8, factor: 1.2, note: 'Besuch der Großeltern, zwei Wochen mitgekocht' },
  { account: 'Expenses:Kleidung', month: 9, factor: 2.4, note: 'Schulbeginn: Schuhe, Jacke, Turnsachen' },
  { account: 'Expenses:Urlaub', month: 7, factor: 1.2, note: 'Unterkunft teurer als geplant' },
  { account: 'Expenses:Gesundheit', month: 10, factor: 3.6, note: 'Zahnarzt, Selbstbehalt' },
  { account: 'Expenses:KFZ:Treibstoff', month: 4, factor: 0.55, note: 'Auto drei Wochen in der Werkstatt' },
  { account: 'Expenses:Freizeit', month: 5, factor: 1.45, note: 'Geburtstagsfeier' },
];

const [, tm, td] = TODAY.split('-').map(Number);
const iso = (m: number, d: number) => `${YEAR}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const daysIn = (m: number) => new Date(YEAR, m, 0).getDate();
const isPast = (m: number, d: number) => m < tm || (m === tm && d <= td);

const categories: Category[] = defs.map((d) => ({
  account: d.account,
  label: d.label,
  kind: d.kind,
  group: d.group,
  plan: d.schedule
    ? ALL.map((m) => ((d.schedule!.months ?? ALL).includes(m) ? d.schedule!.amount : 0))
    : d.variable!.plan,
}));

const schedules: Schedule[] = defs
  .filter((d) => d.schedule)
  .map((d) => ({
    payee: d.schedule!.payee,
    account: d.account,
    amount: d.schedule!.amount,
    day: d.schedule!.day,
    months: d.schedule!.months ?? ALL,
  }));
// A one-off payment already decided for next year: it shows the warning
// level of the forecast.
schedules.push({ payee: 'Küchenstudio (Anzahlung)', account: 'Expenses:Wohnen:Einrichtung', amount: 5800, day: 12, months: [4], year: YEAR + 1 });

const transactions: Txn[] = [];
for (const d of defs) {
  for (const m of ALL) {
    const dev = deviations.find((x) => x.account === d.account && x.month === m);
    if (d.schedule) {
      const s = d.schedule;
      if (!(s.months ?? ALL).includes(m)) continue;
      // The December car insurance has not been debited yet: it shows as overdue.
      if (d.account === 'Expenses:KFZ:Versicherung' && m === 12) continue;
      const day = Math.max(1, Math.min(daysIn(m), s.day + Math.round(between(-1, 1))));
      if (!isPast(m, day)) continue;
      const amount = s.jitter ? s.amount * between(1 - s.jitter, 1 + s.jitter) : s.amount;
      transactions.push({ date: iso(m, day), account: d.account, payee: s.payee, amount: round2(amount) });
    } else {
      const v = d.variable!;
      const total = v.plan[m - 1] * (dev?.factor ?? between(v.spread[0], v.spread[1]));
      if (total <= 0) continue;
      const n = Math.round(between(v.bookings[0], v.bookings[1]));
      const weights = Array.from({ length: n }, () => between(0.4, 1.6));
      const sum = weights.reduce((a, b) => a + b, 0);
      weights.forEach((w) => {
        const day = 1 + Math.floor(rand() * daysIn(m));
        if (!isPast(m, day)) return;
        transactions.push({ date: iso(m, day), account: d.account, payee: pick(v.payees), amount: round2((total * w) / sum) });
      });
    }
    if (dev?.extra && isPast(m, dev.extra.day)) {
      transactions.push({ date: iso(m, dev.extra.day), account: d.account, payee: dev.extra.payee, amount: dev.extra.amount });
    }
  }
}
transactions.sort((a, b) => a.date.localeCompare(b.date));

const notes: VarianceNote[] = deviations.map((d) => ({ account: d.account, month: d.month, text: d.note }));

categories.push({
  account: 'Expenses:Wohnen:Einrichtung', label: 'Einrichtung', kind: 'expense', group: 'Variabel', plan: flat(0),
});

export const demo: Book = {
  title: 'Haushalt (Demo-Daten)',
  year: YEAR,
  today: TODAY,
  currency: 'EUR',
  bank: 'Assets:Bank:Girokonto',
  openingBalance: 4600,
  overdraftLimit: -3000,
  categories,
  transactions,
  schedules,
  notes,
};
