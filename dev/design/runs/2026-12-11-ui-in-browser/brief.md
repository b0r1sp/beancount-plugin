# Brief: Open the views of plugin/ui in the browser with the data of the book

Run: `dev/design/runs/2026-12-11-ui-in-browser/`
Request of the developer (verbatim): "/develop https://github.com/b0r1sp/beancount-plugin/issues/71"
Spec: #71 (placeholder, phase A not started before this run).

## Classification (step 1 of develop)

- UI class: K3
- Reason: question 1 of `classify.md` is "yes". The end user gets a new page: a browser page that
  shows the lists "Buchungen" and "Regeln" with the data of the own book. Today only a catalog
  page for developers with demo data exists. The views themselves stay the same (spec #71, "Out of
  scope"), but the page has new states: loading, "book not reachable", "no book", "data changed".
- Surfaces: chat answer (the command or tool that opens the page tells the URL), tool message,
  a new browser page built from `plugin/ui/`.
- Logic part (PT-0): yes. A local HTTP server in the MCP server process, a JSON API that reads the
  book, the shipping of the built page as package data, the detection of a change of the book.

## Context (step 2)

- Cores read: `dev/design-standard.md` yes, `dev/language-standard.md` yes
- Modules loaded: design `pages`, `flows`, `status`, `implementation`; language `text`,
  `numbers`, `messages`. Not loaded: `charts` (the scope has no chart), `prevention` (no input
  form), `help` (no new syntax), `glossary` (loaded in step 5 if a new term appears).
- Candidate patterns:
  - PT-0: the server, the API and the command that opens the page.
  - PT-11: the frame of the page (`AppFrame`).
  - PT-10: the lists "Buchungen" and "Regeln" (`ListPage`, `ListTable`).
  - PT-8: the details of a transaction (`DetailFlyout`), if the scope keeps it.
