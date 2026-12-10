# Brief: Reusable EUI components from the pattern screenshots

Run: `dev/design/runs/2026-12-10-eui-patterns/`
Request of the developer (verbatim): "create design patterns from the screenshots showing eui
components"

Later additions of the developer:

- "Can we create reusable eui components?"
- "PT-10: this is meant as a basis table for listing of all kinds - includes header and
  surrounding elements like buttons. Contents and elements appear based on the data type"
- "On blog-elastic-first-avg-latency.png we see on the left side a column with a menu exactly how
  I want it. Create a rule that always https://eui.elastic.co/ needs to be consulted"
- "Going forward after creation of the components, I'd like to rebuild the existing prototype
  based on the new components"

The four screenshots are not in the repository (decision R1-Q3). `research.md` describes
them in text.

## Classification (step 1 of develop)

- UI class: K3
- Reason: the request first was a change of the pattern catalog only (K0). With reusable
  components and a catalog page that shows them, it adds a new page (`classify.md`, question 1).
- Surfaces: report UI (new package `plugin/ui/`, later the rebuilt report UI prototype)
- Logic part (PT-0): no

## Context (step 2)

- Cores read: `dev/design-standard.md` yes, `dev/language-standard.md` yes
- Modules loaded: design `pages`, `flows`, `status`, `charts`, `implementation`; language `text`,
  `numbers`
- Candidate patterns: PT-1 (overview page, for the later rebuild), PT-2, PT-4, PT-5, PT-6 (their
  lists become configurations of PT-10), new PT-7 to PT-11 (`plan.md`, section 2)
