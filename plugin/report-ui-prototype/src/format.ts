const eur = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 });
const num = new Intl.NumberFormat('de-AT', { maximumFractionDigits: 0 });
const pct = new Intl.NumberFormat('de-AT', { style: 'percent', maximumFractionDigits: 0 });

export const money = (x: number) => eur.format(Math.round(x) || 0);
export const money2 = (x: number) => eur2.format(x);
/** Amount with an explicit plus sign for inflows, so that color is not the only signal. */
export const money2Signed = (x: number) => (x > 0 ? '+' : '') + eur2.format(x);
export const plain = (x: number) => (Math.round(x) === 0 ? '–' : num.format(Math.round(x)));
export const axisNumber = (x: number) => num.format(Math.round(x));
export const percent = (x: number) => pct.format(x);
/** Signed difference with a real minus sign. */
export const signed = (x: number) => (Math.round(x) === 0 ? '±0' : (x > 0 ? '+' : '−') + num.format(Math.abs(Math.round(x))));
export const dayMonth = (iso: string) => `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.`;
