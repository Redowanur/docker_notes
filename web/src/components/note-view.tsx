import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon, ChevronDownIcon, ListIcon, SparklesIcon, VideoIcon, XIcon } from "lucide-react"

import { Markdown } from "@/components/markdown"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { NOTES, type Note } from "@/lib/notes"
import { navigate, noteHref } from "@/lib/router"
import { cn } from "@/lib/utils"

type Props = { note: Note; section: string | null; query: string | null }

export function NoteView({ note, section, query }: Props) {
  const articleRef = useRef<HTMLElement>(null)
  const index = NOTES.indexOf(note)
  const prev = NOTES[index - 1]
  const next = NOTES[index + 1]
  const toc = note.sections.filter((s) => s.depth === 2)
  const activeSection = useActiveSection(toc.map((s) => s.id), note.id)

  // scroll: to the requested section, otherwise to the top of a newly opened note
  useLayoutEffect(() => {
    if (section) {
      const el = document.getElementById(section)
      if (el) {
        el.scrollIntoView({ block: "start" })
        return
      }
    }
    // with a search term, the highlight effect (runs after this) scrolls to the first match
    window.scrollTo({ top: 0 })
  }, [note.id, section, query])

  useSearchHighlight(articleRef, query, note.id, !section)

  useEffect(() => {
    document.title = `${note.id} · ${note.title} — Docker Course Notes`
  }, [note])

  return (
    <div className="mx-auto flex w-full max-w-6xl gap-10 px-4 pt-6 pb-20 sm:px-6 lg:px-10 lg:pt-10">
      <article ref={articleRef} className="min-w-0 flex-1" aria-labelledby="note-title">
        <header className="mb-6">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-semibold text-primary">[Docker] {note.id}</span>
            {note.part && <span className="text-muted-foreground">· {note.part.title}</span>}
            {note.supplementary ? (
              <Badge variant="secondary" className="gap-1 bg-violet-500/15 text-violet-700 dark:text-violet-300">
                <SparklesIcon /> Supplementary chapter
              </Badge>
            ) : (
              <Badge variant="secondary" className="gap-1">
                <VideoIcon /> Video notes
              </Badge>
            )}
          </div>
          <h1 id="note-title" className="text-2xl leading-tight font-bold tracking-tight text-balance sm:text-3xl lg:text-4xl">
            {note.title}
          </h1>
        </header>

        {note.meta && (
          <Card className={cn("mb-6 gap-0 px-4 py-3 shadow-none sm:px-5", note.supplementary ? "border-violet-500/30 bg-violet-500/5" : "bg-muted/40")}>
            <Markdown className="prose-sm prose-ul:my-0 prose-ul:list-none prose-ul:pl-0 prose-li:my-0.5 prose-li:pl-0">{note.meta}</Markdown>
          </Card>
        )}

        {query && (
          <div className="mb-6 flex items-center gap-2 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-sm">
            <span>
              Highlighting <mark className="rounded-sm bg-yellow-300/80 px-1 dark:bg-yellow-500/40">{query}</mark>
            </span>
            <button
              type="button"
              className="ml-auto rounded p-1 text-muted-foreground hover:text-foreground"
              onClick={() => navigate(noteHref(note.id))}
              aria-label="Clear highlight"
            >
              <XIcon className="size-4" />
            </button>
          </div>
        )}

        {toc.length > 2 && (
          <Collapsible className="mb-6 rounded-lg border xl:hidden">
            <CollapsibleTrigger className="group flex w-full items-center gap-2 px-4 py-3 text-sm font-medium">
              <ListIcon className="size-4" /> On this page
              <ChevronDownIcon className="ml-auto size-4 transition-transform group-data-[state=open]:rotate-180" />
            </CollapsibleTrigger>
            <CollapsibleContent className="border-t px-2 py-2">
              <TocList items={toc} active={activeSection} noteId={note.id} />
            </CollapsibleContent>
          </Collapsible>
        )}

        <Markdown>{note.body}</Markdown>

        <nav aria-label="Previous and next note" className="mt-16 grid gap-3 border-t pt-8 sm:grid-cols-2">
          {prev ? <PagerLink note={prev} dir="prev" /> : <span />}
          {next ? <PagerLink note={next} dir="next" /> : <span />}
        </nav>
      </article>

      {toc.length > 2 && (
        <aside className="hidden w-60 shrink-0 xl:block" aria-label="On this page">
          <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto">
            <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">On this page</p>
            <TocList items={toc} active={activeSection} noteId={note.id} />
          </div>
        </aside>
      )}
    </div>
  )
}

