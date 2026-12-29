# UX Redesign and Figma-to-AI Handoff Guide

This project is also a structured experiment in translating a UX designer's Figma work into a working website using AI coding agents (Antigravity, Claude Code, and Codex) without breaking content or interactivity.

## 1. Golden Rules of Separation

| Layer | Folder / Files | Touched in Figma Redesign? |
|---|---|---|
| **Content** | `src/content/publications/*.md`, `src/data/*.yaml` | **No.** Real content stays intact. |
| **Behavior Logic** | `src/lib/*.ts`, `tests/e2e/*.spec.ts` | **No** (unless a behavior change is explicitly agreed). |
| **Design Tokens** | `src/styles/tokens.css` | **Yes (Step 1).** Maps 1-to-1 to Figma Variables. |
| **UI Components & Layout** | `src/components/*.astro`, `src/layouts/*.astro`, `src/pages/**/*.astro`, `src/styles/global.css` | **Yes (Step 2).** Restyled one component at a time while preserving `data-testid` hooks and keyboard access. |

## 2. Figma Setup Conventions (What Makes AI Translation Accurate)

In priority order:
1. **Use Figma Variables matching `src/styles/tokens.css`:**
   - Surfaces & ink: `color/bg`, `color/surface`, `color/surface-muted`, `color/border`, `color/text`, `color/text-muted`, `color/accent`, `color/accent-contrast`
   - Pillars (2 bills, 2 payers): `color/pillar-damages`, `color/pillar-transition`, `color/pillar-debt`, `color/pillar-inequality`
   - Typography: `font/sans`, `font/serif`, `font/mono`, type scale (`text-xs` through `text-3xl`)
   - Spacing & shape: `space/1` through `space/8`, `radius/sm`, `radius/md`, `radius/lg`
2. **Use Auto Layout everywhere:** Auto Layout frames translate cleanly into CSS Flexbox and Grid. Avoid free-floating absolute positioning for cards, chips, or headers.
3. **Match component names between Figma and code:** Use the component inventory below so an AI agent immediately knows which `.astro` file corresponds to which Figma component.
4. **Design with real edge cases, not placeholder text:**
   - Long title: *Fossil tariffs and green industrial policy in fragmented geopolitics: multi-model evidence on mitigation costs and critical-minerals constraints*
   - Large author lists: 18 authors (*Nature Energy*) and 222 authors (*2025 community update*, collapsed with expand toggle)
   - Companion badges: *Sovereigns on thinning ice* (2 Bruegel pieces) and *Climate Risk in Italy* (3 press links)
5. **Draw every interactive state:** Default, hover, keyboard focus ring, active/selected map node, dimmed non-matching node, empty search results, and both **desktop (1440px)** and **mobile (375px)** layouts.

## 3. Component & State Inventory

| Code Component | Purpose | States to Design in Figma |
|---|---|---|
| `BaseLayout` (`header`, `nav`, `footer`) | Top bar (4 links: Home, Research, Policy & Media, CV) and footer | Active page indicator, mobile nav wrap/collapse, keyboard skip link |
| `Hero` (in `index.astro`) | Headline ("Who pays"), bio, affiliation, action links (Email, Scholar, LinkedIn, ORCID, CV) | Desktop two-column or editorial stack, mobile stack |
| `ResearchMap` (`src/components/ResearchMap.astro`) | 2x2 Bills-vs-Payers interactive SVG map + legend + detail panel | Default overview, node selected (1-hop neighbors highlighted, others dimmed), theme filtered, lead-author-only filtered, keyboard focus, mobile collapsed/toggle view |
| `FilterBar` (`src/components/FilterBar.astro`) | Pillar filter pills, status select, lead-author toggle, search box, result count, reset button | Active pills, active search query, zero-results empty state |
| `PaperCard` (`src/components/PaperCard.astro`) | Publication item in lists and homepage highlights | Published/Forthcoming vs. Working Paper vs. In Progress vs. Policy Report; featured highlight; collapsed/expanded author list |
| `BibtexBox` (`src/components/BibtexBox.astro`) | Expandable BibTeX citation box with Copy and Download `.bib` | Closed, expanded, "Copied" confirmation state |
| `PolicyCard` (`src/components/PolicyCard.astro`) | Policy report, brief, data explorer, or press cluster on `/policy/` | Report with press links, interactive tool badge, link back to parent academic paper |
| `CvSection` (`src/components/CvSection.astro`) | Scannable timeline/list blocks on `/cv/` | Anchor jump navigation, desktop 2-column date+details, mobile single column |

## 4. Recommended Phase 3 Translation Workflow

1. **Connector setup (optional but recommended):**
   - **Antigravity:** Install the official Figma plugin (`antigravity-plugins-partners/plugin/figma`).
   - **Claude Code:** `claude plugin install figma@claude-plugins-official`
   - **Codex:** `codex mcp add figma --url https://mcp.figma.com/mcp`
   - *Plan limit note:* Figma's free Starter plan caps official MCP reads at ~20 calls/month (even on paid accounts if the file sits in a Starter team/drafts). Check whether your `@polimi.it` academic email qualifies for a free **Figma Education** plan (higher limits), and always keep an exported **Figma Variables JSON + annotated PNG frames** as a connector-free backup.
2. **Execute in small verified steps (one PR/commit per step):**
   - **Step A:** Export/sync Figma Variables into `src/styles/tokens.css` only. Preview the whole site immediately.
   - **Step B:** Translate one component at a time (e.g., `BaseLayout` -> `Hero` -> `PaperCard` -> `FilterBar` -> `ResearchMap` -> `CvSection`), giving the agent:
     - the exact Figma frame URL (or exported PNG + annotations),
     - the target `.astro` file path,
     - the instruction: *"Restyle only this component and `tokens.css`/`global.css`. Do not edit `src/content/`, `src/lib/`, or `data-testid` attributes."*
   - **Step C:** After every component change, run `npm.cmd run check && npm.cmd run test:unit && npm.cmd run build && npm.cmd run test:e2e`. All Playwright behavior checks must stay green.
   - **Step D:** Visually compare the live browser render (1440px and 375px) side by side with the Figma frame.
