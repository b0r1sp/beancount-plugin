// PROTOTYPE (proto/2026-12-11-list-query-syntax). Do not copy into main (AGENTS.md).
// The query syntax "feld:wert" of ListTable (PT-10), decisions Q2 to Q5 of the design run
// dev/design/runs/2026-12-11-list-query-syntax/.
// EUI page (read 2026-12-11, CR-15, IM-1): components/forms/search-and-filter/search-bar/
// (Query.parse, Query.execute, schema, field_value_selection filters).
// No EUI component: pure functions around EuiSearchBar.Query.
//
// The grammar of EuiSearchBar does not accept a comma in a value ("12,5", "1.234,56") and does not
// read an umlaut in a field name ("empfänger:x" finds nothing, without an error). So the text is
// normalized before the parse: field names in ASCII, German amounts with a decimal point, German
// dates as ISO dates (P-6, F-1, F-8).
import { EuiSearchBar } from '@elastic/eui';
import type { ListColumn } from './types';

const { Query } = EuiSearchBar;
export type ParsedQuery = ReturnType<typeof Query.parse>;

export type FieldKind = 'string' | 'number' | 'date';

export interface QueryField<T> {
  /** The key of the parser: "empfaenger". ASCII, small letters (Q3). */
  key: string;
  /** The key that the help shows: "empfänger", the column title in small letters (V-11, review 8). */
  label: string;
  column: ListColumn<T>;
  kind: FieldKind;
}

/** "Empfänger" -> "empfaenger", "Schlagwörter" -> "schlagwoerter". */
export function toKey(text: string): string {
  return text
    .toLocaleLowerCase('de')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9_]/g, '');
}

function kindOf<T>(column: ListColumn<T>): FieldKind | null {
  switch (column.type) {
    case 'amount':
    case 'number':
      return 'number';
    case 'date':
      return 'date';
    case 'text':
    case 'status':
    case 'tags':
      return 'string';
    default:
      return null; // sparkline, change: not searchable
  }
}

export function queryFields<T>(columns: Array<ListColumn<T>>): Array<QueryField<T>> {
  return columns.flatMap((column) => {
    const kind = kindOf(column);
    const label = column.name.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}_]/gu, '');
    return kind ? [{ key: toKey(column.name), label, column, kind }] : [];
  });
}

export function schemaOf<T>(fields: Array<QueryField<T>>) {
  return {
    strict: true,
    fields: Object.fromEntries(fields.map((field) => [field.key, { type: field.kind }])),
  };
}

/** One record for Query.execute: the query keys with the values of the item. */
export function searchRecord<T>(item: T, fields: Array<QueryField<T>>): Record<string, unknown> {
  const record: Record<string, unknown> = {};
  fields.forEach((field) => {
    const value = item[field.column.field];
    record[field.key] = field.kind === 'date' && typeof value === 'string' ? new Date(`${value}T00:00:00Z`) : value;
  });
  return record;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "1.234,56" -> "1234.56", "12,5" -> "12.5", "100" -> "100". Other text stays. */
export function normalizeNumber(raw: string): string {
  // Review 2 (P-6, F-2): a value copied from the table: "−66,87 €" with U+2212 and a no-break space.
  const value = raw.replace(/\u2212/g, '-').replace(/[€\s\u00a0]/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(value)) return value.replace(/\./g, '').replace(',', '.');
  if (/^-?\d+,\d+$/.test(value)) return value.replace(',', '.');
  return value;
}

/** A German date or period as the ISO range [from, to): day, month or year. Null for other text. */
export function dateRange(value: string): { from: string; to: string } | null {
  let match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value);
  if (match) {
    const [, d, m, y] = match.map(Number);
    const from = new Date(Date.UTC(y, m - 1, d));
    if (from.getUTCMonth() !== m - 1 || from.getUTCDate() !== d) return null;
    const to = new Date(Date.UTC(y, m - 1, d + 1));
    return { from: iso(from), to: iso(to) };
  }
  match = /^(\d{1,2})\.(\d{4})$/.exec(value);
  if (match) {
    const [, m, y] = match.map(Number);
    if (m < 1 || m > 12) return null;
    return { from: `${y}-${pad(m)}-01`, to: iso(new Date(Date.UTC(y, m, 1))) };
  }
  match = /^(\d{4})$/.exec(value);
  if (match) {
    const y = Number(match[1]);
    return { from: `${y}-01-01`, to: `${y + 1}-01-01` };
  }
  match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    const from = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(from.getTime())) return null;
    return { from: value, to: iso(new Date(from.getTime() + 86400000)) };
  }
  return null;
}

