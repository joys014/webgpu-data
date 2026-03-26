# Documentation Examples

Good vs bad examples showing the key differences.

---

## Example 1: Function Documentation

### ❌ Bad: Full Implementation

```markdown
### mergeData

function mergeData(server, local, changes) {
const result = {};
const serverMap = new Map(server.map((i) => [i.id, i]));
// ... 30 more lines
return result;
}
```

**Problems:** Will become obsolete, focuses on HOW not WHAT.

### ✅ Good: Contract Only

```markdown
### `mergeData(serverData, localData, changes)`

**Goal:** Merge server data with local changes
**Input:**

-   `serverData` (array) - Fresh from API
-   `localData` (array) - Current state
-   `changes` (object) - `{ added, updated, removed }`
    **Output:** `{ merged: array, conflicts: array }`

**Merge Rules:**

-   Server wins for conflicts
-   Local additions preserved
-   Local removals marked as intent
```

---

## Example 2: State Documentation

### ❌ Bad: State Everywhere

```markdown
## Component State

const [items, setItems] = useState([]);

## Hook State

{ data: items, isLoading: loading, error: null }

## Redux State

{ items: [], loading: false, error: null }
```

**Problems:** Documents transient state, repeats shapes.

### ✅ Good: Persistence Points Only

```markdown
## State

**Frontend (at persistence):**
{
"data": [],
"changes": { "added": [], "updated": [], "removed": [] }
// "cache": {} // UNUSED: Deprecated
}

**Storage:** localStorage `app_state`

**Backend:**
model Item {
id String @id
data Json
}
```

---

## Example 3: Changelog

### ❌ Bad: Vague

```markdown
# 2025-01-05 - Updates

## Changes

-   Updated editor
-   Fixed bugs
-   Improved performance

## Files

-   Various files in src/
```

### ✅ Good: Function-Level Detail

```markdown
# 2025-01-05 - Version-Based Merge

## Summary

Replaced change-tracking merge with version-based conflict resolution.

## Changes

### Added

-   `mergeAndDerive(server, local, versionsMatch, type)` in `src/utils/merge.js`
    -   Purpose: Single-pass merge with change detection
    -   Returns: `{ merged, changes }`

### Modified

-   `useDataSync()` in `src/hooks/useDataSync.js`
    -   Changed: Now compares versions before merge

### Removed

-   `deriveChanges()` from `src/utils/derive.js`
    -   Replaced by: Logic in `mergeAndDerive()`

## Breaking Changes

⚠️ **Merge behavior changed**

-   Old: Local changes always preserved
-   New: Local preserved only if versions match

## Files Changed

-   `src/hooks/useDataSync.js`
-   `src/utils/merge.js`
-   `src/utils/derive.js` (deleted)
```

---

## Example 4: Data Flow

### ❌ Bad: Prose Description

```markdown
When the page loads, the useAppInit hook calls the syncData function.
This function first fetches data from the server using the API. Then
it gets the local data from Redux. After that, it compares versions...
```

### ✅ Good: Diagram + Key Points

```markdown
## Data Flow

┌─────────────────────────────────────────┐
│ DATA SYNC │
├─────────────────────────────────────────┤
│ │
│ ┌──────┐ ┌──────┐ ┌──────┐ │
│ │Server│────▶│Merge │────▶│Redux │ │
│ │ API │ │ │ │Store │ │
│ └──────┘ └──────┘ └──────┘ │
│ │ │
│ ▼ │
│ Version Check │
│ │
└─────────────────────────────────────────┘

**Trigger:** `useAppInit()` on page load
**Version Rule:** Match → local wins, Mismatch → server wins
```

---

## Quick Comparison

| Aspect     | Bad                  | Good                        |
| ---------- | -------------------- | --------------------------- |
| Code       | Full implementations | Signatures + contracts      |
| State      | Every occurrence     | Persistence points only     |
| Flows      | Prose paragraphs     | ASCII diagrams              |
| Changelogs | "Updated X"          | Function names + migrations |
| Length     | 100+ lines           | 20-40 lines                 |
