# Docker Course Notes

English notes for the **Go With Habib** Docker course on YouTube (in Bangla). The course is completed with supplementary chapters, from fundamentals to advanced topics, and comes with a searchable React website.

- `docker-005` … `docker-050`: notes from the videos, with timestamp links
- `docker-051` … `docker-068`: supplementary chapters written in the same fundamentals-first style (not from videos)
- `docker-course-notes.html`: the whole course as one offline HTML file (built by `build_html.py`)
- `web/`: React + Tailwind CSS v4 + shadcn/ui website (see `web/README.md`)

## Run the website

```bash
docker compose up -d --build   # → http://<server-ip>:8472
```

Or for development: `cd web && npm install && npm run dev`.
