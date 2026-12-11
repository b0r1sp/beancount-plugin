# Connection of plugin/ui to the book

Question of the developer, 2026-12-11: "How do we connect the UI to the data or book?"

This question is outside the spec of the list query syntax. The search runs in memory on the items
that a page has. A separate spec decides the connection.

## Facts

| Fact | Source, read 2026-12-11 |
| --- | --- |
| No server serves `plugin/ui/` today. The catalog page has demo data. | Spec #41, "Out of scope"; `plugin/ui/README.md` |
| The end user uses the plugin in the Claude desktop app only. | Issue #35, `docs/README.md` |
| The MCP server is Python (`mcp>=1.28,<2`, FastMCP). It reads the book with beancount and beanquery. | `plugin/pyproject.toml` |
| MCP Apps: a tool has `_meta.ui.resourceUri` with a `ui://` resource. The resource has the MIME type `text/html;profile=mcp-app` and a full HTML5 document. The view calls server tools with `tools/call` over postMessage (`app.callServerTool` in the SDK). `_meta.ui.visibility` `"app"` hides a tool from the model. | `modelcontextprotocol.io/docs/extensions/apps`, `github.com/modelcontextprotocol/ext-apps` (Apache 2.0), specification `2026-01-26/apps.mdx` |
| The view runs in a sandboxed iframe. Default CSP: `default-src 'none'`, `connect-src 'none'`. External scripts, styles, fonts and requests only from the domains in `_meta.ui.csp`. | Same specification |
| The quickstart bundles the view into one HTML file with `vite-plugin-singlefile`. The specification does not require one file. React works (`@modelcontextprotocol/ext-apps/react`). | ext-apps quickstart and README |
| Claude desktop, claude.ai and Cowork show interactive connectors: inline card, side panel, full screen. Mobile not yet. | `support.claude.com/en/articles/13454812-use-interactive-connectors-in-claude` |
| Not found: a statement that a local (stdio) MCP server of a plugin can show an MCP App in the Claude desktop app; a size limit of the HTML resource; an MCP Apps helper in the Python SDK. | Same pages |
| The Python SDK `mcp` 1.30.0 (FastMCP) accepts `meta` on `tool()` and `resource()`. The server can set `_meta.ui` and the MIME type without a helper. | Probe of the installed package, `mcp/server/fastmcp/server.py` |
| Fava starts a local web server: `fava ledger.beancount`, then `http://localhost:5000`. | `github.com/beancount/fava` README |

## Options

| Option | How it works | For | Against |
| --- | --- | --- | --- |
| A: MCP App | A tool, for example `open_book_view`, opens `ui://beancount/app`. The resource is the build of `plugin/ui/` as one HTML file. The view gets its data from read tools that return JSON (`list_transactions`, `list_rules`, …) with `visibility: ["app"]`. A change goes through a write tool after the click of the end user. | The one mode of #35: the view is in the Claude desktop app, next to the chat. No port, no second process. Claude and the view use the same tools. | Not verified for a local plugin server. The EUI build is large (size limit unknown). Fonts must be in the file (CSP). The space in the chat is small; full screen helps. |
| B: Local web server | A tool starts an HTTP server on `127.0.0.1` with a random port and a token. It serves `plugin/ui/dist/` and a JSON API. The end user opens the page in the browser, as with Fava. | A full browser page, links, bookmarks, no size limit. Known model (Fava). | A second process: start, stop, port. Security: token, CSRF, only local. The page is outside the Claude desktop app (#35). |
| C: Static export | `generate_report` writes the build of `plugin/ui/` with the data as JSON in the file, as the HTML report does today. | Simple, offline, can be shared. | Read only. The data is old after the next change of the book. No actions. |

## Recommendation

1. Define one data interface in `plugin/ui/` first: a `DataSource` with typed functions
   (`transactions()`, `rules()`, …). The demo data implements it. A, B and C implement it later.
   The components do not know where the data comes from.
2. Select option A, after a spike ticket that proves 3 points in the Claude desktop app with the
   plugin server (stdio): the view shows, `callServerTool` gets JSON from the book, and the size of
   the EUI build is accepted.
3. If the spike fails, select C for the read-only views and B for the views with actions.
4. Write the connection as its own spec, or as a part of spec #37 (switch between books in the UI):
   both need the same state of the UI.

## Server of option A

Question of the developer, 2026-12-11: "Are we using the existing MCP of the plugin?"

Answer: yes. Option A uses the existing server `beancount` (`plugin/.mcp.json`, `uv run beancount-mcp`,
`FastMCP("beancount")` in `plugin/mcp/beancount_mcp/server.py`). It has 25 tools, 1 prompt and
1 resource today. Option A adds to it:

1. One resource `ui://beancount/app` with the MIME type `text/html;profile=mcp-app`. It returns
   the single-file build of `plugin/ui/`.
2. One tool that opens the view, with `meta={"ui": {"resourceUri": "ui://beancount/app"}}`.
3. Read tools that return JSON for the view, with `visibility: ["app"]` if Claude does not need
   them. The existing tools (`run_query`, `list_rules`, …) stay as they are.

Consequences:

- The end user has no Node.js. The plugin must ship the built HTML file as package data of
  `beancount_mcp` (`[tool.setuptools.package-data]` in `plugin/pyproject.toml`). Open: commit the
  build, or build it in a release step.
- The server instructions say: show a change and wait for a "yes" before a write. In the view, the
  click of the end user on the action is the "yes". A write tool for the view has
  `visibility: ["app"]`, so Claude cannot call it without the chat rule.

## Decision of the developer

2026-12-11: the UI runs in the browser, not as an MCP App. The connection is a separate spec:
issue #71 "Spec: Open the views of plugin/ui in the browser with the data of the book". The
options A to C above are its research. Option A is not selected.
