# Brief: Test data for each target group, offered by /beancount:init

Run: `dev/design/runs/2026-12-09-demo-books/`
Request of the developer (verbatim): "we will need test data next" … "Die Test Daten sollen bei /init vorgeschlagen werden."

## Classification (step 1 of develop)

- UI class: K2
- Reason: the change adds a step to an existing flow, `/beancount:init` (`classify.md`, question 2).
- Surfaces: chat answer, tool message
- Logic part (PT-0): yes — three demo books as package data, the generators and the anonymizer
  that make them, a new MCP tool that copies a demo book into its own directory.

## Context (step 2)

- Cores read: `dev/design-standard.md` yes, `dev/language-standard.md` yes
- Modules loaded: design `flows`, `prevention`; language `text`, `numbers`, `messages`, `help`, `glossary` (after PR #34)
  (new term: target group). Not loaded: `pages`, `charts`, `status` (no page, no chart, no status);
  `implementation` (no view code; the chat answer comes from `plugin/commands/init.md`).
- Candidate patterns: PT-0 (function without a view: command, MCP tool, chat answer). No other
  pattern fits a choice in the chat.
