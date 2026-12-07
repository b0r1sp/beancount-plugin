// Computations the UI needs. They would move to Python once the format is
// part of the report feature; here they run in the browser on the demo book.

import type { Book, Category, Schedule, Txn } from './data';
import { date } from './format';

export const MONTHS = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export const MONTHS_LONG = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
export const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();
export const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number];
const toTime = (iso: string) => Date.UTC(...(parts(iso).map((v, i) => (i === 1 ? v - 1 : v)) as [number, number, number]));
const fromTime = (t: number) => new Date(t).toISOString().slice(0, 10);
const DAY = 86_400_000;

export function todayParts(book: Book) {
  const [, m, d] = parts(book.today);
  return { month: m, day: d, share: d / daysIn(book.year, m) };
}

/** Actual per account and month (index 0..11), positive amounts. */
export function actuals(book: Book): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const c of book.categories) out.set(c.account, Array(12).fill(0));
  for (const t of book.transactions) {
    const [y, m] = parts(t.date);
    if (y !== book.year) continue;
    const row = out.get(t.account);
    if (row) row[m - 1] += t.amount;
  }
  return out;
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export interface Row {
  category: Category;
  plan: number[];
  actual: number[];
  note: Record<number, string>;
}

export function rows(book: Book): Row[] {
  const act = actuals(book);
  return book.categories
    .filter((c) => sum(c.plan) > 0 || sum(act.get(c.account)!) > 0)
    .map((c) => ({
      category: c,
      plan: c.plan,
      actual: act.get(c.account)!,
      note: Object.fromEntries(book.notes.filter((n) => n.account === c.account).map((n) => [n.month, n.text])),
    }));
}

/** Expected rest of the current month for a category: plan minus actual for
 * scheduled payments, the remaining plan for variable ones. */
export function projectedMonth(row: Row, month: number): number {
  const i = month - 1;
  return Math.max(row.plan[i], row.actual[i]);
}

// ---------------------------------------------------------------------------
// Forecast

export type Status = 'bezahlt' | 'überfällig' | 'fällig' | 'geplant';

export interface Upcoming {
  date: string;
  payee: string;
  account: string;
  label: string;
  amount: number; // signed: + income, − outflow
  status: Status;
  variable?: boolean;
}

function occurrences(s: Schedule, from: string, to: string): string[] {
  const [fy] = parts(from);
  const [ty] = parts(to);
  const out: string[] = [];
  for (let y = fy; y <= ty; y++) {
    if (s.year && s.year !== y) continue;
    for (const m of s.months) {
      const d = isoDate(y, m, Math.min(s.day, daysIn(y, m)));
      if (d >= from && d <= to) out.push(d);
    }
  }
  return out;
}

function matched(txns: Txn[], s: Schedule, date: string): Txn | undefined {
  const t0 = toTime(date);
  return txns.find(
    (t) => t.account === s.account && Math.abs(toTime(t.date) - t0) <= 2 * DAY && Math.abs(t.amount - s.amount) <= 0.075 * s.amount,
  );
}

const labelOf = (book: Book, account: string) => book.categories.find((c) => c.account === account)?.label ?? account;
const signOf = (book: Book, account: string) => (book.categories.find((c) => c.account === account)?.kind === 'income' ? 1 : -1);

