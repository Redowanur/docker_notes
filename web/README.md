# Docker Course Notes — web app

A React + TypeScript + Tailwind CSS v4 + shadcn/ui site for the course notes.
The content is the markdown files in the project root (`../docker-NNN-*.md`), bundled at build time.
Edit a note, rebuild, and the site updates.

## Run with Docker (from the project root)

```bash
docker compose up -d --build     # → http://<server-ip>:8472  (set HOST_PORT to change it)
docker compose down
```

Or without Compose:

```bash
docker build -t docker-course-notes .
docker run --rm -p 8080:8080 docker-course-notes
```

The image is a multi-stage build: Node builds the static site, then `nginx-unprivileged` serves it as
uid 101 on port 8080. It has a `/healthz` healthcheck, gzip, and immutable caching for hashed assets.
`compose.yaml` adds a read-only root filesystem, `cap_drop: ALL`, `no-new-privileges` and resource limits.

## Develop locally

```bash
cd web
npm install
npm run dev        # http://localhost:5173, hot reload (also picks up edits to the .md notes)
npm run build      # type-check + production build into web/dist
npm run lint
```

## How it works

| Piece | File |
|---|---|
| Load, parse and index the notes (titles, sections, search text) | `src/lib/notes.ts` |
| Hash router (`#/note/056?s=<section>&q=<term>`), works on any static host | `src/lib/router.ts` |
| Markdown rendering (GFM tables, `<details>` quizzes, heading ids, callouts, copy buttons) | `src/components/markdown.tsx` |
| Syntax highlighting, only the languages the notes use | `src/lib/rehype-code-highlight.ts` |
| ⌘K / Ctrl+K / `/` full-text search with snippets | `src/components/search-dialog.tsx` |
| Sidebar with instant filter (desktop sidebar + mobile sheet) | `src/components/sidebar-nav.tsx` |
| Light/dark theme (remembered, follows the OS until you choose, no flash) | `src/components/theme.tsx`, `index.html` |
| Note page: on-this-page TOC, search-term highlight, prev/next | `src/components/note-view.tsx` |

To add a new part of the course, add a range to `PARTS` in `src/lib/notes.ts`.
