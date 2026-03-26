# Documentation Templates

Templates for all documentation needs.

---

## 1. docs/README.md (Documentation Root)

Use for: the entry point for all documentation in a repo. Created during baseline audit.

```
# {Project Name} Documentation

Technical documentation for {project description}.

> For documentation organization, authority map, and folder rules, see **[structure.md](structure.md)**.

---

## Quick Links

| Document                          | Description                          |
| --------------------------------- | ------------------------------------ |
| [Structure](structure.md)         | Documentation entry point and rules  |
| [Setup](operations/setup.md)      | Installation and configuration guide |

---

## Architecture

System design, patterns, and technical decisions.

- [system-design.md](architecture/system-design.md) - High-level system architecture
{list all architecture docs}

---

## Features

Living reference docs for implemented features (how things currently work).

- [feature-name.md](features/feature-name.md) - Feature description
{list all feature docs}

---

## Operations

How to run, develop, and deploy.

- [setup.md](operations/setup.md) - Installation and configuration guide
{list all operations docs}

---

## History

Everything frozen or append-only.

- [CHANGELOG.md](history/CHANGELOG.md) - Master changelog index
- [changelog/](history/changelog/) - Individual changelog entries
- [plans/](history/plans/) - Historical implementation plans
- [backlog.md](history/backlog.md) - Tracked work items and technical debt

---

## Contributing

See [CLAUDE.md](../CLAUDE.md) for documentation guidelines.
```

---

## 2. docs/structure.md (Authority Map)

Use for: defining which folder owns which topic and how docs are maintained.

```
# Documentation Structure

> This file is the entry point for understanding the docs folder.

## Authority Map

Each topic has one canonical location. Read from here, not from plans or changelogs.

| Topic | Authority | Key Files |
| ----- | --------- | --------- |
| System architecture | `docs/architecture/` | {key files} |
| Feature behavior | `docs/features/` | {key files} |
| Setup & development | `docs/operations/` | {key files} |
| Historical plans | `docs/history/plans/` | YYYY-MM-DD-name.md |
| Change records | `docs/history/changelog/` | Individual entries |
| Backlog | `docs/history/` | backlog.md |

## Document Lifecycle

Plan (Status: Draft) → Implementation → Feature Doc or Architecture Update → Changelog Entry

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
| {today} | Initial baseline — 4-folder structure established |
```

---

## 3. Feature Ownership Frontmatter

Use for: every feature doc in `docs/features/`. Declares which source files this doc is authoritative for.

```yaml
---
owns:
  - src/feature-name/**
  - app/feature-name/**
touches:
  - src/shared/utils/feature-helper.js
depends_on:
  - docs/architecture/system-design.md
---
```

- `owns`: Glob patterns for files this feature doc is the canonical reference for
- `touches`: Files this feature interacts with but doesn't own
- `depends_on`: Other docs that must be read for full context

---

## 4. Scaffold Files (create if missing)

These standard files must exist after every baseline. Create them with these scaffolds if the repo doesn't already have them.

### docs/history/CHANGELOG.md

```
# Changelog

All notable changes to {Project Name} will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

{entries added here as work proceeds}

---

## Links

- [Setup Guide](../operations/setup.md)
- [Architecture](../architecture/)

---

## How to Update This Changelog

1. Create a dated change file in `docs/history/changelog/`:
   `docs/history/changelog/YYYY-MM-DD-feature-name.md`

2. Update this CHANGELOG.md with a high-level summary linking to the detail file

3. Follow Keep a Changelog categories:
   - **Added** for new features
   - **Changed** for changes in existing functionality
   - **Deprecated** for soon-to-be removed features
   - **Removed** for now removed features
   - **Fixed** for bug fixes
   - **Security** for security improvements
```

### docs/history/backlog.md

```
# Backlog

Tracked work items, technical debt, and planned improvements. Append new items under the appropriate priority.

---

## Format

- **[P0]** Description — discovered during [plan-name]

---

## P0 — Critical

{items here}

## P1 — High

{items here}

## P2 — Medium

{items here}

## P3 — Low

{items here}
```

### docs/memory/index.md

