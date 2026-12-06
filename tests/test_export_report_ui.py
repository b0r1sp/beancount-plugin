"""tools/export_report_ui.py — a book as JSON for the report UI prototype."""
from __future__ import annotations

import datetime as dt
import importlib.util
import json
import sys
from pathlib import Path

import pytest

_TOOL = Path(__file__).resolve().parents[1] / "tools" / "export_report_ui.py"
_spec = importlib.util.spec_from_file_location("export_report_ui", _TOOL)
exp = importlib.util.module_from_spec(_spec)
sys.modules[_spec.name] = exp
_spec.loader.exec_module(exp)

GIRO = "Assets:Bank:Giro"
TODAY = dt.date(2026, 5, 10)

HEAD = """\
option "title" "Testbuch"
option "operating_currency" "EUR"

2024-01-01 open Equity:Opening-Balances
2024-01-01 open Assets:Bank:Giro EUR
  rahmen: "-2500"
2024-01-01 open Assets:Depot:Sparplan EUR
2024-01-01 open Expenses:Wohnen:Miete EUR
2024-01-01 open Expenses:Wohnen:Energie:Strom EUR
2024-01-01 open Expenses:Lebensmittel EUR
2024-01-01 open Expenses:Rundung EUR
2024-01-01 open Expenses:Versicherung:Haushalt EUR
  gruppe: "Variabel"
2024-01-01 open Income:Gehalt EUR
"""


def txn(date: str, payee: str, *postings: tuple[str, str]) -> str:
    lines = [f'{date} * "{payee}" ""']
    lines += [f"  {acct}  {amt} EUR" if amt else f"  {acct}" for acct, amt in postings]
    return "\n".join(lines) + "\n"


def monthly(year: int, months, day: int, payee: str, account: str, amount: str, income: bool = False) -> str:
    out = []
    for m in months:
        d = f"{year}-{m:02d}-{day:02d}"
        if income:
            out.append(txn(d, payee, (GIRO, amount), (account, "")))
        else:
            out.append(txn(d, payee, (account, amount), (GIRO, "")))
    return "\n".join(out)


def write(tmp_path: Path, body: str) -> Path:
    path = tmp_path / "main.beancount"
    path.write_text(HEAD + "\n" + body, encoding="utf-8")
    return path


def base_book() -> str:
    return "\n".join([
        txn("2025-01-01", "Eröffnung", (GIRO, "1000.00"), ("Equity:Opening-Balances", "")),
        monthly(2025, range(1, 13), 1, "Hausverwaltung", "Expenses:Wohnen:Miete", "1200.00"),
        monthly(2025, range(1, 13), 27, "Arbeitgeber", "Income:Gehalt", "3000.00", income=True),
        monthly(2026, range(1, 6), 1, "Hausverwaltung", "Expenses:Wohnen:Miete", "1200.00"),
        monthly(2026, range(1, 5), 27, "Arbeitgeber", "Income:Gehalt", "3000.00", income=True),
        monthly(2026, range(1, 5), 5, "Stromversorger", "Expenses:Wohnen:Energie:Strom", "80.00"),
        txn("2026-02-14", "Supermarkt", ("Expenses:Lebensmittel", "54.20"), (GIRO, "")),
        txn("2026-03-02", "Depot", ("Assets:Depot:Sparplan", "500.00"), (GIRO, "")),
        txn("2026-03-20", "Versicherung", ("Expenses:Versicherung:Haushalt", "286.00"), (GIRO, "")),
        txn("2026-06-01", "Zukunft", ("Expenses:Lebensmittel", "10.00"), (GIRO, "")),
    ])


def run(tmp_path: Path, body: str | None = None, **kw) -> exp.Export:
    return exp.export(str(write(tmp_path, body if body is not None else base_book())), GIRO, today=TODAY, **kw)


def cat(book: dict, account: str) -> dict:
    return next(c for c in book["categories"] if c["account"] == account)


