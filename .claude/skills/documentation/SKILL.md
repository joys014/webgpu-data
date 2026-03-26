---
name: documentation
description: Create and maintain technical documentation. Use when the user asks to (1) baseline, audit, or reorganize docs — enforces an opinionated 4-folder structure (architecture, features, operations, history) with ownership frontmatter and scaffold files, (2) document a feature or module, (3) create or update a changelog entry, (4) document data flows or Redux state, (5) add to protected files, (6) create or update guardrails (cascading failure boundaries), or (7) co-author any technical doc. Triggers on "document this", "create docs", "update changelog", "baseline docs", "audit docs", "add to protected files", "guardrails".
---

# Technical Documentation Skill

Document contracts and architecture, not implementation details. Show function signatures and API shapes — never paste full implementations (they rot fast). Use ASCII diagrams over prose for flows. Only document state at persistence boundaries (Redux persistence, DB schemas, API shapes), not component-level or transient state. Mark deprecated fields with `// UNUSED:` comments. Breaking changes belong in changelogs only, not module docs.

**No redirect docs.** When moving a doc to a new location, delete the old file entirely. Update all references (routing, ownership index, memory files, frontmatter `depends_on`, cross-doc links) to point to the new path. Never leave a stub file that says "Moved to X" — redirect docs rot, clutter the repo, and create false search hits.

---

## Decision Tree

```
User request
    │
    ├─ "Baseline/audit docs" ──────────▶ Baseline Audit (below)
    │
    ├─ "Document feature/module" ──────▶ Module Template
    │
    ├─ "Create/update changelog" ──────▶ Changelog Template
    │
    ├─ "Document data flow" ───────────▶ Module Template (Architecture section)
    │
    ├─ "Document Redux/state" ─────────▶ Module Template (State section)
    │
    ├─ "Add to protected files" ───────▶ Protected Files Template
    │
    ├─ "Create/update guardrails" ─────▶ Guardrails Template
    │
    ├─ "Update existing doc" ──────────▶ Preserve existing structure
    │
    └─ No template matches ────────────▶ Co-Authoring Workflow (below)
```

---

## Baseline Audit

When asked to "baseline", "audit", or "review" docs, enforce the canonical 4-folder documentation structure. This is an opinionated reorganization — the target structure is non-negotiable.

### Target Structure

```
docs/
├── README.md              # Documentation root — quick links table, section index
├── structure.md           # Authority map, folder rules, health log
├── CODEBASE_MAP.md        # Auto-generated directory map (optional)
├── faq.md                 # Common issues (optional)
├── architecture/          # System-wide decisions, patterns, technical references
│   └── core/              # Core module internals (auth, state, routing)
├── features/              # Living feature specs with ownership frontmatter
│   └── {feature}/         # Subfolder for deep features (e.g., editor/)
├── operations/            # Setup, development, deployment, CI/CD
│   └── guardrails.md      # Cascading failure boundaries (cross-module contracts)
├── history/               # Frozen/append-only records
│   ├── CHANGELOG.md       # Master changelog index
│   ├── changelog/         # Individual changelog entries
│   ├── plans/             # Historical implementation plans (Status field required)
│   └── backlog.md         # Tracked work items by priority (P0-P3)
├── memory/                # Agent memory files
└── tests/                 # Test plans and automation docs (optional)
```

### Workflow

**Step 1: Inventory existing docs**

Glob all markdown files in the repo. Categorize each file:

| Category | Matches | Target |
|----------|---------|--------|
| Architecture | System design, patterns, config, API specs, tech decisions | `docs/architecture/` |
| Features | How a feature works, user-facing behavior, data models | `docs/features/` |
| Operations | Setup, dev workflow, deployment, CI/CD, runbooks | `docs/operations/` |
| Plans | Implementation plans, proposals, RFCs | `docs/history/plans/` |
| Changelogs | Change records, release notes | `docs/history/changelog/` |
| Backlogs/Tasks | Work items, TODOs, tech debt | Merge into `docs/history/backlog.md` |
| Stale/Deprecated | Self-marked deprecated, fully superseded, empty docs | Delete |
| Root docs | `README.md`, `CLAUDE.md`, `AGENTS.md` | Stay in root |

**Step 2: Detect duplicates and overlaps**

For each topic, identify all files covering it. Keep the most complete version as canonical. Extract unique content from others before deleting.

**Step 3: Present reorganization plan**

Present a table to the user:

```
| File | Action | From | To | Reason |
```

Actions: `Move`, `Merge into {target}`, `Delete`, `Keep`, `Create`

Ask: "Approve this plan? I'll execute all moves, merges, and deletions."

**Step 4: Execute reorganization**

After approval:

1. Create the full folder structure:
   - `docs/architecture/`
   - `docs/features/`
   - `docs/operations/`
   - `docs/history/plans/`
   - `docs/history/changelog/`
   - `docs/memory/`
   - `docs/tests/` (if test docs exist)
