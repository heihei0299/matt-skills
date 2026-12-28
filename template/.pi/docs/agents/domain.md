# Domain Docs

How engineering skills consume this repository's domain documentation while exploring and changing the codebase.

## Before exploring

- Read [CONTEXT.md](../../CONTEXT.md) at the repository root, or `CONTEXT-MAP.md` when present and pointing to one `CONTEXT.md` per context; read each context relevant to the task.
- Read the ADRs under `doc/adr/` that touch the area, and in a multi-context repository also check `src/<context>/doc/adr/`.
- If these files do not exist, proceed silently. Do not flag their absence or suggest creating them upfront; `/domain-modeling` creates them when terms or decisions are actually resolved.

## File structure

Single-context repository:

```
/
├── CONTEXT.md
├── doc/adr/
│   ├── 0001-event-sourced-orders.md
│   └── 0002-postgres-for-write-model.md
└── src/
```

Multi-context repository, identified by `CONTEXT-MAP.md` at the root:

```
/
├── CONTEXT-MAP.md
├── doc/adr/                          ← system-wide decisions
└── src/
    ├── ordering/
    │   ├── CONTEXT.md
    │   └── doc/adr/                  ← context-specific decisions
    └── billing/
        ├── CONTEXT.md
        └── doc/adr/
```

## Use the glossary's vocabulary

When an issue title, refactor proposal, hypothesis, or test name refers to a domain concept, use the term defined in `CONTEXT.md`. Do not drift to the synonyms that the glossary explicitly avoids.

If the needed concept is missing from the glossary, treat that as a signal: either the output is inventing language the project does not use, or there is a real vocabulary gap to note for `/domain-modeling`.

## Flag ADR conflicts

When a proposed change contradicts an existing ADR, surface the conflict explicitly instead of silently overriding the decision:

> _Contradicts ADR-0007 (event-sourced orders) — but worth reopening because…_
