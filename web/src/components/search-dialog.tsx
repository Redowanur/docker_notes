import { useDeferredValue, useEffect, useMemo, useState } from "react"
import { BookOpenIcon, HashIcon, SparklesIcon } from "lucide-react"

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { NOTES, search } from "@/lib/notes"
import { navigate, noteHref } from "@/lib/router"

/** Full-text search over every note (⌘K, Ctrl+K or "/"). */
export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [query, setQuery] = useState("")
  const deferred = useDeferredValue(query)
  const hits = useMemo(() => search(deferred), [deferred])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const typing = target?.closest("input, textarea, [contenteditable=true]")
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, onOpenChange])

  function go(href: string) {
    onOpenChange(false)
    navigate(href)
  }

  const trimmed = deferred.trim()

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search notes"
      description="Search the titles and full text of every note"
      className="top-[8%] sm:top-1/5 sm:max-w-2xl"
    >
      {/* we rank results ourselves, so cmdk must not filter them again */}
      <Command shouldFilter={false}>
      <CommandInput placeholder="Search all notes… e.g. “arp”, “masquerade”, “pid 1”" value={query} onValueChange={setQuery} />
      <CommandList className="max-h-[min(70vh,32rem)]">
        {trimmed ? (
          <>
            <CommandEmpty>No notes match “{trimmed}”.</CommandEmpty>
            {hits.length > 0 && (
              <CommandGroup heading={`${hits.length} result${hits.length > 1 ? "s" : ""}`}>
                {hits.map(({ note, snippet, section }) => (
                  <CommandItem
                    key={note.id}
                    value={note.id}
                    onSelect={() => go(noteHref(note.id, { section: section?.id, query: trimmed.split(/\s+/)[0] }))}
                    className="flex-col items-start gap-1 py-2.5"
                  >
                    <div className="flex w-full items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{note.id}</span>
                      <span className="font-medium">{note.title}</span>
                      {note.supplementary && <SparklesIcon className="ml-auto size-3.5 text-violet-500" aria-label="Supplementary" />}
                    </div>
                    {section && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <HashIcon className="size-3" />
                        {section.title}
                      </div>
                    )}
                    {snippet && (
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {snippet.before}
                        <mark className="rounded-sm bg-yellow-300/70 px-0.5 text-foreground dark:bg-yellow-500/40">{snippet.match}</mark>
                        {snippet.after}
                      </p>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </>
        ) : (
          <CommandGroup heading="Jump to a note">
            {NOTES.map((n) => (
              <CommandItem key={n.id} value={`${n.id} ${n.title}`} onSelect={() => go(noteHref(n.id))}>
                <BookOpenIcon />
                <span className="font-mono text-xs text-muted-foreground">{n.id}</span>
                <span>{n.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
      </Command>
    </CommandDialog>
  )
}
