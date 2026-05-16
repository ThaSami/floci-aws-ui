@AGENTS.md

# Floci UI — house style

## Design system

The locked source of truth is `design_handoff_floci_ui/` — read its `README.md` for
the full brief. Implementation lives in two places only:

- **`app/globals.css`** holds every design token as CSS custom properties under
  `:root` (light, default) and `.dark` (dark mode, applied by `next-themes` with
  `attribute="class"`). Tokens are mirrored into shadcn's expected names via the
  `@theme inline { ... }` block in the same file.
- **`@layer components`** in `app/globals.css` holds brand-specific shapes that
  don't map cleanly to shadcn primitives: `.fci-logo`, `.fci-dot`, `.fci-hero-bg`,
  `.fci-empty-bg`, `.fci-cs-hero-bg`, `.fci-glyph`, `.fci-kbd`, `.fci-method`.
  Reach for these before reinventing the gradient / glyph / dot in component code.

### Palette rules (don't violate without flagging)

- **Light = warm cream**, **dark = midnight navy**. Never drift to cool greys or
  pure black on dark.
- **Accent is peach (`--accent`) — brand-only.** Reserved for the logo, primary
  CTAs, hero gradients, active sidebar item, and intentional brand brag moments.
  **Never use peach to indicate status.**
- **Status hues are cool**: `--ok` mint, `--warn` amber, `--err` red, `--info`
  blue. They're tuned far enough from the accent that nothing reads as a state
  by mistake.

### Typography

- UI: **Geist** (`var(--font-sans)`) — 13.5px body, 1.45 line-height,
  `font-feature-settings: "cv11", "ss01", "ss03"`.
- Code/ARNs/URLs/mono numerics: **JetBrains Mono** (`var(--font-mono)`), with
  arrow ligatures off (`"liga" 0`).
- Tailwind utilities `font-sans` and `font-mono` resolve to these.

### Density

- Default row height **44 px** (`--row-h`), padded **14 px** (`--row-pad-x`).
  Compact `tighter` (36 px) and `comfy` (52 px) variants exist as
  `[data-density="tighter"]` / `[data-density="comfy"]` on `<html>`.

## shadcn primitives — what changed

shadcn migrated from Radix to **`@base-ui/react`** in our installed version. The
composition pattern is different and worth keeping front of mind:

- `asChild` is **gone**. Use `render={<MyEl />}` to swap the rendered element.
  Example: `<SidebarMenuButton render={<Link href={...} />}>label</SidebarMenuButton>`.
- `TooltipProvider` takes `delay` (not `delayDuration`).
- Tooltip composition uses `TooltipTrigger render={...}` to wrap a custom element.

## Lucide React 1.x — gotchas

We're on `lucide-react ^1.16`. The 1.x major dropped most brand icons:

- **No `Github` export.** Use `Star` for "Star on GitHub" CTAs, or
  `ExternalLink` paired with text for repo links. Inline an SVG mark only when
  the brand-true logo is essential.

## When to deviate

The handoff bundle is the source of truth for visual decisions through MVP.
**Deviations get flagged for review before merging** — file paths, screenshots,
and a one-sentence "why" in the PR description. Tasteful tightening (a couple
of pixels of padding, a missing `tabular-nums`) is fine; new colors, new fonts,
new layout grammar, new motion are not.

If shadcn's primitives don't fit a needed pattern, prefer the **smallest
custom build** before reaching for another library. Document the addition in
the PR.