```
---
type: cross-session-learnings
description: Shared knowledge accumulated across agent sessions. All agents should consult and update this file.
---

# Cross-Session Learnings

## Documentation Baseline

- **Baselined:** {today}
- **Structure:** 4-folder (architecture, features, operations, history)

## Learnings

{Agents append learnings here as they discover gotchas, patterns, and architecture notes}
```

---

## 5. docs/operations/guardrails.md (Cascading Failure Boundaries)

Use for: documenting contracts, shapes, and coupling points where a change in one module silently breaks another. Created during baseline audit. Updated when new cross-module contracts are discovered.

### What belongs in guardrails

A guardrail is something where **the failure is silent and crosses module boundaries**. The developer working in module A has no reason to know that module B will break. No import error, no runtime exception — just wrong behavior.

Test: "If an agent edits this while working on a single feature, could it silently break something in a different feature?" If yes, it's a guardrail.

**Include:**

- **Shared state shapes** — Redux store slices, persisted state, global context. Any shape that multiple modules read. Document every key, its type, and what reads it. Call out which slices are persisted and how rehydration handles shape changes (e.g., new fields become `undefined` for existing users).
- **Entity registration checklists** — When adding a new entity/resource type requires touching N files across N modules to avoid silent data loss. List every file and what breaks if skipped.
- **Cross-entity references by value** — When entity A stores entity B's identifier (slug, name, ID) as a plain value with no referential integrity. Document which fields reference what, and that renaming the target never propagates to the source.
- **Format contracts** — When two systems produce identifiers in different formats (e.g., server returns `[a-z0-9]+`, client generates `[a-z0-9_]+`). Document both formats, where each is used, and what breaks on mismatch (e.g., lookup by key returns `undefined`, key-splitting logic produces wrong matches).
- **Cross-module string coupling** — Action types, event names, status enums, or document type strings referenced by raw string literal instead of imported constant. List every file that hard-codes the string and what breaks if the source is renamed.
- **Pipeline ordering dependencies** — Multi-step pipelines where Step N assumes Step N-1 has already written data to shared state. Document the implicit dependency and what happens if ordering changes (silent quality degradation vs. hard failure vs. hang).
- **Completion signal contracts** — When modules communicate via return values, status fields, or Redux state transitions. Document the expected shape/type (e.g., `Promise<boolean>`, status enum values) and what happens if the contract changes (e.g., returning `undefined` instead of `true` causes permanent "failed" status).
- **Host/plugin contracts** — Config objects consumed by a framework/host where some fields are validated and others aren't. Document which fields are unvalidated and what breaks silently if they change.
- **Persistence shape safety** — How the persistence layer handles schema evolution. Document what happens when you add, remove, or rename a field in persisted state (e.g., no migration → stale data, new fields default to `undefined`).

**Exclude:**

