import { useMemo, useState } from "react"
import { SearchIcon, XIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { FIRST_SUPPLEMENTARY, NOTES, PARTS, notesInPart } from "@/lib/notes"
import { noteHref } from "@/lib/router"
import { cn } from "@/lib/utils"

/** Contents list with an instant filter. Used in the desktop sidebar and in the mobile sheet. */
export function SidebarNav({ activeId, onNavigate }: { activeId: string | null; onNavigate?: () => void }) {
  const [filter, setFilter] = useState("")
  const terms = filter.toLowerCase().split(/\s+/).filter(Boolean)

  const visible = useMemo(() => {
    const ts = filter.toLowerCase().split(/\s+/).filter(Boolean)
    if (!ts.length) return null
    return new Set(NOTES.filter((n) => ts.every((t) => n.searchText.includes(t))).map((n) => n.id))
  }, [filter])

  return (
    <nav aria-label="Course contents" className="flex flex-col gap-1 pb-10">
      <div className="sticky top-0 z-10 bg-sidebar pb-2">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setFilter("")}
            placeholder="Filter notes…"
            aria-label="Filter notes by title or content"
            className="h-9 bg-background pr-8 pl-8"
          />
          {filter && (
            <button
              type="button"
              onClick={() => setFilter("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              aria-label="Clear filter"
            >
              <XIcon className="size-4" />
            </button>
          )}
        </div>
        <p className="min-h-5 px-1 pt-1.5 text-xs text-muted-foreground" aria-live="polite">
          {visible && (visible.size ? `${visible.size} matching note${visible.size > 1 ? "s" : ""}` : "No notes match")}
        </p>
      </div>

      {PARTS.map((part) => {
        const notes = notesInPart(part).filter((n) => !visible || visible.has(n.id))
        if (!notes.length) return null
        return (
          <div key={part.from}>
            {part.from === FIRST_SUPPLEMENTARY && !visible && (
              <div className="mx-1 mt-5 mb-1 rounded-lg bg-violet-500/10 px-3 py-2 text-xs text-violet-700 dark:text-violet-300">
                <div className="font-semibold">Supplementary chapters</div>
                <div className="opacity-80">Written in the course's style, not from videos</div>
              </div>
            )}
            <div className="px-2 pt-4 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {part.title}
            </div>
            <ul className="flex flex-col gap-0.5">
              {notes.map((n) => {
                const active = n.id === activeId
                return (
                  <li key={n.id}>
                    <a
                      href={noteHref(n.id, { query: terms.length ? filter.trim() : null })}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-start gap-2.5 rounded-md px-2 py-1.5 text-sm leading-snug transition-colors",
                        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                      )}
                    >
                      <span className={cn("mt-px font-mono text-xs text-muted-foreground tabular-nums", active && "text-primary")}>
                        {n.id}
                      </span>
                      <span className="flex-1">{n.title}</span>
                      {n.supplementary && (
                        <Badge
                          variant="secondary"
                          className="mt-px h-4 bg-violet-500/15 px-1 text-[10px] text-violet-700 dark:text-violet-300"
                          title="Supplementary chapter"
                        >
                          S
                        </Badge>
                      )}
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}