/** Payments from the first of the current month up to `until`. */
export function upcoming(book: Book, until: string): Upcoming[] {
  const { month } = todayParts(book);
  const monthStart = isoDate(book.year, month, 1);
  const soon = fromTime(toTime(book.today) + 7 * DAY);
  const out: Upcoming[] = [];

  for (const s of book.schedules) {
    for (const date of occurrences(s, monthStart, until)) {
      const sign = signOf(book, s.account);
      const base = { date, payee: s.payee, account: s.account, label: labelOf(book, s.account), amount: sign * s.amount };
      if (date < book.today) {
        const t = matched(book.transactions, s, date);
        out.push({ ...base, status: t ? 'bezahlt' : 'überfällig', amount: sign * (t?.amount ?? s.amount) });
      } else {
        out.push({ ...base, status: date <= soon ? 'fällig' : 'geplant' });
      }
    }
  }

  // Variable categories: one line per month with the remaining plan.
  const scheduled = new Set(book.schedules.map((s) => s.account));
  const variable = rows(book).filter((r) => !scheduled.has(r.category.account) && r.category.kind === 'expense');
  const [uy, um] = parts(until);
  for (let y = book.year, m = month; y < uy || (y === uy && m <= um); m === 12 ? (y++, (m = 1)) : m++) {
    let rest = 0;
    for (const r of variable) {
      const plan = r.plan[m - 1]; // next year: the baseline repeats
      rest += y === book.year && m === month ? Math.max(plan - r.actual[m - 1], 0) : plan;
    }
    if (rest <= 0) continue;
    out.push({
      date: isoDate(y, m, daysIn(y, m)),
      payee: 'Variable Ausgaben laut Plan',
      account: '',
      label: y === book.year && m === month ? `Rest ${MONTHS_LONG[m - 1]} ab ${date(book.today)}` : MONTHS_LONG[m - 1],
      amount: -rest,
      status: 'geplant',
      variable: true,
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || Number(!!a.variable) - Number(!!b.variable));
}

/** Variable plan per month, for the second tab of the forecast. */
export function variablePlan(book: Book, until: string) {
  const { month } = todayParts(book);
  const scheduled = new Set(book.schedules.map((s) => s.account));
  const variable = rows(book).filter((r) => !scheduled.has(r.category.account) && r.category.kind === 'expense');
  const [uy, um] = parts(until);
  const out: { year: number; month: number; plan: number; spent: number; rest: number }[] = [];
  for (let y = book.year, m = month; y < uy || (y === uy && m <= um); m === 12 ? (y++, (m = 1)) : m++) {
    const plan = sum(variable.map((r) => r.plan[m - 1]));
    const spent = y === book.year ? sum(variable.map((r) => r.actual[m - 1])) : 0;
    out.push({ year: y, month: m, plan, spent, rest: Math.max(plan - spent, 0) });
  }
  return out;
}

export interface BalancePoint {
  x: number; // ms
  y: number;
  series: 'Ist' | 'Prognose';
}

/** Daily balance: actual up to today, then the forecast. Variable plan is
 * spread evenly over the remaining days of each month. */
export function balance(book: Book, until: string): BalancePoint[] {
  const sign = (a: string) => signOf(book, a);
  const byDay = new Map<string, number>();
  for (const t of book.transactions) byDay.set(t.date, (byDay.get(t.date) ?? 0) + sign(t.account) * t.amount);

  const pts: BalancePoint[] = [];
  let bal = book.openingBalance;
  const start = toTime(isoDate(book.year, 1, 1));
  const today = toTime(book.today);
  for (let t = start; t <= today; t += DAY) {
    bal += byDay.get(fromTime(t)) ?? 0;
    pts.push({ x: t, y: Math.round(bal), series: 'Ist' });
  }

  const future = new Map<string, number>();
  const add = (d: string, v: number) => future.set(d, (future.get(d) ?? 0) + v);
  for (const u of upcoming(book, until)) {
    if (u.status === 'bezahlt') continue;
    if (u.variable) {
      const [y, m] = parts(u.date);
      const first = Math.max(toTime(isoDate(y, m, 1)), today + DAY);
      const last = toTime(u.date);
      const n = Math.round((last - first) / DAY) + 1;
      for (let t = first; t <= last; t += DAY) add(fromTime(t), u.amount / n);
    } else {
      add(u.date < book.today ? fromTime(today + DAY) : u.date, u.amount);
    }
  }
  pts.push({ x: today, y: Math.round(bal), series: 'Prognose' });
  for (let t = today + DAY; t <= toTime(until); t += DAY) {
    bal += future.get(fromTime(t)) ?? 0;
    pts.push({ x: t, y: Math.round(bal), series: 'Prognose' });
  }
  return pts;
}

export const timeOf = toTime;

/** Last day of the month `months` months after the current one. */
export function endOfMonthAfter(book: Book, months: number) {
  const { month } = todayParts(book);
  const total = month - 1 + months;
  const y = book.year + Math.floor(total / 12);
  const m = (total % 12) + 1;
  return isoDate(y, m, daysIn(y, m));
}

/** Month name; the year only where a new one starts. */
export function monthName(book: Book, y: number, m: number) {
  return m === 1 && y !== book.year ? `${MONTHS_LONG[m - 1]} ${y}` : MONTHS_LONG[m - 1];
}

/** Bank balance at the end of today. */
export function balanceToday(book: Book) {
  return book.openingBalance + sum(book.transactions.map((t) => signOf(book, t.account) * t.amount));
}
