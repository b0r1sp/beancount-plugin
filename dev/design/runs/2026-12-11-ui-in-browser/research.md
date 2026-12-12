# Research: Open the views of plugin/ui in the browser with the data of the book

Read on 2026-12-11. The options A to C are in `dev/design/runs/2026-12-11-list-query-syntax/connection.md`
on branch `claude/beautiful-lovelace-h0jgbn`. The developer excluded option A (spec #71, Q1).

## Repository

| Question | What exists (file, branch, tool or URL) | Decision | Reason |
| --- | --- | --- | --- |
| Where does the MCP server run? | `docs/learn.md`, "Where the plugin works": the Claude desktop app starts the server on the computer of the end user (stdio, `plugin/.mcp.json`). | reuse | A server on `127.0.0.1` in the same process is reachable from the browser of the same computer. |
| Which page frame? | `AppFrame` (PT-11), `plugin/ui/src/frame/AppFrame.tsx`, menu from `MenuConfig` | reuse | The views stay the same (spec #71, "Out of scope"). |
| Which lists? | `ListPage`, `ListTable` (PT-10); configurations `plugin/ui/src/demo/buchungen.ts`, `regeln.ts` | adapt | The configurations take a `DemoStore` and change memory. A page with book data needs configurations without demo actions (or with real actions, Q-open). |
| Details of a transaction | `DetailFlyout` (PT-8), `plugin/ui/src/catalog/BuchungDetails.tsx`, tab "Verlauf" | adapt or leave out | The tab "Verlauf" shows "Kategorie … durch Regel … gesetzt". The book does not record which rule set a category. |
| Data of "Buchungen" | Demo type `Buchung`: `date`, `payee`, `category` (short name), `amount`, `status` (`neu`, `offen`, `gebucht`), `memo`, `tags`. Book: `run_query` (BQL), flags `*` and `!`, account path, narration, tags, more than one posting. | adapt | The book has no status "neu". The flag `!` can map to "Offen", `*` to "Gebucht". A transaction with more than 2 postings has no single category. |
| Data of "Regeln" | Demo type `Regel`: `pattern`, `category`, `matches`, `status` (`aktiv`, `pausiert`). Book: `rules.status()` (`list_rules`): kind `iban`, `payee` or `text`, pattern, account, file, `problems`. | adapt | The book has no count of matches and no status "pausiert". It has the kind and the problems of a rule. |
| Write tools | `remove_rule`, `add_rule`, `add_transactions`, `revert` (git) in `server.py` | reuse later | Each write is a git commit, so "Rückgängig machen" works with `revert` (FL-1). |
| Report today | `generate_report` writes `reports/report-<date>.html` into the book folder; `/beancount:report` offers `open "<path>"` | model for option C | Static, old after the next change. |
| Size of the build | `npm run build` in `plugin/ui`: one JS file of 3.14 MB (695 kB gzip) | — | The build is the catalog page. A page with only 2 lists is probably smaller, but EUI is most of it. |
| Shipping | `plugin/pyproject.toml`, `[tool.setuptools.package-data]` ships fonts, `*.md`, demo books. `plugin/ui/.gitignore` ignores `dist/`. The plugin is installed from the git repository (`.claude-plugin/marketplace.json`). No release step exists. | build new | The end user has no Node.js. The built page must be in the repository or in a release artefact. |
| Book switch | Spec #37 (open, placeholder): the UI gets a global switch between books. `_book_source()` in `server.py`: `BEANCOUNT_BOOK` beats `~/.beancount/config.json`. | keep apart | The page reads the current book on each request. A switch is spec #37. |

## External sources

| Question | What exists | Decision | Reason |
| --- | --- | --- | --- |
| How does a local Beancount web UI start? | Fava `src/fava/cli.py`: `--host` default `localhost`, mapped to `127.0.0.1`; `--port` default 5000. | adapt | Bind to `127.0.0.1`. A fixed port can be in use; a random free port avoids it. |
| How does the page learn about a change? | Fava `src/fava/json_api.py`: endpoint `get_changed` at `/<bfile>/api/changed`, returns `ledger.changed()`; each response has `mtime`. `watchfiles` is a dependency. | adapt | An endpoint that returns a version of the book (git `HEAD` and the mtime of the files) is enough. Polling interval of the Fava frontend: not found. |
| Protection of a local server | Fava `cli.py` `_trusted_hosts`: "only allow requests for localhost by default to protect against DNS rebinding attacks". Fava `--read-only`: non-GET gives 401. No CSRF token and no authentication found. Jupyter Server: token in the URL (`?token=`) or header `Authorization: token`, then an `httponly` cookie; `check_host` gives 403 for a Host that is not `localhost` or a loopback address; `xsrf_cookies: True` for each non-GET request. | adapt | Read-only: Host check and a token. With actions: also an XSRF check, as Jupyter. |
| How is the frontend shipped? | Fava `pyproject.toml` and `hatch_build.py`: the build hook runs `npm install` and `npm run build`; `src/fava/static/*.js` is in `.gitignore` and only in the wheel. | not possible here | The plugin has no wheel and no release step; `uv run` installs from the source folder. |

## EUI pages (CR-15)

| Component | Page | Props and items that the design uses |
| --- | --- | --- |
| `EuiPageTemplate.EmptyPrompt` | `components/templates/page-template/` and `.../guidelines/` | Centers the prompt. "Do: Utilize the empty prompt as a loading state followed by an empty prompt styled as a error/empty state (or loaded content)." "Typically there should only be one EuiPageTemplate.EmptyPrompt when the whole page is empty or an error." "Don't: Temporarily showing content like the page headers when loading then removing those elements on error is jarring." "Do: Use the EuiCallOut components for stacking error messages alongside content." |
| `EuiEmptyPrompt` | `components/display/empty-prompt/` | `title`, `body`, `actions`, `iconType`, `color="danger"` for error states, `layout="vertical"` for 1 to 2 sentences. Loading: a loading component as `icon`. |
| `EuiCallOut` | `components/display/callout/` | `color="danger"` or `"warning"`, `iconType`, `title` always, `size="s"` for a permanent spot, one action. "Minimize the number of callouts per page." |
| `EuiSkeletonLoading` | `components/display/skeleton/` | `isLoading`, `loadingContent`, `loadedContent`, `contentAriaLabel`, one parent-level loading state. |
| `EuiGlobalToastList`, `EuiToast` | `components/display/toast/` | `toastLifeTimeMs` on the list; "Don't: Greet users with a toast when they open a page." (ST-7) |

## New references

Added to `dev/design/references.md` as REF-L1 to REF-L3.

- `github.com/beancount/fava`, `src/fava/cli.py`, `json_api.py`, `application.py`, `pyproject.toml`, read 2026-12-11.
- `github.com/jupyter-server/jupyter_server`, `serverapp.py`, `base/handlers.py`, `auth/login.py`, read 2026-12-11.
