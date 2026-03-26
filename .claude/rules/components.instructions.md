# @amoga-io/components

UI component library with shadcn/ui integration, enhanced form components, and data visualization.

---

## Import Pattern

**Use subpath imports:**

```tsx
import { Button } from "@amoga-io/components/button";
import { Input } from "@amoga-io/components/input";
import { Cell } from "@amoga-io/components/cell";
```

**Available subpaths:**

| Category        | Subpaths                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Inputs**      | button, checkbox, date-picker, icon-picker, input, input-otp, media-file-picker, native-select, number-input, radio-group, rating, slider, switch, textarea, toggle, toggle-group |
| **Overlays**    | command, context-menu, dialog, dropdown-menu, popover, sheet, tooltip                                                          |
| **Navigation**  | app-sidebar, breadcrumb, menubar, navbar, navigation-menu, pagination, sidebar, slide-out-menu, tabs                           |
| **Layout**      | accordion, aspect-ratio, bento-grid, card, carousel, collapsible, editable-card, resizable, scroll-area, separator, separator-with-text, sortable |
| **Feedback**    | alert, empty-state, error-boundary, loader, not-found, progress, skeleton, sonner, typing-indicator                            |
| **Charts**      | chart, sparkline                                                                                                               |
| **Collections** | gantt, list, table, ui-table                                                                                                   |
| **Typography**  | badge, chip, code, kbd, label, link, text                                                                                      |
| **Media**       | avatar, copy-button, icon-renderer, icons-data, live-waveform, mic-icon, shine-border, theme-toggler, view-switcher            |
| **Motion**      | motion-primitives, motion-primitives/accordion, motion-primitives/animated-background, motion-primitives/animated-group, motion-primitives/animated-number, motion-primitives/disclosure, motion-primitives/glow-effect, motion-primitives/infinite-slider, motion-primitives/morphing-dialog, motion-primitives/morphing-popover, motion-primitives/sliding-number, motion-primitives/spotlight, motion-primitives/text-effect, motion-primitives/text-morph, motion-primitives/text-scramble, motion-primitives/text-shimmer, motion-primitives/toolbar-dynamic, motion-primitives/transition-panel |
| **Hooks**       | hooks/use-click-outside, hooks/use-file-upload, hooks/use-mobile                                                               |
| **Utils**       | utils, types                                                                                                                   |

---

## UI Components

| Category        | Components                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Inputs**      | Button, Checkbox, DatePicker, IconPicker, Input, InputOtp, MediaFilePicker, NativeSelect, NumberInput, RadioGroup, Rating, Slider, Switch, Textarea, Toggle, ToggleGroup |
| **Overlays**    | Command, ContextMenu, Dialog, DropdownMenu, Popover, Sheet, Tooltip                                                            |
| **Navigation**  | AppSidebar, Breadcrumb, Menubar, Navbar, NavigationMenu, Pagination, Sidebar, SlideOutMenu, Tabs                               |
| **Layout**      | Accordion, AspectRatio, BentoGrid, Card, Carousel, Collapsible, EditableCard, Resizable, ScrollArea, Separator, SeparatorWithText, Sortable |
| **Feedback**    | Alert, EmptyState, ErrorBoundary, Loader, NotFound, Progress, Skeleton, Sonner, TypingIndicator                                |
| **Charts**      | Chart, Sparkline                                                                                                               |
| **Collections** | Gantt, List, Table, UiTable                                                                                                    |
| **Typography**  | Badge, Chip, Code, Kbd, Label, Link, Text                                                                                      |
| **Media**       | Avatar, CopyButton, IconRenderer, LiveWaveform, MicIcon, ShineBorder, ThemeToggler, ViewSwitcher                               |

---

## Enhanced Form Components

**Shared props:**

| Prop       | Type                       | Description                          |
| ---------- | -------------------------- | ------------------------------------ |
| `value`    | `any`                      | Controlled value                     |
| `onChange` | `(value) => void`          | Change handler                       |
| `onSave`   | `(value) => void`          | Commit on blur/selection             |
| `disabled` | `boolean`                  | Prevents interaction                 |
| `readOnly` | `boolean`                  | Display-only mode                    |
| `inline`   | `boolean`                  | Click-to-edit mode                   |

### Cell

Compound component for form field layout with label, content, and helpers. **Props:** `mode` [default|inline], `size` [sm|md|lg], `editable`, `labelPosition` [top|left], `disabled`

**Sub-components:** `Cell.Label`, `Cell.Content`, `Cell.Prefix`, `Cell.Suffix`, `Cell.Stepper`, `Cell.Helper`, `Cell.Error`

```tsx
<Cell mode="default" labelPosition="top">
  <Cell.Label>Email</Cell.Label>
  <Cell.Content>
    <Input value={email} onChange={setEmail} />
  </Cell.Content>
  <Cell.Helper>We'll never share your email</Cell.Helper>
</Cell>
```

### Input

Text input with validation and save-on-blur. **Props:** `onSave`, `validator`, `onValidationError`, `secureText`, `hideBorder`

```tsx
<Input value={name} onChange={setName} onSave={handleSave} placeholder="Enter name" />
```

### NumberInput

Numeric input with stepper buttons. **Props:** `min`, `max`, `step`, `stepButtons` [arrows|plusminus|none]

```tsx
<NumberInput value={count} onChange={setCount} min={0} max={100} step={1} />
```

### Textarea

Multi-line text input. **Props:** `onSave`, `rows`, `maxRows`, `autoResize`