function iso(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

// A clause "-feld<op>wert". The value is quoted or ends at a space or a parenthesis.
const CLAUSE = /(^|[\s(])(-?)([\p{L}_][\p{L}\p{N}_]*)(>=|<=|:|=|>|<)("[^"]*"|'[^']*'|[^\s()]+)/gu;

/**
 * Normalizes the text that the end user typed into the text that Query.parse reads.
 * A date period with ":" becomes two clauses: "datum:03.2026" -> "datum>='2026-03-01' datum<'2026-04-01'".
 */
export function normalizeQuery<T>(text: string, fields: Array<QueryField<T>>): string {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  return prepare(text).replace(CLAUSE, (_whole, before: string, minus: string, name: string, op: string, raw: string) => {
    const key = toKey(name);
    const field = byKey.get(key);
    if (!field) return `${before}${minus}${key}${op}${raw}`; // unknown field: the parse reports it
    const value = raw.replace(/^["']|["']$/g, '');
    if (field.kind === 'number') return `${before}${minus}${key}${op}${normalizeNumber(value)}`;
    if (field.kind === 'date') {
      const range = dateRange(value);
      if (!range) return `${before}${minus}${key}${op}${raw}`; // the parse reports the wrong date
      if (op === ':' || op === '=') {
        if (minus) return `${before}(${key}<'${range.from}' OR ${key}>='${range.to}')`;
        return `${before}${key}>='${range.from}' ${key}<'${range.to}'`;
      }
      if (op === '>') return `${before}${minus}${key}>='${range.to}'`;
      if (op === '<=') return `${before}${minus}${key}<'${range.to}'`;
      return `${before}${minus}${key}${op}'${range.from}'`; // >= and <
    }
    return `${before}${minus}${key}${op}${raw}`;
  });
}

/**
 * Steps before the clauses: "ODER" is the German form of "OR" (review 7, CR-1); a euro sign after
 * a number and the minus sign U+2212 in front of a digit come from a copied amount (review 2).
 */
function prepare(text: string): string {
  return text
    .replace(/(^|[\s(])ODER(?=[\s(]|$)/g, '$1OR')
    .replace(/(\d)[\s\u00a0]*€/g, '$1')
    .replace(/\u2212(?=\d)/g, '-');
}

export type QueryResult = { ok: true; query: ParsedQuery } | { ok: false; message: string };

/** Parses the text of the end user. An error gets a German message (CR-1, CR-5, E-12 to E-14, E-17). */
export function parseQuery<T>(text: string, fields: Array<QueryField<T>>): QueryResult {
  const schema = schemaOf(fields);
  const valueError = checkValues(prepare(text), fields);
  if (valueError) return { ok: false, message: valueError };
  try {
    return { ok: true, query: Query.parse(normalizeQuery(text, fields), { schema }) };
  } catch (error) {
    return { ok: false, message: germanError(error instanceof Error ? error.message : String(error), fields, text) };
  }
}

/** A wrong number or date gets its own message, not the general message of the grammar. */
function checkValues<T>(text: string, fields: Array<QueryField<T>>): string | null {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  for (const match of text.matchAll(CLAUSE)) {
    const field = byKey.get(toKey(match[3]));
    const value = match[5].replace(/^["']|["']$/g, '');
    if (field?.kind === 'number' && !/^-?\d+(\.\d+)?$/.test(normalizeNumber(value))) {
      return `„${value}“ ist keine Zahl. Gib eine Zahl ein, zum Beispiel ${field.label}>12,50.`;
    }
    if (field?.kind === 'date' && !dateRange(value)) {
      return `„${value}“ ist kein Datum. Gib ein Datum ein, zum Beispiel ${field.label}>=01.01.2026.`;
    }
  }
  return null;
}

/**
 * The German message of a parse error: the problem and what the end user can do (CR-5, E-8,
 * E-12 to E-14). "du" as in V-1. Each message ends with a period (L-11).
 */
export function germanError<T>(message: string, fields: Array<QueryField<T>>, text = ''): string {
  const labels = fields.map((field) => field.label).join(', ');
  const match = /Unknown field `([^`]*)`/.exec(message);
  if (match) {
    const typed = text.match(new RegExp(`-?([\\p{L}_][\\p{L}\\p{N}_]*)(?=[:=<>])`, 'gu'))?.find((name) => toKey(name.replace(/^-/, '')) === match[1]);
    return `„${(typed ?? match[1]).replace(/^-/, '')}“ ist kein Feld dieser Liste. Verwende eines dieser Felder: ${labels}.`;
  }
  if ((text.match(/"/g) ?? []).length % 2 === 1) {
    return 'Ein Anführungszeichen ist nicht geschlossen. Setz am Ende des Textes ein zweites Anführungszeichen.';
  }
  if ((text.match(/\(/g) ?? []).length !== (text.match(/\)/g) ?? []).length) {
    return 'Eine Klammer ist nicht geschlossen. Ergänze die fehlende Klammer.';
  }
  if (hasTopLevelOr(text)) {
    return '„ODER“ steht nur in einer Klammer. Schreib zum Beispiel ( … ODER … ).';
  }
  if (/end of input found/.test(message)) {
    const last = text.trim().split(/\s+/).pop() ?? '';
    return `Nach „${last}“ fehlt ein Wert. Gib einen Wert ein oder lösch „${last}“.`;
  }
  const found = /but "(.+)" found/.exec(message);
  if (found) return `„${found[1]}“ passt an dieser Stelle nicht. Sieh in der Suchsyntax nach.`;
  return 'Die Suche passt nicht zur Suchsyntax. Sieh in der Suchsyntax nach.';
}

/**
 * Review 3 (CR-6, F-8): a filter button changes only its own clause in the text of the end user.
 * The other clauses keep the German values that the end user typed.
 */
export function replaceFieldClause<T>(text: string, field: QueryField<T>, values: string[]): string {
  const names = [field.key, field.label].map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const clause = new RegExp(`(^|\\s)(?:${names}):(?:\\([^)]*\\)|"[^"]*"|[^\\s()]+)`, 'giu');
  const rest = text.replace(clause, '').replace(/\s+/g, ' ').trim();
  if (values.length === 0) return rest;
  const quoted = values.map((value) => (/[\s()":]/.test(value) ? `"${value}"` : value));
  const added = quoted.length === 1 ? `${field.label}:${quoted[0]}` : `${field.label}:(${quoted.join(' ODER ')})`;
  return rest === '' ? added : `${rest} ${added}`;
}

/** "ODER" or "OR" outside of parentheses: the grammar of EuiSearchBar reads OR only in a group. */
function hasTopLevelOr(text: string): boolean {
  let depth = 0;
  for (const token of text.replace(/"[^"]*"/g, '""').split(/(\(|\)|\s+)/)) {
    if (token === '(') depth += 1;
    else if (token === ')') depth -= 1;
    else if (depth === 0 && (token === 'ODER' || token === 'OR')) return true;
  }
  return false;
}

/** Type and format of a field for the help (P-8, H-16, review 10). */
export function formatHint<T>(field: QueryField<T>): string {
  if (field.column.type === 'amount') return 'Betrag: 12,50 oder 1.234,56; Ausgaben mit Minus: −50';
  if (field.kind === 'number') return 'Zahl: 12 oder 12,5';
  if (field.kind === 'date') return 'Datum: 01.01.2026, Monat: 11.2026, Jahr: 2026';
  if (field.column.type === 'status') return 'Status';
  if (field.column.type === 'tags') return 'Schlagwort';
  return 'Text';
}

/** Up to 3 examples from the fields and the first item of this list (review 1, H-20b). */
export function queryExamples<T>(fields: Array<QueryField<T>>, items: T[]): string[] {
  const first = items[0];
  const word = (field: QueryField<T>) => {
    const value = first ? first[field.column.field] : undefined;
    const text = Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
    return text.split(/\s+/)[0].toLocaleLowerCase('de');
  };
  const text = fields.find((field) => field.kind === 'string' && word(field) !== '');
  const amount = fields.find((field) => field.kind === 'number');
  const date = fields.find((field) => field.kind === 'date');
  const examples: string[] = [];
  if (text) examples.push(`${text.label}:${word(text)}`);
  if (amount && date) examples.push(`${amount.label}<-50 ${date.label}:11.2026`);
  else if (amount) examples.push(`${amount.label}>10`);
  else if (date) examples.push(`${date.label}:2026`);
  if (text) examples.push(`-${text.label}:${word(text)}`);
  return examples.length > 0 ? examples : ['wort'];
}

/** The items that match. Free text searches only the search fields of the list (defaultFields). */
export function executeQuery<T>(query: ParsedQuery, items: T[], fields: Array<QueryField<T>>, searchFields: string[]): T[] {
  const defaultFields = fields.filter((field) => searchFields.includes(field.column.field)).map((field) => field.key);
  const records = items.map((item, index) => ({ ...searchRecord(item, fields), __index: index }));
  const matched = Query.execute(query, records, { defaultFields }) as Array<{ __index: number }>;
  return matched.map((record) => items[record.__index]);
}
