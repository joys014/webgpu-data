---
applyTo: "src/**"
---

# Frontend Standards

Configuration and styling standards for frontend development.

## Config

- In `package.json` use `"@amoga-io/components": "workspace:*"` for local component library
- In `vite.config` use `resolve.alias` with `@` pointing to `src` directory
- In `vite.config` use `server: { port: 3000 }` for dev server
- In `vite.config` use `build: { sourcemap: process.env.NODE_ENV !== "production" }` for conditional sourcemaps
- In `vite.config` add `optimizeDeps.include` for `react/jsx-runtime`, `react/jsx-dev-runtime`, and all `@radix-ui/*` packages used
- In `postcss.config.mjs` use `@tailwindcss/postcss` plugin (not `tailwindcss`)
- In `components.json` use `style: "new-york"` for shadcn components
- In `components.json` set `rsc: false` and `tsx: false` (use .jsx files)
- In `components.json` use `@/components`, `@/lib/utils`, `@/components/ui` aliases
- Prefix environment variables with `VITE_` and access via `import.meta.env.VITE_API_URL`

---

## Tailwind v4

No `tailwind.config.js` needed; autoprefixer built-in; all config is CSS-based via `@theme`.

- **CSS entry file:** The app's main CSS file (e.g. `index.css`) must include these directives in order:
  - `@import "tailwindcss"` and `@import "tw-animate-css"` for base styles and animations
  - `@source` pointing to the component library source to scan for class names
  - `@custom-variant dark (&:is(.dark *))` for dark mode support
  - `@theme inline { ... }` mapping CSS variables to Tailwind tokens (e.g. `--color-background: var(--background)`)
  - `:root { ... }` and `.dark { ... }` defining CSS variable values in oklch
  - `@layer base { ... }` with default border/outline and body styles
- **Dependencies:** Install all `@radix-ui/*` packages used by components, plus `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`
- **Co-locate CSS:** Use inline styles or CSS modules with components; avoid adding to `global.css`
- **Spacing:** Use multiples of 2, 4, 6, 8 for gaps, padding, and margins (e.g. `gap-2`, `p-4`, `m-6`, `px-8`)
- **Images:** Use `object-cover` class on images to prevent distortion when aspect ratios don't match containers
- **CSS variables:** Provide fallback values with `var(--name, fallback)` to prevent broken layouts when JS-populated variables fail
- **Flexbox:** Use `flex-wrap` class on flex containers to allow items to wrap instead of causing horizontal scroll
- **Long content:** Truncate fixed-layout elements (usernames, nav items, card titles) with `truncate` class; allow natural wrapping for readable content (descriptions, messages)

---

## Typography

- **Font pairing:** Pair a distinctive display font with a refined body font; avoid generic defaults (Inter, Roboto, Arial, system-ui)
- **Hierarchy:** Use font size, weight, and color contrast to establish clear visual hierarchy

---

## Color & Theme

- **CSS variables:** Define all colors as CSS variables in `:root` / `.dark` for consistent theming
- **Palette:** Use a dominant color with sharp accents; avoid evenly-distributed, timid palettes
- **Consistency:** Reference theme tokens (`bg-primary`, `text-muted-foreground`) instead of hardcoded color values

---

## Animations

- **Approach:** Prefer CSS transitions for HTML; use `motion` library for React components
- **Stagger:** Use `animation-delay` for staggered reveals on page load; one orchestrated sequence beats scattered micro-interactions
- **Duration:** 150-300ms for micro-interactions, max 500ms for larger transitions
- **Performance:** Only animate `transform` and `opacity` for 60fps; avoid `width`, `height`, `margin`
- **Accessibility:** Respect `prefers-reduced-motion` media query
- **Consistency:** Prefer existing keyframes in `global.css`; use standard easing (`ease`, `ease-in-out`)