function TocList({ items, active, noteId }: { items: Note["sections"]; active: string | null; noteId: string }) {
  return (
    <ul className="flex flex-col gap-0.5 text-sm">
      {items.map((s) => (
        <li key={s.id}>
          <a
            href={noteHref(noteId, { section: s.id })}
            className={cn(
              "block rounded-md border-l-2 border-transparent px-3 py-1 leading-snug text-muted-foreground transition-colors hover:text-foreground",
              active === s.id && "border-primary font-medium text-foreground",
            )}
          >
            {s.title}
          </a>
        </li>
      ))}
    </ul>
  )
}

function PagerLink({ note, dir }: { note: Note; dir: "prev" | "next" }) {
  return (
    <a
      href={noteHref(note.id)}
      className={cn(
        "group flex flex-col gap-1 rounded-xl border p-4 transition-colors hover:border-primary/50 hover:bg-muted/40",
        dir === "next" && "sm:items-end sm:text-right",
      )}
    >
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        {dir === "prev" ? (
          <>
            <ArrowLeftIcon className="size-3.5 transition-transform group-hover:-translate-x-0.5" /> Previous
          </>
        ) : (
          <>
            Next <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </span>
      <span className="font-medium">
        <span className="font-mono text-sm text-muted-foreground">{note.id}</span> {note.title}
      </span>
    </a>
  )
}

/** Which h2 is currently at the top of the viewport (reset when the note changes). */
function useActiveSection(ids: string[], key: string) {
  const [state, setState] = useState<{ key: string; id: string | null }>({ key, id: null })
  const idList = ids.join(" ")
  useEffect(() => {
    const els = idList
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[]
    if (!els.length) return
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setState({ key, id: visible[0].target.id })
      },
      { rootMargin: "-80px 0px -70% 0px" },
    )
    els.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [idList, key])
  return state.key === key ? state.id : null
}

/** Highlight every occurrence of the search term with the CSS Custom Highlight API and scroll to the first. */
function useSearchHighlight(ref: React.RefObject<HTMLElement | null>, query: string | null, key: string, scroll: boolean) {
  useEffect(() => {
    const registry = (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights
    const HighlightCtor = (globalThis as { Highlight?: new (...r: Range[]) => unknown }).Highlight
    if (!registry || !HighlightCtor) return
    registry.delete("search")
    const root = ref.current
    const term = query?.trim().toLowerCase()
    if (!root || !term) return

    const ranges: Range[] = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node && ranges.length < 2000; node = walker.nextNode()) {
      const text = node.nodeValue?.toLowerCase() ?? ""
      for (let i = text.indexOf(term); i !== -1; i = text.indexOf(term, i + term.length)) {
        const r = new Range()
        r.setStart(node, i)
        r.setEnd(node, i + term.length)
        ranges.push(r)
      }
    }
    if (!ranges.length) return
    registry.set("search", new HighlightCtor(...ranges))
    // skip matches inside the header/meta: jump to the first one in the body
    const first = ranges.find((r) => !r.startContainer.parentElement?.closest("header")) ?? ranges[0]
    if (scroll) first.startContainer.parentElement?.scrollIntoView({ block: "center" })
    return () => {
      registry.delete("search")
    }
  }, [ref, query, key, scroll])
}
