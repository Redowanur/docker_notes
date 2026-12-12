import GithubSlugger from "github-slugger"

/**
 * All course notes, loaded at build time from the project root
 * (`../docker-NNN-slug.md`). The markdown files stay the single source of truth.
 */
const files = import.meta.glob("../../../docker-*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>

export const FIRST_SUPPLEMENTARY = 51

export type Part = { from: number; to: number; title: string; blurb: string }

export const PARTS: Part[] = [
  { from: 5, to: 9, title: "Getting started", blurb: "What Docker is, installing it, and the kernel" },
  { from: 10, to: 14, title: "VMs, containers & the engine", blurb: "Virtual machines vs containers, Docker Engine internals" },
  { from: 15, to: 20, title: "Linux essentials", blurb: "GNU coreutils, packages, commands, users & permissions" },
  { from: 21, to: 27, title: "Docker hands-on & Dockerfile", blurb: "Running containers, CMD, WORKDIR, layers & cache" },
  { from: 28, to: 34, title: "OSI / TCP-IP, TCP, UDP, HTTP", blurb: "The network stack from the top" },
  { from: 35, to: 38, title: "DNS, TLS, IP & Ethernet", blurb: "Names, encryption, addresses and frames" },
  { from: 39, to: 44, title: "Routers, subnets & DHCP", blurb: "How a computer joins a network" },
  { from: 45, to: 50, title: "Switching, ARP & routing", blurb: "Hubs, switches, ARP, routing tables, NIC choice" },
  { from: 51, to: 52, title: "Loopback, NAT & the internet", blurb: "localhost, private IPs, NAT and port forwarding" },
  { from: 53, to: 55, title: "Container internals", blurb: "Namespaces, cgroups and OverlayFS by hand" },
  { from: 56, to: 59, title: "Docker networking & storage", blurb: "docker0, -p, Docker DNS, volumes" },
  { from: 60, to: 63, title: "Build, ship & compose", blurb: "Dockerfile, multi-stage, registries, Compose" },
  { from: 64, to: 68, title: "Production & beyond", blurb: "Signals, security, debugging, orchestration, capstone" },
]

export type Section = { id: string; title: string; depth: number }

export type Note = {
  num: number
  id: string // "056"
  file: string
  title: string
  part: Part | undefined
  supplementary: boolean
  /** "Video: ...", "Channel: ..." bullets from the top of the note */
  meta: string
  /** markdown body without title and meta, ready for rendering */
  body: string
  sections: Section[]
  /** plain text (original case) and its lower-cased twin for search */
  plainText: string
  searchText: string
}

const pad = (n: number) => String(n).padStart(3, "0")

/** Plain text of an inline-markdown string (links → text, no emphasis/code marks). */
export function stripInlineMarkdown(s: string): string {
  return s
    .replace(/!?\[([^\]]*(?:\[[^\]]*\][^\]]*)*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[*_`]/g, "")
    .trim()
}

/** Make the markdown friendlier to react-markdown and turn note links into app routes. */
function prepare(md: string): string {
  return (
    md
      // "([0:55](https://youtube…))" → "[0:55](…)": the link renders as a ▶ timestamp pill
      .replace(/\(\[(\d+:\d{2}(?::\d{2})?)\]\((https?:\/\/[^)\s]+)\)\)/g, "[$1]($2)")
      // links to other notes → in-app routes
      .replace(/\]\(docker-(\d{3})-[^)]*\.md\)/g, "](#/note/$1)")
      // <details markdown="1"> is Python-Markdown syntax; CommonMark parses the inside anyway
      .replace(/<details markdown="1">/g, '<details class="quiz">')
      // backticks inside <summary> are raw HTML, so render them as code ourselves
      .replace(/<summary>(.*?)<\/summary>/g, (_, inner: string) =>
        `<summary>${inner.replace(/`([^`]+)`/g, "<code>$1</code>")}</summary>`,
      )
  )
}

