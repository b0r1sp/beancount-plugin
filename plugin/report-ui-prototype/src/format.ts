// Shared format functions (dev/ui-standard/numbers.md, F-1 to F-14).
// Amounts: "1.234,56 €" with a no-break space and the minus sign "−" (U+2212).
// The de-AT number format gives "€ 1.234,56" and "1 234", so use de-DE (F-14).
const MINUS = '−';
const minus = (s: string) => s.replace(/-/g, MINUS);

const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 });
const num = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const dec = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const pct = new Intl.NumberFormat('de-DE', { style: 'percent', maximumFractionDigits: 0 });

/** Whole euros for charts, metrics and summaries (F-5): "1.234 €". */
export const money = (x: number) => minus(eur.format(Math.round(x) || 0));
/** Exact amount with 2 decimal places: "−1.234,56 €". */
export const money2 = (x: number) => minus(eur2.format(x));
/** Amount in a view with inflows and outflows (F-3): outflows with "−", inflows without a sign. */
export const money2Flow = (x: number) => money2(x);
export const plain = (x: number) => (Math.round(x) === 0 ? '–' : minus(num.format(Math.round(x))));
export const axisNumber = (x: number) => minus(num.format(Math.round(x)));
/** A number with up to one decimal place: "88,6". */
export const decimal = (x: number) => minus(dec.format(x));
/** A share from 0 to 1: "12 %". */
export const percent = (x: number) => minus(pct.format(x));
/** A value that is already in percent (0 to 100): "88,6 %". */
export const percentValue = (x: number) => `${decimal(x)} %`;
/** Signed difference (F-4): "+120", "−80", "±0". */
export const signed = (x: number) => (Math.round(x) === 0 ? '±0' : (x > 0 ? '+' : MINUS) + num.format(Math.abs(Math.round(x))));
export const dayMonth = (iso: string) => `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.`;
