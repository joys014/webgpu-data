# Documentation Structure

> This file is the entry point for understanding the docs folder.

## Authority Map

Each topic has one canonical location. Read from here, not from plans or changelogs.

| Topic | Authority | Key Files |
| ----- | --------- | --------- |
| System architecture | `docs/architecture/` | system-design.md |
| Feature behavior | `docs/features/` | gpu-table-core.md, gpu-table-react.md |
| Setup & development | `docs/operations/` | setup.md |
| Historical plans | `docs/history/plans/` | YYYY-MM-DD-name.md |
| Change records | `docs/history/changelog/` | Individual entries |
| Backlog | `docs/history/` | backlog.md |

## Document Lifecycle

Plan (Status: Draft) -> Implementation -> Feature Doc or Architecture Update -> Changelog Entry

- Plans freeze at completion — never updated to reflect current code
- Changelogs summarize + link to feature docs — no duplicated schemas
- Feature docs are the living reference — updated when code changes

## Folder Rules

- `docs/features/`: Living reference for implemented features. Each spec includes YAML frontmatter with `owns`, `touches`, `depends_on` fields declaring code ownership.
- `docs/architecture/`: System-wide patterns and technical decisions. Update when cross-cutting concerns change.
- `docs/operations/`: How-to procedures for setup, development, and deployment. Update when workflows change.
- `docs/history/plans/`: Historical. Must have `Status:` field. Never modify after completion.
- `docs/history/changelog/`: Historical. Append-only.
- `docs/history/backlog.md`: Tracked work items. Append new items under appropriate priority.

## Health Log

<!-- Updated by maintenance agent -->
| Date | Review Summary |
| ---- | -------------- |
| 2026-03-26 | Initial baseline — 4-folder structure established |