def test_opening_balance_and_overdraft(tmp_path):
    b = run(tmp_path).book
    # 1000 + 12 * (3000 - 1200)
    assert b["openingBalance"] == 1000 + 12 * 1800
    assert b["overdraftLimit"] == -2500
    assert b["title"] == "Testbuch"
    assert b["currency"] == "EUR"
    assert b["year"] == 2026
    assert b["today"] == "2026-05-10"


def test_transactions_of_the_year_up_to_today(tmp_path):
    b = run(tmp_path).book
    dates = [t["date"] for t in b["transactions"]]
    assert min(dates) == "2026-01-01"
    assert max(dates) <= "2026-05-10"
    assert "2026-06-01" not in dates
    rent = [t for t in b["transactions"] if t["account"] == "Expenses:Wohnen:Miete"]
    assert len(rent) == 5 and all(t["amount"] == 1200 for t in rent)
    pay = [t for t in b["transactions"] if t["account"] == "Income:Gehalt"]
    assert all(t["amount"] == 3000 for t in pay)


def test_balance_from_transactions_matches_the_book(tmp_path):
    b = run(tmp_path).book
    signs = {c["account"]: (1 if c["kind"] == "income" else -1) for c in b["categories"]}
    end = b["openingBalance"] + sum(signs[t["account"]] * t["amount"] for t in b["transactions"])
    # 2026 up to 10 May: 4 salaries, 5 rents, 4 power bills, food, savings, insurance
    expected = 1000 + 12 * 1800 + 4 * 3000 - 5 * 1200 - 4 * 80 - 54.20 - 500 - 286
    assert end == pytest.approx(expected)


def test_accounts_rolled_up_to_depth(tmp_path):
    b = run(tmp_path).book
    accounts = {c["account"] for c in b["categories"]}
    assert "Expenses:Wohnen:Energie" in accounts
    assert "Expenses:Wohnen:Energie:Strom" not in accounts
    b2 = run(tmp_path, depth=4).book
    assert "Expenses:Wohnen:Energie:Strom" in {c["account"] for c in b2["categories"]}


def test_groups_and_kinds(tmp_path):
    b = run(tmp_path).book
    assert cat(b, "Income:Gehalt")["group"] == "Einnahmen"
    assert cat(b, "Income:Gehalt")["kind"] == "income"
    assert cat(b, "Assets:Depot:Sparplan")["group"] == "Sparen & Kredit"
    assert cat(b, "Assets:Depot:Sparplan")["kind"] == "expense"
    # monthly in the last four months -> a schedule -> fixed costs
    assert cat(b, "Expenses:Wohnen:Miete")["group"] == "Fixkosten"
    assert cat(b, "Expenses:Lebensmittel")["group"] == "Variabel"
    # gruppe: metadata wins
    assert cat(b, "Expenses:Versicherung:Haushalt")["group"] == "Variabel"
    assert not any(c["account"].startswith(("Equity", "Assets:Bank")) for c in b["categories"])


def test_plan_falls_back_to_previous_year(tmp_path):
    result = run(tmp_path)
    assert cat(result.book, "Expenses:Wohnen:Miete")["plan"] == [1200] * 12
    assert cat(result.book, "Income:Gehalt")["plan"] == [3000] * 12
    assert cat(result.book, "Expenses:Lebensmittel")["plan"] == [0] * 12
    assert any("monthly average of 2025" in w for w in result.warnings)


def test_plan_from_custom_entries(tmp_path):
    body = base_book() + """
2026-01-01 custom "plan" Expenses:Lebensmittel "2026-02" 700.00 EUR
2026-01-01 custom "plan" Expenses:Wohnen:Energie:Strom "2026-03" 90.00 EUR
2026-01-01 custom "plan" Expenses:Lebensmittel "2025-02" 999.00 EUR
"""
    result = run(tmp_path, body)
    food = cat(result.book, "Expenses:Lebensmittel")["plan"]
    assert food[1] == 700 and sum(food) == 700
    assert cat(result.book, "Expenses:Wohnen:Energie")["plan"][2] == 90
    # with a plan in the book, nothing comes from the previous year
    assert cat(result.book, "Expenses:Wohnen:Miete")["plan"] == [0] * 12
    assert not any("monthly average" in w for w in result.warnings)


