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
  /** The key in the syntax: "empfaenger". ASCII, small letters (Q3). */
  key: string;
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
    return kind ? [{ key: toKey(column.name), column, kind }] : [];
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
export function normalizeNumber(value: string): string {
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
  return text.replace(CLAUSE, (_whole, before: string, minus: string, name: string, op: string, raw: string) => {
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

export type QueryResult = { ok: true; query: ParsedQuery } | { ok: false; message: string };

/** Parses the text of the end user. An error gets a German message (CR-1, CR-5, E-12 to E-14, E-17). */
export function parseQuery<T>(text: string, fields: Array<QueryField<T>>): QueryResult {
  const schema = schemaOf(fields);
  const valueError = checkValues(text, fields);
  if (valueError) return { ok: false, message: valueError };
  try {
    return { ok: true, query: Query.parse(normalizeQuery(text, fields), { schema }) };
  } catch (error) {
    return { ok: false, message: germanError(error instanceof Error ? error.message : String(error), fields) };
  }
}

/** A wrong number or date gets its own message, not the general syntax error of the grammar. */
function checkValues<T>(text: string, fields: Array<QueryField<T>>): string | null {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  for (const match of text.matchAll(CLAUSE)) {
    const field = byKey.get(toKey(match[3]));
    const value = match[5].replace(/^["']|["']$/g, '');
    if (field?.kind === 'number' && !/^-?\d+(\.\d+)?$/.test(normalizeNumber(value))) {
      return `„${value}“ ist keine Zahl. Beispiel: ${EXAMPLE_NUMBER}`;
    }
    if (field?.kind === 'date' && !dateRange(value)) return `„${value}“ ist kein Datum. Beispiel: ${EXAMPLE_DATE}`;
  }
  return null;
}

const EXAMPLE_NUMBER = 'betrag>12,50';
const EXAMPLE_DATE = 'datum>=01.01.2026';

export function germanError<T>(message: string, fields: Array<QueryField<T>>): string {
  const keys = fields.map((field) => field.key).join(', ');
  let match = /Unknown field `([^`]*)`/.exec(message);
  if (match) return `„${match[1]}“ ist kein Feld dieser Liste. Felder: ${keys}`;
  match = /Expected a number value for field `([^`]*)`, but found `([^`]*)`/.exec(message);
  if (match) return `„${match[2]}“ ist keine Zahl. Beispiel: ${EXAMPLE_NUMBER}`;
  match = /Invalid number `([^`]*)`/.exec(message);
  if (match) return `„${match[1]}“ ist keine Zahl. Beispiel: ${EXAMPLE_NUMBER}`;
  match = /Expected a date value for field `([^`]*)`, but found `([^`]*)`/.exec(message);
  if (match) return `„${match[2]}“ ist kein Datum. Beispiel: ${EXAMPLE_DATE}`;
  return 'Die Suche ist unvollständig. Eine Klammer oder ein Anführungszeichen fehlt.';
}

/** The items that match. Free text searches only the search fields of the list (defaultFields). */
export function executeQuery<T>(query: ParsedQuery, items: T[], fields: Array<QueryField<T>>, searchFields: string[]): T[] {
  const defaultFields = fields.filter((field) => searchFields.includes(field.column.field)).map((field) => field.key);
  const records = items.map((item, index) => ({ ...searchRecord(item, fields), __index: index }));
  const matched = Query.execute(query, records, { defaultFields }) as Array<{ __index: number }>;
  return matched.map((record) => items[record.__index]);
}