- Module-internal architecture (well-encapsulated, no cross-module blast radius)
- Authentication/authorization flows (behind adapters, feature code doesn't touch them)
- Hook taxonomies and API reference (useful docs, but not guardrails — they don't cause cascading failures)
- Networking details (WebSocket, HTTP client setup) — unless the event routing has cross-module string coupling
- Feature folder conventions and code style (conventions, not breakage vectors)
- Anything where failure produces an import error, a clear runtime exception, or a visible UI error — those are self-diagnosing and don't need guardrails

### How to research guardrails

When creating or updating `docs/operations/guardrails.md`, use sub-agents to investigate:

1. **Shared state consumers** — For each Redux slice/context, find all files that read from it. Flag any file reading a slice it doesn't own (cross-module dependency).
2. **String-coupled actions** — Grep for Redux action type strings referenced as raw strings rather than imported constants. These are invisible breakage points.
3. **Entity lifecycle** — For each entity type, trace the full lifecycle: creation → change tracking → save payload → API → server. Identify every file that must be touched to support a new entity type.
4. **Identifier format mismatches** — Compare how identifiers are generated (server vs. client) and how they're used as keys. Look for format divergence.
5. **Pipeline data dependencies** — For multi-step processes, check what each step reads from shared state and what previous step wrote it. Test: "If I reorder these steps, does it fail loudly or silently?"
6. **Persistence rehydration** — Check what reconciler is used, whether transforms exist, and what happens to existing users when a persisted shape changes.

### Template

```markdown
# Guardrails

Things that silently break across modules if touched wrong. Each section explains what the contract is, where it's consumed, and what goes wrong if violated.

---

## 1. [Contract Name]

[One-line description of what this contract governs.]

### The contract

[Describe the shape, format, or protocol. Show code if it's a data shape.]

### Where it's consumed

[Table or list of every file/module that depends on this contract.]

### What breaks if violated

[Specific failure modes. "Silent data loss", "lookup returns undefined", "pipeline hangs", etc.]

### Checklist (if applicable)

[Step-by-step list of files to touch when extending this contract. Mark which steps cause silent failures if skipped.]

---

## N. [Next Contract]

...

---

## Reference: [Shapes / Enums / Defaults]

[Put stable reference material (store shapes, entity defaults, API envelopes) at the bottom. These support the guardrails above but aren't guardrails themselves.]
```

---

## 6. Module Documentation

Use for: features, data flows, Redux state, architecture, APIs.

For feature docs in `docs/features/`, always prepend ownership frontmatter before the content. See SKILL.md "Frontmatter Derivation" for how to populate values.

```
---
owns:
  - src/feature-name/**
touches:
  - src/shared/utils/helper.js
depends_on:
  - docs/features/related-feature.md
---

# [Module Name]

**Goal:** [One-line purpose]

## Architecture

[ASCII diagram — see style-guide.md for box-drawing pattern]

## Key Functions

### `functionName(param1, param2)`
**Goal:** What it accomplishes
**Input:**
- `param1` (type) - Description
- `param2` (type) - Description
**Output:** Return type and shape
**Side Effects:** DB writes, API calls, state updates

### `hookName(config)`
**Goal:** What it provides
**Returns:** `{ data, loading, error }`
**Triggers:** On mount, on change, manual

## State

**Frontend (at persistence):**
{
  "data": [],
  "changes": { "added": [], "updated": [], "removed": [] }
  // "cache": {}  // UNUSED: Deprecated
}

**Storage:** localStorage `app_state`

**Backend:**
model Resource {
  id        String   @id
  data      Json
  // oldField String?  // UNUSED: Legacy
}

**API Shape:**
{ "status": 1, "data": {...} }

## Redux (if applicable)

**Slice:** `sliceName`

**Actions:**
- `setData(payload)` - Replace all data
- `upsertItem(item)` - Add or update single item

**Selectors:**
- `selectAll(state)` → `Array<Item>`
- `selectById(state, id)` → `Item | undefined`

## Files

- `src/path/to/main.js` - Core logic
- `src/path/to/hooks.js` - React hooks
```

---

## 7. Changelog

Use for: recording code changes with function-level detail.

```
# YYYY-MM-DD - [Title]

## Summary

Brief description of what changed and why.

## Changes

### Added
- `newFunction(params)` in `path/to/file.js`
  - Purpose: What it does
  - Used by: Where it's called

### Modified
- `existingFunction()` in `path/to/file.js`
  - Changed: What's different
  - Reason: Why it changed
  - Migration: What callers must do

### Removed
- `oldFunction()` from `path/to/file.js`
  - Replaced by: `newFunction()`

## Breaking Changes

⚠️ **[Change description]**
- Old: Previous behavior
- New: Current behavior
- Impact: What breaks
- Migration: How to fix

## Migration Steps

- [ ] Step 1
- [ ] Step 2

## Files Changed

- `src/path/file1.js` - Core changes
- `src/path/file2.js` - Supporting updates
```

---

## 8. Protected Files

Use for: documenting critical files that need approval before modification.

```
# Protected Files

Critical files requiring approval before modification.

## File List

# Category 1 - Description
path/to/critical/file1.js
path/to/critical/file2.js

# Category 2 - Description
path/to/another/file.js

## Risk Summary

| Category   | Risk if Broken  |
|------------|-----------------|
| Category 1 | Specific impact |
| Category 2 | Specific impact |

## Critical Logic

### Category 1: [Name]

**Purpose:** What these files do

**Key Functions:**

| Function   | Input | Output | Purpose        |
|------------|-------|--------|----------------|
| `func1()`  | Type  | Type   | What it does   |
| `func2()`  | Type  | Type   | What it does   |

**Critical Behavior:**
- Important point 1
- Important point 2
```
