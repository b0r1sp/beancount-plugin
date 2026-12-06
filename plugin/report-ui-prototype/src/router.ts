import { useEffect, useState } from 'react';

// Pages live in the URL hash, as artifact pages pass only a plain #name.
// #kitchen-sink is its own page; every other hash belongs to the report
// (its tabs: #ausgaben, #einnahmen, #abweichungen, #prognose).
export type PageId = 'report' | 'kitchen-sink';

export const pageOf = (hash: string): PageId => (hash === 'kitchen-sink' ? 'kitchen-sink' : 'report');

export function go(hash: string) {
  if (location.hash.slice(1) !== hash) location.hash = hash;
}

export function useHash(): string {
  const [hash, setHash] = useState(() => location.hash.slice(1));
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}
