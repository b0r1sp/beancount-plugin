import type { Book } from './types';
import { demo } from './demo';

// A real book can be exported to src/data/local.json (ignored by git). When it
// is there, it replaces the demo figures.
const local = import.meta.glob<{ default: Book }>('./local.json', { eager: true });
const found = Object.values(local)[0]?.default;

export const book: Book = found ?? demo;
export const isDemo = !found;
export type * from './types';
