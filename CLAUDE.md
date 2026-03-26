# Agent Instructions

This file defines how AI agents (Claude, GPT, etc.) should work on this project.

---

## Getting Started

- Read **[`docs/README.md`](docs/README.md)** for documentation root (architecture, features, operations)
- Read **[`docs/memory/`](docs/memory/)** for agent memory files (one per agent)
- Ignore **[`README.md`](README.md)** – it's for human reference only
- Check **[`package.json`](package.json)** for available npm commands
- Look at similar modules/files and follow existing patterns

> **If you are a Claude agent** (for example, `claude-4.5-sonnet`) — other agents ignore:
> Check **[`.claude/rules/`](.claude/rules/)** for specialized instructions (automatically loaded into memory)
> Skip the next step — `.github/instructions/` contains the same files as `.claude/rules/`

- Review **[`.github/instructions/`](.github/instructions/)** for coding conventions (Claude agents: see note above)

---

## Workflows

For new features or new systems, enter **Spec Mode** before Plan Mode.

### Spec Mode → Plan Mode → Completion

1. **Spec Mode**: Create or update a feature spec in `docs/features/{feature}.md`. Use the **`spec-mode`** agent (`.claude/agents/spec-mode.md`) for codebase research. Interview the user about requirements and scope. Present the spec for approval before proceeding.

2. **Plan Mode**: Once the spec is approved, create a plan in `docs/history/plans/YYYY-MM-DD-feature-name.md`. Link back to the feature spec in the **Background** section.

3. **Completion**: When a plan is fully implemented:
    - Mark the plan `Status: Complete` in `docs/history/plans/`
    - Use `docs/routing.md` to find docs affected by the changes. Update them — or create new ones if the feature has no doc yet.

For **Product-level** work (new systems, unclear scope), the spec should also include: problem statement, key hypotheses, and open questions.

`docs/features/` is _what_ we're building (lives on as documentation). `docs/history/plans/` is _how_ we built it (historical record).

### Context Routing

Before modifying code in an unfamiliar area:

1. Read **[`docs/routing.md`](docs/routing.md)** for file-pattern → doc/agent mapping
2. Check **[`docs/OWNERSHIP_INDEX.md`](docs/OWNERSHIP_INDEX.md)** for the owning feature doc — read it before making changes
3. If a `docs/memory/` file exists for the domain you're working in, read it for domain knowledge and failure modes

When you discover patterns, failure modes, or domain knowledge during a session, update the relevant `docs/memory/` file.

### Out-of-Scope Discovery

When implementing a plan, if you discover work that is important but outside the current plan's scope:

- Append it to `docs/history/backlog.md` under the appropriate priority (P0-P3)
- Format: `- **[P1]** Description — discovered during [plan-name]`
- Do NOT ask permission. Just append and mention it in your response.

### Doc Ownership

Any doc that owns code paths must include YAML frontmatter with `owns`, `touches`, and `depends_on` fields — not just `docs/features/` but also domain folders (`core/`, `backend/`, `app-editor/`, etc.).
The spec-mode agent checks for ownership conflicts during research. If conflicts are found, address them in the spec before proceeding.

---

## Boundaries & Defaults

Unless explicitly requested:

❌ **Tests** – Never generate, update, or modify test files.
❌ **Dependencies** – Never upgrade frameworks, libraries, or dependencies.
❌ **Compatibility** – Never maintain backward compatibility unless specified.
❌ **Browser Automation** – Never use "Claude in Chrome" (CDP/MCP browser tools) unless the user explicitly requests it.
❌ **Protected Files** – Never modify these read-only files:
`AGENTS.md`, `.github/instructions/`, `.github/prompts/`, `docs/operations/protected-files.md`
✅ **Documentation** – Keep `docs/` updated when code changes affect documented behavior.
⚠️ **Plans** – When a plan is approved and ready for execution, copy the plan file into `docs/history/plans/` (as `YYYY-MM-DD-feature-name.md`) before starting implementation.
⚠️ **Tool Issues** – If any CLI tool, shell alias, or MCP tool behaves unexpectedly (syntax errors, silent failures, wrong defaults), report the exact tool name, command, and error to the user so they can fix or remove the underlying library.

---

## File Structure

- Add file path at top of each file:
  `// src/modules/example.js - Module for handling user authentication`
- Add a 1-line function description as a comment above each function:
  `// Extract JWT token from request based on endpoint type`
- Keep related code together in a logical hierarchy.
- No inline comments that restate obvious code. No commented-out code. If a block of code needs a comment to be understandable, refactor for clarity instead.

---

## Documentation

- **[`docs/README.md`](docs/README.md)** – Documentation root (start here for all docs)
- Only `CLAUDE.md`, `AGENTS.md`, and `README.md` are allowed in the repository root
- One canonical source per topic — link, don't copy

### Folder Structure

Domain-specific folders (e.g., `core/`, `backend/`, `packages/`, `ai-agents/`, `app-editor/`, `page-editor/`) are discovered via **[`docs/routing.md`](docs/routing.md)**. The procedural folders below are fixed:

| Folder               | Purpose                                          | Mutability            |
| -------------------- | ------------------------------------------------ | --------------------- |
| `docs/features/`     | How implemented features work today              | Living                |
| `docs/operations/`   | Setup, development, deployment                   | Living                |
| `docs/history/`      | Plans, changelogs, backlog                       | Frozen or append-only |
| `docs/memory/`       | Agent memory files                               | Living                |
| `docs/tests/`        | Test plans and automation                        | Living                |

### Naming & Lifecycle

- Features: `kebab-case.md` — living reference, status `Active`
- Plans: `YYYY-MM-DD-kebab-case.md` — frozen after `Complete` or `Abandoned`
- Changelogs: `YYYY-MM-DD-kebab-case.md` — append-only
- Memory: `{agent-name}.md` — agent-maintained

### Documentation Maintenance

- **Prerequisite**: Before creating changelogs, feature docs, or plans, check that `docs/memory/index.md` exists and records a baseline. If not, prompt the user to baseline docs first.
- After plan completion: create `docs/history/changelog/` entry + update `CHANGELOG.md` (no confirmation needed)
- Update related docs affected by the changes (use `docs/routing.md` to find the right files)
- Non-plan changes (refactors, bug fixes, API changes): prompt user first
- Multi-commit changes: include `Commits: abc1234, def5678`
- Missing `docs/README.md`: create a documentation index

### Keeping the Loop Tight

When you create, move, or delete a doc:
- Update **[`docs/routing.md`](docs/routing.md)** — file-pattern routes and keyword routes
- Update **[`docs/README.md`](docs/README.md)** — add/remove the doc's entry
- If creating a new top-level domain folder: add it to routing.md's **Top-Level Folders** table

When you move or rename source files:
- Check `owns`/`touches` frontmatter in the owning doc (find it via `docs/routing.md` or `docs/OWNERSHIP_INDEX.md`) — update paths to match the new locations

When you create a new doc that owns code:
- Add `owns`, `touches`, `depends_on` YAML frontmatter
- Verify `owns` globs don't conflict with existing docs (check `docs/OWNERSHIP_INDEX.md`)
