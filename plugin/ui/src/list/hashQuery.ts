// PROTOTYPE (proto/2026-12-11-list-query-syntax). Q7: the query is in the hash after "?q=", for
// example "#buchungen?q=betrag<-100", so that a reload or a link keeps it.
// No EUI component.
export function readHashQuery(): string {
  const index = window.location.hash.indexOf('?');
  if (index < 0) return '';
  return new URLSearchParams(window.location.hash.slice(index + 1)).get('q') ?? '';
}

export function writeHashQuery(text: string): void {
  const hash = window.location.hash;
  const base = hash.includes('?') ? hash.slice(0, hash.indexOf('?')) : hash;
  const next = text.trim() === '' ? base : `${base}?${new URLSearchParams({ q: text }).toString()}`;
  // replaceState does not fire "hashchange": the catalog page stays.
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${next}`);
}
