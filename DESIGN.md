# Design System — Leadbook

Grounded, high-scan brokerage workbench. Principles adapted from `unslop-ui`, `unslop-anything`, and `avoid-ai-design`.

## Color Palette
- **Canvas:** `#F6F5F1` (warm neutral stone)
- **Surface:** `#FFFFFF` (flat paper, no heavy drop shadows)
- **Subtle fill:** `#EFEDE7`
- **Hairline rule:** `#E2DFD7` (stronger hover border `#CFCBC0`)
- **Primary ink:** `#191C1A`
- **Secondary ink:** `#525854`
- **Muted ink:** `#737873`
- **Primary accent:** `#1B4D3E` (forest green, hover `#143A2F`)
- **Priority semantics (used only for rank/tier):**
  - Hot: `#B42318` text on `#FEF3F2` surface, `#F04438` border tint
  - Warm: `#9A3412` text on `#FFF7ED` surface, `#FDBA74` border tint
  - Cold: `#344054` text on `#F2F4F7` surface, `#D0D5DD` border tint

## Typography
- **UI & body:** `Inter` (`--font-inter`)
- **Numeric / scores / counts:** `IBM Plex Mono` (`--font-mono`) with `tabular-nums`
- **Section headings:** Sentence case, `12px`, `font-semibold`, secondary ink — no tiny all-caps tracked eyebrows.

## Geometry & Elevation
- Crisp `6px–8px` radii (`rounded-md` / `rounded-lg`) rather than puffy `rounded-2xl` cards.
- Hairline `1px` borders for separation instead of nested shadow boxes.
- Flat hierarchy: whitespace + typography + border rules carry the layout.

## Anti-Slop Rules
- No purple/indigo SaaS gradients or glow effects.
- No decorative sparkle icons, fake "LIVE" dots, or botsplaining subtitles.
- No redundant icons on every metadata item — use typographic middot separators.
- Keep copy direct, plain-spoken, and scannable in under 5 seconds.
