# Domain Docs

How skills read this repo's domain documentation.

- Read `CONTEXT.md` at the repo root when it exists. `CONTEXT-MAP.md` points at one `CONTEXT.md` per context; read the ones relevant to the topic.
- Read the ADRs under `doc/adr/` that touch the area you're about to work in. Multi-context repos also keep `src/<context>/doc/adr/`.
- A missing file is not a finding: proceed silently, and let `/domain-modeling` create it once a term or decision actually resolves.
- Name domain concepts with the glossary's term — issue titles, refactor proposals, hypotheses, test names. A concept the glossary lacks is either language the project doesn't use, or a gap worth noting for `/domain-modeling`.
- If your output contradicts an ADR, surface it:

> _Contradicts ADR-0007 (event-sourced orders) — but worth reopening because…_
