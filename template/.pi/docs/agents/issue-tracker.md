# Issue Tracker: Local Markdown

Issues and specs for this repository are Markdown files under `.scratch/`. A spec may also be called a PRD.

## Layout and conventions

- One feature per directory: `.scratch/<feature-slug>/`.
- The spec is `.scratch/<feature-slug>/spec.md`.
- Implementation issues live one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`. Never combine all tickets into one file.
- Triage state is recorded as a `Status:` line near the top of each issue file. The role strings are defined in [triage-labels.md](triage-labels.md).
- Comments and conversation history append at the bottom of the issue file under a `## Comments` heading.

## Skill operations

- **Publish to the issue tracker**: create a new Markdown file under `.scratch/<feature-slug>/`, creating the directory when needed.
- **Fetch the relevant ticket**: read the referenced file. The user will normally provide the path or issue number.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `.scratch/<effort>/map.md` holds the Notes, Decisions-so-far, and Fog sections.
- **Child ticket**: `.scratch/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records `research`, `prototype`, `grilling`, or `task`; a `Status:` line records `claimed` or `resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every listed ticket file is `resolved`.
- **Frontier**: scan `.scratch/<effort>/issues/` for files that are open, unblocked, and unclaimed; the lowest-numbered ticket wins.
- **Claim**: set `Status: claimed` and save before doing any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist and link) to the map's Decisions-so-far section in `map.md`.
