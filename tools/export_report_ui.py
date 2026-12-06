"""Export a book for the report UI prototype (plugin/report-ui-prototype).

Run it on YOUR computer. It only reads the book; it writes one JSON file.

    uv run --project plugin python tools/export_report_ui.py \\
        ~/path/to/main.beancount --account Assets:Bank:Giro

The default output is plugin/report-ui-prototype/src/data/local.json. git
ignores that file, and the prototype shows it instead of the demo figures.
Never commit it: it holds real payees and amounts.

What goes into the file (the shape is src/data/types.ts of the prototype):

- transactions: every posting on another account of a transaction that moves
  the bank account, in the year up to today. Accounts are rolled up to
  --depth levels (default 3, e.g. Expenses:Wohnen:Miete). Equity postings go
  into the opening balance; rounding postings go to the largest other posting.
- categories: Income -> "Einnahmen"; Assets and Liabilities -> "Sparen &
  Kredit"; Expenses with a schedule -> "Fixkosten", other Expenses ->
  "Variabel". `gruppe:` metadata on the account's open directive wins.
- plan: `custom "plan" Account "2026-03" 400 EUR` entries of the year. If the
  book has none for the year, the monthly average of the previous year.
- schedules: `custom "schedule" Account 1180.00 EUR` entries (metadata payee,
  day, months "1,4,7,10"). If the book has none, monthly payments found in the
  last four complete months: same category and payee in at least 3 of them,
  amount within 7.5 % of the median.
- notes: `custom "variance-note" Account "2026-03" "text"` entries.
- openingBalance: the bank balance on 1 January; overdraftLimit: `rahmen:`
  metadata on the bank account's open directive, else --overdraft, else 0.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import statistics
import sys
from collections import defaultdict
from dataclasses import dataclass, field
from decimal import Decimal
from pathlib import Path

from beancount import loader
from beancount.core import convert, data

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "plugin" / "mcp"))
from beancount_mcp.ledger import ROUNDING_ACCOUNT  # noqa: E402

DEFAULT_OUT = Path(__file__).resolve().parents[1] / "plugin" / "report-ui-prototype" / "src" / "data" / "local.json"
GROUPS = ("Einnahmen", "Fixkosten", "Variabel", "Sparen & Kredit")
TOLERANCE = Decimal("0.075")


@dataclass
class Flow:
    """One counter posting of a bank transaction, seen from the bank."""

    date: dt.date
    account: str  # rolled up
    payee: str
    delta: Decimal  # change of the bank balance: + in, - out


@dataclass
class Export:
    book: dict
    warnings: list[str] = field(default_factory=list)


def rollup(account: str, depth: int) -> str:
    return ":".join(account.split(":")[:depth])


def money(x: Decimal) -> float:
    return float(round(x, 2))


def _value(v):
    return v.value if hasattr(v, "value") else v


def _month_key(text: str, name: str) -> tuple[int, int]:
    try:
        y, m = (int(p) for p in str(text).split("-")[:2])
        if 1 <= m <= 12:
            return y, m
    except ValueError:
        pass
    raise ValueError(f'{name}: month "{text}" is not YYYY-MM')


def _months(text) -> list[int]:
    if text is None:
        return list(range(1, 13))
    out = sorted({int(p) for p in str(text).replace(";", ",").split(",") if p.strip()})
    if not out or any(m < 1 or m > 12 for m in out):
        raise ValueError(f'schedule months "{text}" must be numbers 1..12')
    return out


def flows_of(entries, bank: str, depth: int, currency: str, warnings: list[str]) -> list[Flow]:
    """Every counter posting of the transactions that move the bank account."""
    out: list[Flow] = []
    for e in entries:
        if not isinstance(e, data.Transaction):
            continue
        if not any(p.account == bank for p in e.postings):
            continue
        payee = (e.payee or e.narration or "").strip()
        others: list[tuple[str, Decimal]] = []
        rounding = Decimal(0)
        for p in e.postings:
            if p.account == bank:
                continue
            w = convert.get_weight(p)
            if w.currency != currency:
                warnings.append(f"{e.date} {payee}: {p.account} in {w.currency}, not {currency}; left out")
                continue
            if p.account == ROUNDING_ACCOUNT:
                rounding += w.number
            else:
                others.append((p.account, w.number))
        if not others:
            continue
        if rounding:
            i = max(range(len(others)), key=lambda k: abs(others[k][1]))
            others[i] = (others[i][0], others[i][1] + rounding)
        for account, number in others:
            out.append(Flow(e.date, account if account.startswith("Equity") else rollup(account, depth), payee, -number))
    return out


def detect_schedules(flows: list[Flow], today: dt.date) -> list[dict]:
    """Monthly payments in at least 3 of the last 4 complete months."""
    months = []
    y, m = today.year, today.month
    for _ in range(4):
        y, m = (y, m - 1) if m > 1 else (y - 1, 12)
        months.append((y, m))
    seen: dict[tuple[str, str], dict[tuple[int, int], list[Flow]]] = defaultdict(lambda: defaultdict(list))
    for f in flows:
        if (f.date.year, f.date.month) in months and not f.account.startswith("Equity"):
            seen[(f.account, f.payee)][(f.date.year, f.date.month)].append(f)
    out = []
    for (account, payee), by_month in sorted(seen.items()):
        # one payment a month; a second one in a month is not a schedule
        singles = [fs[0] for fs in by_month.values() if len(fs) == 1]
        if len(singles) < 3:
            continue
        amounts = [abs(f.delta) for f in singles]
        median = Decimal(statistics.median(amounts))
        if median == 0 or any(abs(a - median) > TOLERANCE * median for a in amounts):
            continue
        out.append({
            "payee": payee,
            "account": account,
            "amount": money(median),
            "day": int(statistics.median(f.date.day for f in singles)),
            "months": list(range(1, 13)),
        })
    return out


def export(path: str, bank: str, *, year: int | None = None, today: dt.date | None = None, depth: int = 3,
           overdraft: Decimal | None = None) -> Export:
    entries, errors, options = loader.load_file(path)
    warnings = [f"bean-check: {e.message}" for e in errors[:5]]
    today = today or dt.date.today()
    year = year or today.year
    if today.year != year:
        today = min(today, dt.date(year, 12, 31))

    opens = {e.account: e for e in entries if isinstance(e, data.Open)}
    if bank not in opens:
        raise SystemExit(f"{bank} is not opened in the book")
    currency = (options.get("operating_currency") or opens[bank].currencies or ["EUR"])[0]

    flows = flows_of(entries, bank, depth, currency, warnings)
    start = dt.date(year, 1, 1)

    opening = sum((f.delta for f in flows if f.date < start), Decimal(0))
    # Equity postings in the year (an opening entry after 1 January) count as
    # if they were there on 1 January, so the balance curve stays right.
    in_year = [f for f in flows if start <= f.date <= today]
    equity = [f for f in in_year if f.account.startswith("Equity")]
    opening += sum((f.delta for f in equity), Decimal(0))
    if equity:
        warnings.append(f"{len(equity)} Equity posting(s) in {year} moved into the opening balance")
    flows_year = [f for f in in_year if not f.account.startswith("Equity")]

    # Custom entries
    plan: dict[str, list[Decimal]] = defaultdict(lambda: [Decimal(0)] * 12)
    schedules: list[dict] = []
    notes: list[dict] = []
    has_plan = False
    for e in entries:
        if not isinstance(e, data.Custom):
            continue
        vals = [_value(v) for v in e.values]
        try:
            if e.type == "plan" and len(vals) >= 3:
                y, m = _month_key(vals[1], "plan")
                if y == year:
                    has_plan = True
                    plan[rollup(str(vals[0]), depth)][m - 1] += Decimal(vals[2].number)
            elif e.type == "schedule" and len(vals) >= 2:
                meta = e.meta or {}
                schedules.append({
                    "payee": str(meta.get("payee") or meta.get("empfaenger") or rollup(str(vals[0]), depth).split(":")[-1]),
                    "account": rollup(str(vals[0]), depth),
                    "amount": money(Decimal(vals[1].number)),
                    "day": int(meta.get("day") or meta.get("tag") or e.date.day),
                    "months": _months(meta.get("months") or meta.get("monate")),
                })
            elif e.type == "variance-note" and len(vals) >= 3:
                y, m = _month_key(vals[1], "variance-note")
                if y == year:
                    notes.append({"account": rollup(str(vals[0]), depth), "month": m, "text": str(vals[2])})
        except (ValueError, AttributeError, TypeError) as err:
            warnings.append(f"{e.date} custom {e.type}: {err}; left out")

    if not has_plan:
        prev = [f for f in flows if f.date.year == year - 1 and not f.account.startswith("Equity")]
        if prev:
            warnings.append(f'no custom "plan" for {year}: plan = monthly average of {year - 1}')
        else:
            warnings.append(f'no custom "plan" for {year} and no bookings in {year - 1}: plan = 0')
        totals: dict[str, Decimal] = defaultdict(Decimal)
        for f in prev:
            totals[f.account] += f.delta
        for account, total in totals.items():
            plan[account] = [abs(total) / 12] * 12

    if not schedules:
        schedules = detect_schedules(flows, today)
        warnings.append(f'no custom "schedule": {len(schedules)} monthly payment(s) found in the last four months')

    # Categories
    actual_delta: dict[str, Decimal] = defaultdict(Decimal)
    for f in flows_year:
        actual_delta[f.account] += f.delta
    accounts = sorted(set(actual_delta) | {a for a, p in plan.items() if any(p)} | {s["account"] for s in schedules})
    scheduled = {s["account"] for s in schedules}

    def kind_of(account: str) -> str:
        if account.startswith("Income"):
            return "income"
        if account.startswith("Expenses"):
            return "expense"
        return "income" if actual_delta[account] > 0 else "expense"

    def group_of(account: str) -> str:
        meta_group = (getattr(opens.get(account), "meta", None) or {}).get("gruppe")
        if meta_group in GROUPS:
            return meta_group
        if account.startswith("Income"):
            return "Einnahmen"
        if account.startswith(("Assets", "Liabilities")):
            return "Sparen & Kredit"
        return "Fixkosten" if account in scheduled else "Variabel"

    last = [a.split(":")[-1] for a in accounts]
    def label_of(account: str) -> str:
        parts = account.split(":")
        return parts[-1] if last.count(parts[-1]) == 1 else ":".join(parts[-2:])

    kinds = {a: kind_of(a) for a in accounts}
    sign = {a: (1 if kinds[a] == "income" else -1) for a in accounts}

    categories = [
        {
            "account": a,
            "label": label_of(a),
            "kind": kinds[a],
            "group": group_of(a),
            "plan": [money(abs(x)) for x in plan.get(a, [Decimal(0)] * 12)],
        }
        for a in accounts
    ]
    transactions = [
        {"date": f.date.isoformat(), "account": f.account, "payee": f.payee, "amount": money(sign[f.account] * f.delta)}
        for f in sorted(flows_year, key=lambda f: f.date)
    ]

    rahmen = (opens[bank].meta or {}).get("rahmen")
    limit = Decimal(str(rahmen)) if rahmen is not None else (overdraft if overdraft is not None else Decimal(0))

    book = {
        "title": str(options.get("title") or "Buch"),
        "year": year,
        "today": today.isoformat(),
        "currency": currency,
        "bank": bank,
        "openingBalance": money(opening),
        "overdraftLimit": money(-abs(limit)),
        "categories": categories,
        "transactions": transactions,
        "schedules": schedules,
        "notes": notes,
    }
    return Export(book, warnings)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("book", help="the main .beancount file")
    ap.add_argument("--account", required=True, help="the bank account, e.g. Assets:Bank:Giro")
    ap.add_argument("--year", type=int, help="default: the year of --today")
    ap.add_argument("--today", type=dt.date.fromisoformat, help="YYYY-MM-DD; default: today")
    ap.add_argument("--depth", type=int, default=3, help="roll accounts up to this many levels (default 3)")
    ap.add_argument("--overdraft", type=Decimal, help="overdraft limit if the account has no rahmen: metadata")
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT, help=f"default: {DEFAULT_OUT}")
    args = ap.parse_args(argv)

    result = export(args.book, args.account, year=args.year, today=args.today, depth=args.depth, overdraft=args.overdraft)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result.book, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    b = result.book
    print(f"{args.out}: {len(b['transactions'])} transactions, {len(b['categories'])} categories, "
          f"{len(b['schedules'])} schedules, {len(b['notes'])} notes")
    for w in result.warnings:
        print(f"  note: {w}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
