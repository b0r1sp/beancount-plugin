# Research: Test data for each target group, offered by /beancount:init

| Question | What exists (file, branch, tool or URL) | Decision | Reason |
| --- | --- | --- | --- |
| How does `/beancount:init` create a book? | `plugin/commands/init.md` (5 steps: location, choose location, `create_book`, `starter_chart` + `open_accounts`, `book_status`). `create_book` in `server.py:194` calls `Ledger.init` (`ledger.py:860`): `main.beancount`, `accounts.beancount`, `transactions.beancount`, `prices.beancount`, `.gitignore`, one git commit. | adapt | The demo path is a new branch of the same command. A demo book must have the same file layout, so that every tool works on it. |
| How does the plugin switch between books? | `set_book_location` (`server.py:149`), `book_location`, `BEANCOUNT_BOOK`; `/beancount:location`. `create_book(path=…)` saves the location. | reuse | A demo book in its own directory is a second location. The end user goes back with `/beancount:location`. |
| Is there a chart of accounts for each target group? | `starter_chart(language, currency)` (`server.py:297`): only a household, `de-AT` or `en`. | adapt | Small business and project manager need their own chart (Q17). |
| Is there demo data? | `plugin/report-ui-prototype/src/data/demo.ts` on `claude/wonderful-feynman-036dsc`: a TypeScript generator, seed 2026, a household, plan and actual for 2026. Not a Beancount book. `tests/fixtures/bank_austria/`: anonymized Bank Austria export, 200 rows. | adapt (structure only) | The private demo book comes from the developer's anonymized book (Q11). `demo.ts` shows the shape of plan data for later. |
| Is there an anonymizer? | `tools/anonymize_bank_austria.py`: runs locally, writes to `tmp/anonymized/`, consistent pseudonyms, one factor for amounts, one offset for dates, `--names` file, `review.txt`. | adapt | `tools/anonymize_book.py` uses the same approach on a Beancount book (Q14, Q15). |
| Does Beancount have a generator? | `bean-example` (`beancount.scripts.example`, Beancount 3.2.3, GNU GPLv2): a random US household ledger. | do not reuse | US data and English accounts; the code is GPLv2 and this repository is MIT. Running it as a tool gives the wrong target group. |
| How do other products offer demo data? | Actual Budget: the new-user roadmap sends a person who wants to try the app to the demo (actualbudget.org/docs/getting-started/roadmap-for-new-users). Firefly III: a separate data generator with one data set for the demo site and one for the tests; the data sets are editable files; the generator deletes all data of the target database (codeberg.org/firefly-iii/data-generator, mirror read). GnuCash: the tutorial builds the account hierarchy of a sample business; the new-book assistant offers account templates by use (code.gnucash.org/docs/C/gnucash-guide). | adapt | Two independent products keep demo data apart from real data (Firefly III: own database; Actual: own demo budget). One data set for each purpose (Firefly III) supports one demo book for each target group. Account templates by use (GnuCash) support a chart for each target group. |

## New references

Add each new external finding to `dev/design/references.md` too (first ticket of the spec).

- https://actualbudget.org/docs/getting-started/roadmap-for-new-users, read 2026-12-09: a person
  who wants to try Actual without work or installation uses the demo.
- https://codeberg.org/firefly-iii/data-generator (read through a mirror), read 2026-12-09: data
  sets for the demo site and for the tests, editable; generation deletes all data of the database.
- https://code.gnucash.org/docs/C/gnucash-guide, read 2026-12-09: tutorial with a sample business;
  account hierarchy set up from templates.