2. Move files per the plan
3. Merge content where specified (extract unique content, append to target)
4. Delete stale/superseded files
5. Add `Status: Complete | In Progress | Draft | Abandoned` to all plan files
6. Add YAML frontmatter to feature docs (see Frontmatter Derivation below)
7. Merge scattered backlog/task files into `docs/history/backlog.md`
8. Scaffold standard files if missing:
   - `docs/README.md` — from template (see `references/templates.md`)
   - `docs/structure.md` — from template (see `references/templates.md`)
   - `docs/operations/guardrails.md` — cascading failure boundaries (see `references/templates.md` for what to include/exclude)
   - `docs/history/CHANGELOG.md` — master changelog index (header + table linking to entries)
   - `docs/history/backlog.md` — work items by priority (P0-P3 sections, empty if nothing to merge)
   - `docs/memory/index.md` — agent memory index (empty scaffold with section headers)
9. Fix all internal links broken by moves
10. Record baseline in `docs/memory/index.md` with today's date (see template)

**Step 5: Verify**

1. Confirm all standard files exist: `docs/README.md`, `docs/structure.md`, `docs/operations/guardrails.md`, `docs/history/CHANGELOG.md`, `docs/history/backlog.md`, `docs/memory/index.md`
2. Confirm no dead links in `docs/README.md`
3. Confirm every plan file has a `Status:` field
4. Confirm feature docs have ownership frontmatter
5. Confirm no docs remain outside the 4-folder structure (except `README.md`, `structure.md`, `CODEBASE_MAP.md`, `faq.md`)
6. Confirm duplicates are eliminated — each topic has one canonical source

### Rules

- The 4-folder structure is mandatory. No `docs/guides/`, `docs/core/`, `docs/editor/`, `docs/pt/`, or any other top-level folder
- Guides about how-to-run → `operations/`. Guides about a feature → `features/`
- Core module docs → `docs/architecture/core/`. Editor module docs → `docs/features/editor/`
- Only `CLAUDE.md`, `AGENTS.md`, and `README.md` are allowed in the repository root (not inside `docs/`)
- Root-level `README.md` is for humans. `docs/README.md` is the agent/doc entry point
- One canonical source per topic — link, don't copy
- **No redirect docs** — when moving a file, delete the original and fix all references. Never leave a "Moved to X" stub.
- For 10+ files, use parallel sub-agents (5-8 files each)

### Naming & Lifecycle

- Features: `kebab-case.md` — living reference, status `Active`
- Plans: `YYYY-MM-DD-kebab-case.md` — frozen after `Complete` or `Abandoned`
- Changelogs: `YYYY-MM-DD-kebab-case.md` — append-only
- Memory: `{agent-name}.md` — agent-maintained

---

## Frontmatter Derivation

When creating or updating a feature doc in `docs/features/`, generate `owns`, `touches`, `depends_on` frontmatter from the source code the doc describes.

### When to run

- **Baseline audit Step 6** — for every feature doc missing frontmatter
- **New feature doc** — when creating a doc via the Module Documentation template
- **Doc update** — when updating an existing feature doc and the frontmatter is missing or the documented scope changed

### How to derive values

**1. Identify `owns` patterns**

Read the feature doc's content. Extract every source file path referenced in the doc (file listings, function locations, component paths). Group them into the narrowest glob patterns that cover all referenced files without overlapping other features.

| Doc references | `owns` pattern |
|---|---|
| Multiple files under one directory | `src/feature/**` |
| Specific files in a shared directory | List each file explicitly |
| A single entry-point file | The exact file path |

Verify patterns match real files — glob each pattern against the codebase. Remove any that match nothing.

**2. Identify `touches` patterns**

From the same source files the doc describes, find imports and calls to code outside the `owns` scope. These are files the feature uses but doesn't own.

Common `touches` candidates:
- Shared Redux slices the feature reads/writes
- Utility functions from other modules
- Shared hooks the feature calls
- API route files the feature's frontend calls

Keep `touches` to direct dependencies only — not transitive ones.

**3. Identify `depends_on` docs**

Check for explicit cross-references to other docs in `docs/features/` or `docs/architecture/`. Also check if the feature's `touches` paths are `owns`-ed by another feature doc — that doc is a dependency.

### Rules

- Every feature doc must have all three fields, even if empty (`depends_on: []`)
- Use glob patterns for directories, explicit paths for individual files
- Don't list paths that don't exist in the codebase
- When a doc covers a deep feature with sub-specs (e.g., `editor/`), each sub-spec gets its own frontmatter — don't duplicate ownership across siblings
- For baseline audits with 10+ files needing frontmatter, use parallel sub-agents to read and analyze the source files

---

## Co-Authoring Workflow

For docs that don't match templates:

**Stage 1: Context Gathering**
- Ask: Audience? Purpose? Existing format?
- Have user dump all context, then ask 5-10 clarifying questions

**Stage 2: Structure & Draft**
- Propose section structure, draft section by section
- User indicates changes (don't edit directly — learn their style)

---

## Resources

| File | Use For |
|------|---------|
| `references/templates.md` | docs/README.md, structure.md, guardrails.md, frontmatter, module, changelog, protected files templates |
| `references/style-guide.md` | Writing rules, formatting conventions |
| `references/examples.md` | Good vs bad documentation examples |
