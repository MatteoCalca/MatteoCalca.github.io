# Routine Content Editing Guide

You do not need to touch HTML, CSS, or TypeScript for routine updates. Every piece of content lives in plain text files inside `src/content/publications/` and `src/data/`. You can edit these files in VS Code or directly in GitHub's web editor.

If a typo breaks a required field or points to a missing paper ID, the automated check (`npm.cmd run check` and GitHub Actions) will stop deployment and print the exact file and field name to fix.

## 1. Add a New Paper or Report

1. Copy any existing file in `src/content/publications/` (for example, `carbon-revenue-recycling.md`) and give it a short lowercase filename with hyphens, such as `my-new-paper.md`. That filename becomes the page URL (`/research/my-new-paper/`).
2. Edit the header fields between the `---` lines:
   - `title`: Full title of the paper.
   - `shortTitle`: Short readable label shown inside the research map (48 characters max).
   - `authors`: List of authors as a YAML list. Include `"Calcaterra M."` so your name is highlighted automatically.
   - `role`: One of `sole`, `first`, `lead-coauthor`, `coauthor`, `consortium`.
   - `status`: One of `published`, `forthcoming`, `working-paper`, `in-progress`, `policy-report`.
   - `pillars`: One or two pillar IDs from `src/data/pillars.yaml` (`climate-damages`, `energy-transition`, `public-debt`, `inequality`). Two pillars place the paper cleanly on the bridge between them.
   - `takeaway`: One or two plain sentences stating the core finding or question.
   - `links`: Add only already-public URLs (`doi`, `ssrn`, `code`, `explorer`, `brief`, `pdf`). Omit private drafts or unapproved journal names for R&R papers.
   - `companions`: Attach related policy briefs, Bruegel analyses, press pieces, or interactive tools directly to the paper so they appear both on the paper page and automatically on `/policy/`.
   - `related`: Link to other paper filenames (without `.md`) with a short plain-word `reason` (for example, `"Spinoff of"` or `"Uses income distribution results from"`).
3. Write the abstract or plain-language summary below the second `---`.

The interactive research map, searchable list, dedicated paper page, downloadable `.bib` citation, and `/policy/` page all update automatically.

## 2. Promote a Working Paper to Published

Open its `.md` file in `src/content/publications/`:
- Change `status: working-paper` to `status: forthcoming` or `status: published`.
- Fill in `year`, `venue`, `links.doi`, and the optional `bibtex` fields (`journal`, `volume`, `pages`).

## 3. Update Bio, Links, or Job-Market Status

Edit `src/data/site.yaml`. You can update `headline`, `bio`, `statusNotice` (for example, a job-market note), `email`, or profile URLs in one place.

## 4. Update CV Sections (Talks, Grants, Teaching, Service)

Edit `src/data/cv.yaml`. Each section (`appointments`, `education`, `grants`, `teaching`, `supervision`, `presentations`, `awards`, `service`, `earlierExperience`, `skills`) is a plain list of entries.

## 5. Update the Downloadable PDF CV

Place a public-safe `cv.pdf` inside `public/files/cv.pdf` and set `cvPdf: /files/cv.pdf` in `src/data/site.yaml`. (Leave `cvPdf` empty if you prefer visitors to request the PDF by email.)

## 6. Style Rule Reminder

Avoid em dashes across site prose and summaries. The automated validation script (`npm.cmd run check`) flags any accidental em dash in `src/content/` and `src/data/`.
