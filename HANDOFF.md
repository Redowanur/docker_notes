# HANDOFF: Docker Course Notes project

Notes for the next session. Last updated: 2026-12-13.

## Goal
Turn the **Go With Habib Docker playlist** (Bangla, YouTube playlist `PLpCqPSEm2Xe8dVi8cCLM9jmRp-FtEIGil`) into a complete English course:
1. One markdown note per video, in a consistent style.
2. Finish the course "basic to advanced" in the instructor's **fundamentals-first** teaching style (packet- and kernel-level walk-throughs, "there's no magic, only reasons").
3. Present it all as a good-looking, responsive, searchable website with a dark mode, and **dockerize** it.

## What has been done (in order)
| Step | Request | Result |
|---|---|---|
| 1 | Notes for playlist index 31, 32, 33 | `docker-030` TCP, `031` UDP, `032` HTTP/1.0 |
| 2 | Notes for the rest of the playlist from index 5, plus one combined HTML | `docker-005` … `docker-050`, and `docker-course-notes.html` (built by `build_html.py`) |
| 3 | Complete the course in the tutor's style; responsive HTML; working search and theme toggle | Supplementary chapters `docker-051` … `docker-068`. Fixed an HTML bug: a global `const top` clashed with `window.top`, so the whole script failed to load. Rebuilt the HTML to be responsive. |
| 4 | Web page with React, Tailwind and shadcn; dockerize it | `web/` app (Vite + React 19 + TS + Tailwind v4 + shadcn/ui) plus `Dockerfile`, `compose.yaml`, `.dockerignore`. All 23 headless-Chrome checks pass against the container. |

## Project layout
```
youtube_notes/
├── docker-005-….md … docker-050-….md   # video notes (source of truth)
├── docker-051-….md … docker-068-….md   # supplementary chapters (written by Claude, not from videos)
├── build_html.py                       # builds the standalone docker-course-notes.html
├── docker-course-notes.html            # single-file, offline version
├── web/                                # React + Tailwind v4 + shadcn/ui site (see web/README.md)
│   ├── src/lib/notes.ts                # loads ../docker-*.md via import.meta.glob, PARTS, search index
│   ├── src/lib/router.ts               # hash router: #/note/056?s=<section>&q=<term>
│   ├── src/lib/rehype-code-highlight.ts# highlighting for only the languages the notes use
│   ├── src/components/…                # markdown, note-view, home, sidebar-nav, search-dialog, theme
│   └── nginx.conf                      # served by nginx-unprivileged on :8080
├── Dockerfile                          # node:24-slim build → nginxinc/nginx-unprivileged:1.27-alpine
├── compose.yaml                        # read_only, cap_drop ALL, no-new-privileges, limits, log rotation
└── .dockerignore                       # allow-list: docker-*.md + web/ (minus node_modules/dist)
```

## Note conventions (keep these consistent)
- Title line: `# Topic — [Docker] NNN`.
- Meta bullets:
  - Video notes: Video link · Channel/Length/Playlist position · Language · Previous.
  - Supplementary chapters: `Type: Supplementary chapter…` · Builds on · Previous.
- `---`, then numbered `##` sections:
  - Video notes put a timestamp link on each heading: `([m:ss](https://www.youtube.com/watch?v=ID&t=Ns))`.
- Tables, ASCII diagrams, fenced code with a language (`bash`, `dockerfile`, `yaml`, `go`, `json`, `http`, `js`, `powershell`).
- Callouts:
  - `> **Correction:** …` for the instructor's errors. These render orange.
  - `> **Note:** / **Precision:** …` for extra detail. These render blue.
- Supplementary chapters end with "Try it yourself", "Check yourself" (`<details markdown="1"><summary>Q</summary> … </details>`) and a `## Quick cheat sheet`.
- **Don't put trailing `# comments` on Dockerfile instruction lines** in examples. Dockerfiles don't support them, so put comments on their own line.
- Links between notes use the filename, e.g. `[ARP](docker-046-networking-inside-a-network.md)`. Both builders rewrite these into in-page links.
- "Playlist position" is the video's index in the YouTube playlist (index = NNN + 1 from 033 onward).

## How to build and run
```bash
# website (Docker)
docker compose up -d --build          # http://localhost:8080 (a container may still be running from last session)
docker compose down

# website (dev)
cd web && npm install && npm run dev  # http://localhost:5173, hot reload, also picks up .md edits
npm run build && npm run lint

# standalone single-file HTML
python3 build_html.py . docker-course-notes.html
```
When adding a new part or range of chapters, update **both** `PARTS` in `web/src/lib/notes.ts` and `PARTS` in `build_html.py`.

## Open items and ideas for next session
- [ ] **Video 009 "What Is Kernel"** (`qhQ_4-o2kJQ`): no captions, and the audio download returned HTTP 403, so the note is a placeholder with general background. To fix it, run `yt-dlp -x --audio-format mp3 qhQ_4-o2kJQ` locally, transcribe it, rewrite the note, then rebuild.
- [ ] The playlist may get **new videos after 050**. Re-check with `yt-dlp --flat-playlist`. New videos may overlap with supplementary chapters 051–068 (the instructor planned loopback, external networking, Docker bridge networking, volumes). Merge or replace the supplementary chapter when a real video covers the same topic.
- [ ] Supplementary chapters: the lab commands were written carefully but **not executed**. Running the namespace, veth and bridge labs (053 and 056) on a Linux VM would be worth doing.
- [ ] `npm audit`: 2 moderate advisories in `@tailwindcss/typography`'s postcss-selector-parser. It runs only at build time, and the suggested fix is a breaking downgrade, so it's left alone. Revisit when the plugin updates.
- [ ] Possible improvements:
  - pre-render or SSG for SEO
  - a GitHub Actions workflow to build and push the image (multi-arch with buildx, see chapter 062)
  - a "mark as read" progress tracker in localStorage
  - Bangla UI strings
- [x] The code is in git and pushed to https://github.com/Redowanur/docker_notes (`main`, a **public** repo). `.vid2context/` (the local transcript cache) is git-ignored.

## Tools and gotchas from this session
- vid2context `list_items` caps playlists at 50 items, so use `yt-dlp --flat-playlist` for the full list.
- Large transcripts were condensed into the session scratchpad. That folder is temporary, so regenerate transcripts if needed.
- Headless Chrome `--screenshot` with a `#hash` that scrolls gives distorted captures. Drive Chrome over the DevTools protocol instead. The earlier test script was `cdp-test.mjs` in the scratchpad: it launches Chrome with `--remote-debugging-port` and uses Node 24's built-in `WebSocket`.
- shadcn (style `radix-nova`) depends on the `cn` package (official, `shadcn-ui/cn`). It's legitimate.
- Vite 8 (rolldown) splits chunks with `build.rolldownOptions.output.codeSplitting.groups`. There are separate `notes`, `markdown` and `vendor` chunks.
