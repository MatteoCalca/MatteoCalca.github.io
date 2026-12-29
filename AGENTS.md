# Project Instructions: MatteoCalca.github.io

Personal academic website for Matteo Calcaterra (`https://matteocalca.github.io`, ready for custom domain migration to `matteocalcaterra.com`).

Project notes live in `~/.agents/notes/MatteoCalca-github-io/MEMORY.md`. Read the index before starting work and keep it updated when decisions change.

## Architecture: Four Separate Layers

Keep these four layers strictly decoupled so content updates stay simple and the Phase 2/3 Figma redesign never breaks functionality:

1. **Content (`src/content/publications/*.md`, `src/data/*.yaml`)**: Single source of truth for papers, pillars, bio, and CV. Design or styling tasks MUST NOT edit content files unless explicitly asked.
2. **Logic (`src/lib/*.ts`)**: Pure TypeScript modules for filtering, search, URL query sync, BibTeX generation, deterministic research map geometry, and base-aware URLs. Zero DOM dependencies and zero visual styling. Design tasks MUST NOT change logic contracts (the sole permitted exception during Phase 3 Figma optical tuning is adjusting node coordinates in `CURATED_SLOTS` inside `src/lib/map-layout.ts`).
3. **Components and Pages (`src/components/*.astro`, `src/layouts/*.astro`, `src/pages/**/*`, `src/scripts/*.ts`)**: Semantic HTML, accessible ARIA attributes, and minimal progressive enhancement. Visual redesign edits styling and markup here while keeping `data-testid` hooks and interactive behavior intact.
4. **Design Tokens (`src/styles/tokens.css`, `src/styles/global.css`)**: All colors, typography, spacing, border radii, shadows, and research map visual tokens live as CSS custom properties in `tokens.css` so they map 1-to-1 to Figma Variables.

## Editorial & Privacy Rules

- **Avoid em dashes everywhere** in prose, UI copy, summaries, and documentation. Use commas, colons, parentheses, or shorter sentences instead.
- **Public repository discipline:** This repo and its full Git history are public. Never commit unapproved manuscript PDFs, private drafts, or journal names for manuscripts currently under R&R unless Matteo explicitly approves each item.
- **Licensing:** `LICENSE` (MIT) covers website source code only. See `CONTENT_LICENSE.md` for text, figures, and PDFs.
- **Portability:** Always route internal links and asset paths through `withBase()` from `src/lib/urls.ts` so the static `dist/` output works both at root (`/`) and under any subpath.

## Windows Development & Verification Commands

In Windows PowerShell, `npm.ps1` may be blocked by execution policy; use `npm.cmd` instead:

- `npm.cmd run check` : TypeScript (`astro check`) plus content reference and em-dash validation
- `npm.cmd run test:unit` : Vitest unit tests on `src/lib/*`
- `npm.cmd run build` : Static production build to `dist/`
- `npm.cmd run build:subpath` : Verifies portability under `BASE_PATH=/preview/`
- `npm.cmd run test:e2e` : Playwright behavior tests (must pass unchanged after every Phase 3 visual redesign change unless a behavior change is agreed)

## Figma Redesign Rules (Phase 3)

Read `DESIGN_HANDOFF.md` before translating any Figma frame:
1. Update `src/styles/tokens.css` from Figma Variables first.
2. Restyle one component at a time from a specific Figma frame link.
3. Keep `src/content/` and `src/lib/` untouched.
4. Run `npm.cmd run check`, `npm.cmd run test:unit`, `npm.cmd run build`, and `npm.cmd run test:e2e` after each component change, and visually inspect desktop and mobile views in a real browser.
