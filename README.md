# Matteo Calcaterra: Personal Academic Website

Source repository for Matteo Calcaterra's personal academic website (`https://matteocalca.github.io`, ready for custom domain migration to `matteocalcaterra.com`).

## Stack and Design Philosophy

- **Astro** static site generator (`output: 'static'`), producing a portable `dist/` folder that runs on GitHub Pages, Cloudflare Pages, Netlify, Vercel, or any university web server.
- **Plain CSS with shared design tokens** (`src/styles/tokens.css`), structured for direct 1-to-1 mapping with Figma Variables.
- **Custom, keyboard-accessible SVG/HTML interactive research map** (no heavy graph or map frameworks), paired with a synchronized searchable paper explorer.
- **Single source of truth** for content: one Markdown file per research record in `src/content/publications/`, plus YAML data files in `src/data/`. BibTeX files and policy listings are generated automatically at build time.

## Quick Commands (Windows PowerShell)

Use `npm.cmd` in Windows PowerShell if `npm.ps1` is blocked by execution policy:

```powershell
npm.cmd install          # install locked dependencies
npm.cmd run dev          # start local dev server
npm.cmd run check        # TypeScript, schema, reference, and style checks
npm.cmd run test:unit    # unit tests on filtering, BibTeX, and map layout
npm.cmd run build        # production static build into dist/
npm.cmd run build:subpath # portability check under /preview/
npm.cmd run test:e2e     # Playwright behavior checks
npm.cmd run preview      # preview built site locally
```

## Guides

- [EDITING_GUIDE.md](EDITING_GUIDE.md): How to add a paper, update a status, or edit CV items with minimal programming knowledge.
- [DESIGN_HANDOFF.md](DESIGN_HANDOFF.md): Component inventory, design tokens, and Figma-to-AI workflow for the Phase 2 and Phase 3 redesign.
- [AGENTS.md](AGENTS.md): Shared architectural rules for AI coding agents (Antigravity, Claude Code, Codex).
- [CONTENT_LICENSE.md](CONTENT_LICENSE.md): Licensing distinction between MIT source code and All Rights Reserved research content.

## Switching to a Custom Domain

1. Add a `public/CNAME` file containing your domain (for example, `matteocalcaterra.com`).
2. Update the fallback URL in `astro.config.mjs` (or set the `SITE_URL` repository variable in GitHub Actions).
3. Configure DNS records at your domain registrar and enable Enforce HTTPS in GitHub Pages settings.