def test_detected_schedules(tmp_path):
    b = run(tmp_path).book
    found = {(s["account"], s["payee"]): s for s in b["schedules"]}
    rent = found[("Expenses:Wohnen:Miete", "Hausverwaltung")]
    assert rent["amount"] == 1200 and rent["day"] == 1 and rent["months"] == list(range(1, 13))
    assert ("Income:Gehalt", "Arbeitgeber") in found
    assert ("Expenses:Wohnen:Energie", "Stromversorger") in found
    # once is not a schedule
    assert not any(s["account"] == "Expenses:Lebensmittel" for s in b["schedules"])


def test_schedules_and_notes_from_custom_entries(tmp_path):
    body = base_book() + """
2026-01-01 custom "schedule" Expenses:Versicherung:Haushalt 286.00 EUR
  payee: "Versicherung"
  day: 20
  months: "3"
2026-01-01 custom "variance-note" Expenses:Lebensmittel "2026-02" "Besuch"
"""
    b = run(tmp_path, body).book
    assert b["schedules"] == [
        {"payee": "Versicherung", "account": "Expenses:Versicherung:Haushalt", "amount": 286.0, "day": 20, "months": [3]}
    ]
    assert b["notes"] == [{"account": "Expenses:Lebensmittel", "month": 2, "text": "Besuch"}]


def test_rounding_goes_to_the_largest_posting(tmp_path):
    body = base_book().replace(
        txn("2026-02-14", "Supermarkt", ("Expenses:Lebensmittel", "54.20"), (GIRO, "")),
        txn("2026-02-14", "Supermarkt", ("Expenses:Lebensmittel", "54.18"), ("Expenses:Rundung", "0.02"), (GIRO, "-54.20")),
    )
    b = exp.export(str(write(tmp_path, body)), GIRO, today=TODAY).book
    # Expenses:Rundung is a normal account here; the plugin's rounding account is another one
    assert any(t["account"] == "Expenses:Rundung" for t in b["transactions"])

    rounding = exp.ROUNDING_ACCOUNT
    body2 = HEAD.replace("2024-01-01 open Income:Gehalt EUR", f"2024-01-01 open Income:Gehalt EUR\n2024-01-01 open {rounding} EUR")
    path = tmp_path / "r.beancount"
    path.write_text(body2 + "\n" + txn("2026-02-14", "Supermarkt", ("Expenses:Lebensmittel", "54.18"), (rounding, "0.02"), (GIRO, "-54.20")), encoding="utf-8")
    b2 = exp.export(str(path), GIRO, today=TODAY).book
    assert [(t["account"], t["amount"]) for t in b2["transactions"]] == [("Expenses:Lebensmittel", 54.20)]


def test_equity_in_the_year_goes_into_the_opening_balance(tmp_path):
    body = txn("2026-03-01", "Eröffnung", (GIRO, "750.00"), ("Equity:Opening-Balances", ""))
    result = run(tmp_path, body)
    assert result.book["openingBalance"] == 750
    assert result.book["transactions"] == []
    assert any("Equity" in w for w in result.warnings)


def test_main_writes_json(tmp_path, capsys):
    path = write(tmp_path, base_book())
    out = tmp_path / "out" / "local.json"
    assert exp.main([str(path), "--account", GIRO, "--today", "2026-05-10", "--out", str(out)]) == 0
    book = json.loads(out.read_text(encoding="utf-8"))
    assert book["bank"] == GIRO
    assert set(book) == {"title", "year", "today", "currency", "bank", "openingBalance", "overdraftLimit",
                         "categories", "transactions", "schedules", "notes"}
    assert "transactions" in capsys.readouterr().out


def test_unknown_bank_account(tmp_path):
    with pytest.raises(SystemExit):
        exp.export(str(write(tmp_path, "")), "Assets:Bank:Nope", today=TODAY)