```tsx
<Textarea value={description} onChange={setDescription} rows={3} autoResize />
```

### Checkbox

Boolean toggle with label. **Props:** `checked`, `onCheckedChange`, `label`

```tsx
<Checkbox checked={agreed} onCheckedChange={setAgreed} label="I agree to terms" />
```

### Switch

Toggle switch. **Props:** `checked`, `onCheckedChange`

```tsx
<Switch checked={enabled} onCheckedChange={setEnabled} />
```

### Select

Compound select component with search and multi-select support. **Props:** `value`, `onChange`, `onSave`, `multiple`, `searchable`, `placeholder`

**Sub-components:** `Select.Trigger`, `Select.Content`, `Select.Item`, `Select.Search`, `Select.Loading`, `Select.Empty`, `Select.SelectAll`

```tsx
<Select value={status} onChange={setStatus}>
  <Select.Trigger placeholder="Select status" />
  <Select.Content>
    <Select.Item value="active">Active</Select.Item>
    <Select.Item value="inactive">Inactive</Select.Item>
  </Select.Content>
</Select>
```

### Option

Standalone option chip with variants. **Props:** `value`, `label`, `color`, `variant` [default|pill|dot]

```tsx
<Option value="high" label="High Priority" color="#ef4444" variant="pill" />
```

### DatePicker

Date selection with calendar popover. **Props:** `value`, `onChange`, `onSave`, `inline`, `relativeFormat`, `formatPattern`, `showIcon`, `captionLayout` [label|dropdown], `numberOfMonths`

```tsx
<DatePicker value={date} onChange={setDate} relativeFormat placeholder="Pick a date" />
```

### Slider

Range input. **Props:** `value`, `onValueChange`, `min`, `max`, `step`

```tsx
<Slider value={[volume]} onValueChange={([v]) => setVolume(v)} min={0} max={100} />
```

### Rating

Star rating input. **Props:** `value`, `onChange`, `max`, `allowHalf`

```tsx
<Rating value={rating} onChange={setRating} max={5} allowHalf />
```

---

## Block Components

### EmptyState

Placeholder for empty content areas. **Props:** `icon`, `title`, `description`, `action`

```tsx
<EmptyState
  icon={<InboxIcon className="h-12 w-12 text-muted-foreground" />}
  title="No messages"
  description="Start a conversation to see messages here"
  action={<Button>New Message</Button>}
/>
```

---

## Advanced Components

### Table

Data table with sorting, pagination, and row selection.

**Props:**
- `data` - Array of row objects (must have `id` field)
- `columns` - Array of `ColumnDefinition` objects
- `pagination` - `{ current, size, total, onChange }`
- `sorting` - `{ columns, direction, onChange }`
- `onSelect` - Callback with selected row IDs
- `loading` - Show loading skeleton
- `tableConfig` - `{ rowSelection, sort, pagination, header, density, columnBorders, tableBorders, pageSizeOptions, autoHeight }`

```tsx
<Table
  data={users}
  columns={columns}
  pagination={{ current: 1, size: 10, total: 100, onChange: setPagination }}
  sorting={{ columns: ["name"], direction: "asc", onChange: setSorting }}
  onSelect={setSelectedIds}
  tableConfig={{ rowSelection: true, density: "comfortable" }}
/>
```

### ColumnDefinition

Define table columns using the `defineColumn()` helper.

**Properties:**
- `slug` - Field key in data object
- `label` - Column header text
- `type` - Data type: `text`, `number`, `boolean`, `date`, `enum`, `user`
- `component` - Renderer: `text`, `number`, `boolean`, `date`, `select`, `multiselect`, `slider`, `rating`, `status`, `priority`, `assignee`, `sparkline`
- `hidden` - Hide column
- `readOnly` - Disable editing
- `metadata` - Component-specific options
- `display` - `{ width, sortable, filterable }`
- `cell` - Custom render function `(row) => ReactNode`

**Metadata options by component:**

| Component      | Options                                                    |
| -------------- | ---------------------------------------------------------- |
| Text/Number    | `placeholder`, `prefix`, `suffix`, `prefixIcon`            |
| Number/Slider  | `min`, `max`, `step`, `stepButtons` [arrows|plusminus|none]|
| Enum/Select    | `options: [{ value, label, color }]`                       |
| Date           | `includeTime`, `relativeFormat`                            |
| Rating         | `allowHalf`                                                |
| Boolean        | `inputType` [switch|checkbox], `showLabel`                 |
| Sparkline      | `sparklineType` [bar|line|pie|stacked], `sparklineWidth`, `sparklineHeight`, `sparklineColors` |

```tsx
import { defineColumn } from "@amoga-io/components/table";

const columns = [
  defineColumn({
    slug: "name",
    label: "Name",
    type: "text",
    display: { width: 200, sortable: true },
  }),
  defineColumn({
    slug: "status",
    label: "Status",
    type: "enum",
    component: "select",
    metadata: {
      options: [
        { value: "active", label: "Active", color: "#22c55e" },
        { value: "inactive", label: "Inactive", color: "#ef4444" },
      ],
    },
  }),
  defineColumn({
    slug: "progress",
    label: "Progress",
    type: "number",
    component: "slider",
    metadata: { min: 0, max: 100 },
  }),
  defineColumn({
    slug: "createdAt",
    label: "Created",
    type: "date",
    metadata: { relativeFormat: true },
  }),
];
```
