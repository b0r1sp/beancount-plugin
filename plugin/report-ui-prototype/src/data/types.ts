// The shape a future report export would hand to the UI. It mirrors the
// decisions in docs/research/plan-forecast-variance.md: one plan value per
// account and calendar month, schedules computed at run time, variance notes.

export type Kind = 'income' | 'expense';
export type Group = 'Einnahmen' | 'Fixkosten' | 'Variabel' | 'Sparen & Kredit';

export interface Category {
  account: string; // Beancount account, e.g. Expenses:Wohnen:Miete
  label: string; // short display name
  kind: Kind;
  group: Group;
  plan: number[]; // 12 values, Jan..Dec of `year`, positive amounts
}

export interface Txn {
  date: string; // YYYY-MM-DD
  account: string;
  payee: string;
  amount: number; // positive; direction comes from the category kind
}

export interface Schedule {
  payee: string;
  account: string;
  amount: number;
  day: number; // day of month
  months: number[]; // 1..12 in which it is due
  year?: number; // only in this year (a one-off payment)
}

export interface VarianceNote {
  account: string;
  month: number; // 1..12
  text: string;
}

export interface Book {
  title: string;
  year: number;
  today: string; // YYYY-MM-DD; actuals are complete up to this day
  currency: string;
  bank: string; // the account the forecast runs on
  openingBalance: number; // on 1 Jan of `year`
  overdraftLimit: number; // negative, `rahmen:` on the account
  categories: Category[];
  transactions: Txn[]; // actuals of `year` up to `today`
  schedules: Schedule[];
  notes: VarianceNote[];
}
