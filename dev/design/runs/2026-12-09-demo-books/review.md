# Review: Test data for each target group, offered by /beancount:init

## 1. Automatic check

Command: `python3 tools/check_ui_standard.py <files>`
Result: not applicable. The run changed no UI file; the texts are models in `plan.md`. Phase B runs
the checker on `plugin/commands/init.md` and the messages of the new tool.

## 2. Checklist

Answers of the sub-agent with a fresh context (2026-12-10), after the repair:

- UI class correct: yes, K2 (a step of an existing flow).
- Each module of the load matrix loaded: yes after the repair; `glossary.md` (merged with PR #34) added.
- Pattern and base from the plan: yes, PT-0.
- German (Austria), sentence case: yes after R12, R13.
- Verb and noun on each action: yes.
- Format of section 17: yes; count „1.234".
- No AP-1 to AP-15: yes.
- Empty state (ST-1): yes; an empty own book gets the next command, a Testbuch is never empty.
- Error pattern by type: yes after R9.
- Preview (FL-6): yes after R4 (the consequence before the copy).
- Confirmation or undo (FL-1): not applicable after Q37 (no delete in this spec).
- Glossary terms (V-11): yes after R1, R2.
- Render and look: not applicable, no prototype (Q35).

## 3. Review with a fresh context

| # | File and line | Rule | Finding | Repair | Status |
| --- | --- | --- | --- | --- | --- |
| R1 | plan.md §4 | V-11 | „Privat", „Projekt" instead of the target group names | Kleinunternehmen, Private, Projektmanager | repaired |
| R2 | plan.md §4 | V-11 | „Buch", „Testbuch", „Testdaten" for the same things | glossary term for a book; „Testbuch" only (Q36) | repaired |
| R3 | plan.md §4 | P-5, V-14 | questions inline, no recommendation | numbered lists, „(empfohlen)" (Q33) | repaired |
| R4 | plan.md §4 | V-14, FL-6 | consequence of the Testbuch not told | „Consequence" text before the copy | repaired |
| R5 | plan.md §4 | V-15, H-1 | „<Pfad>" placeholder; no way back without an own book | real path; `/beancount:init` | repaired |
| R6 | plan.md §3 | H-1 | 3 next commands | one next step | repaired |
| R7 | plan.md §4 | E-14 | „Testbuch öffnen" without how | command with the path | repaired |
| R8 | plan.md §3 | H-3 | an existing Testbuch shown as an error | offered as the recommended option | repaired |
| R9 | plan.md §4 | CR-5, E-1 to E-4 | no error type, one refusal only | 3 errors with type | repaired |
| R10 | plan.md §4 | L-8 | ellipsis for a path | real path | repaired |
| R11 | plan.md §5 | FL-1, FL-2 | delete of the demo directory without actor and confirmation | out of scope, spec #37 (Q37) | repaired |
| R12 | plan.md §3 | CR-1 | reused step: „My Books", USD | glossary term, EUR (Q38) | repaired |
| R13 | plan.md §3 | CR-1, V-11 | reused step: English group headings | German headings (Q38) | repaired |
| R14 | plan.md §3 | — | an existing book skipped steps 2 to 4, against Q29 | questions also when a book exists | repaired |

## Gaps in the standard

- „du" (Q32) and the choice in the chat (Q33) are not rules yet. Q33 needs the case without a
  recommendation (the target group question).
- E-15 to E-18 are page patterns; no pattern for an error in a chat answer or a tool message.
- FL-1 to FL-3 assume a dialog; no rule for a confirmation in the chat.
- The glossary has no term for test data, Buchung, Assets or Liabilities.
- Section 17 has no format for plain counts (F-13 names the type only).
- `dev/design/patterns.md`, PT-0, names a module `errors`; the module is `messages`.
- `classify.md` K2 asks for a prototype in an existing page; a chat flow has no page (Q35).
- P-2 has no maximum number of choices.
- No rule for paths, commands and placeholders in UI text.

## Render and look

- not applicable, no prototype (Q35).