function parse(file: string, raw: string): Note {
  const num = Number(/docker-(\d{3})-/.exec(file)![1])
  const lines = raw.replace(/\r\n/g, "\n").split("\n")
  const title = stripInlineMarkdown(lines[0].replace(/^#\s*/, "").replace(/\s*—\s*\[Docker\]\s*\d+\s*$/, ""))

  // meta = the bullet list right after the title, up to the first "---"
  const rest = lines.slice(1)
  const hr = rest.findIndex((l) => l.trim() === "---")
  const metaLines = hr === -1 ? [] : rest.slice(0, hr)
  const bodyLines = hr === -1 ? rest : rest.slice(hr + 1)
  const body = prepare(bodyLines.join("\n"))

  // headings → ids exactly like rehype-slug (github-slugger over heading text, in order)
  const slugger = new GithubSlugger()
  const sections: Section[] = []
  let inCode = false
  for (const line of bodyLines) {
    if (/^\s*```/.test(line)) inCode = !inCode
    if (inCode) continue
    const m = /^(#{1,6})\s+(.*)$/.exec(line)
    if (!m) continue
    const text = stripInlineMarkdown(m[2])
    const id = slugger.slug(text)
    if (m[1].length <= 3) {
      // drop a trailing "(0:55)" timestamp from the label
      sections.push({ id, depth: m[1].length, title: text.replace(/\s*\(\d+:\d{2}(?::\d{2})?\)\s*$/, "") })
    }
  }

  const plain = stripInlineMarkdown(
    raw
      .replace(/```\w*/g, " ")
      .replace(/^\s*\|?\s*:?-{3,}.*$/gm, " ") // table separator rows and --- rules
      .replace(/[|│┌┐└┘├┤┬┴┼─═║╔╗╚╝▲▼►◄]+/g, " ") // table pipes and box-drawing diagrams
      .replace(/^\s*(?:[-*+]|\d+\.|>|#{1,6})\s+/gm, "") // list / quote / heading markers
      .replace(/<\/?(?:details|summary|code)[^>]*>/g, " "),
  )
  return {
    num,
    id: pad(num),
    file: file.split("/").pop()!,
    title,
    part: PARTS.find((p) => num >= p.from && num <= p.to),
    supplementary: num >= FIRST_SUPPLEMENTARY,
    meta: prepare(metaLines.join("\n").trim()),
    body,
    sections,
    plainText: `${pad(num)} ${title}\n${plain}`,
    searchText: `${pad(num)} ${title}\n${plain}`.toLowerCase(),
  }
}

export const NOTES: Note[] = Object.entries(files)
  .map(([file, raw]) => parse(file, raw))
  .filter((n) => n.num >= 5)
  .sort((a, b) => a.num - b.num)

export const NOTE_BY_ID = new Map(NOTES.map((n) => [n.id, n]))

export const notesInPart = (p: Part) => NOTES.filter((n) => n.num >= p.from && n.num <= p.to)

export const videoCount = NOTES.filter((n) => !n.supplementary).length
export const supplementaryCount = NOTES.length - videoCount

/* ---------------- search ---------------- */

export type SearchHit = {
  note: Note
  score: number
  snippet: { before: string; match: string; after: string } | null
  section: Section | null
}

export function search(query: string, limit = 30): SearchHit[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const hits: SearchHit[] = []
  for (const note of NOTES) {
    if (!terms.every((t) => note.searchText.includes(t))) continue
    const title = note.title.toLowerCase()
    let score = 0
    for (const t of terms) {
      if (title.includes(t)) score += 50
      if (note.id === t) score += 100
      score += Math.min(occurrences(note.searchText, t), 20)
    }
    const first = terms[0]
    const section =
      note.sections.find((s) => terms.every((t) => s.title.toLowerCase().includes(t))) ??
      note.sections.find((s) => s.title.toLowerCase().includes(first)) ??
      null
    if (section) score += 10
    hits.push({ note, score, snippet: makeSnippet(note, first), section })
  }
  return hits.sort((a, b) => b.score - a.score || a.note.num - b.note.num).slice(0, limit)
}

function occurrences(hay: string, needle: string) {
  let n = 0
  for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + needle.length)) n++
  return n
}

function makeSnippet(note: Note, term: string) {
  // search the body text (skip the title line) for a readable context window
  const text = note.searchText
  const start = text.indexOf("\n")
  const i = text.indexOf(term, start)
  if (i === -1) return null
  // same length as searchText for ASCII/Latin text, so indices line up
  const original = note.plainText.length === text.length ? note.plainText : text
  const from = Math.max(start + 1, i - 60)
  const to = Math.min(original.length, i + term.length + 80)
  const clean = (s: string) => s.replace(/\s+/g, " ")
  return {
    before: (from > start + 1 ? "…" : "") + clean(original.slice(from, i)),
    match: original.slice(i, i + term.length),
    after: clean(original.slice(i + term.length, to)) + (to < original.length ? "…" : ""),
  }
}
