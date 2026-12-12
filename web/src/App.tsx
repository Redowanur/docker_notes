import { useEffect, useState } from "react"
import { MenuIcon, SearchIcon } from "lucide-react"

import { Home } from "@/components/home"
import { NoteView } from "@/components/note-view"
import { SearchDialog } from "@/components/search-dialog"
import { SidebarNav } from "@/components/sidebar-nav"
import { ThemeToggle } from "@/components/theme"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { NOTE_BY_ID } from "@/lib/notes"
import { useRoute } from "@/lib/router"

export default function App() {
  const route = useRoute()
  const [navOpen, setNavOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const note = route.name === "note" ? NOTE_BY_ID.get(route.id) : undefined
  const activeId = note?.id ?? null

  return (
    <div className="min-h-dvh bg-background">
      <ReadingProgress key={activeId ?? "home"} />

      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setNavOpen(true)} aria-label="Open contents">
            <MenuIcon />
          </Button>
          <a href="#/" className="flex min-w-0 items-center gap-2.5 font-semibold tracking-tight">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sky-500 text-base shadow-sm" aria-hidden>
              🐳
            </span>
            <span className="truncate">Docker Course Notes</span>
            <span className="hidden truncate text-sm font-normal text-muted-foreground md:inline">· Go With Habib</span>
          </a>
          <div className="flex-1" />
          <Button
            variant="outline"
            className="hidden w-64 justify-start gap-2 text-muted-foreground sm:inline-flex"
            onClick={() => setSearchOpen(true)}
          >
            <SearchIcon /> Search notes…
            <span className="ml-auto flex gap-1">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          </Button>
          <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => setSearchOpen(true)} aria-label="Search notes">
            <SearchIcon />
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex">
        {/* desktop sidebar */}
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-72 shrink-0 border-r bg-sidebar lg:block" aria-label="Contents">
          <ScrollArea className="h-full">
            <div className="p-3">
              <SidebarNav activeId={activeId} />
            </div>
          </ScrollArea>
        </aside>

        {/* mobile sidebar */}
        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetContent
            side="left"
            className="w-[88vw] gap-0 bg-sidebar p-0 sm:max-w-sm"
            // don't focus the filter box on open: on phones that pops up the keyboard
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <SheetHeader className="border-b">
              <SheetTitle>Contents</SheetTitle>
              <SheetDescription className="sr-only">All notes in the Docker course</SheetDescription>
            </SheetHeader>
            <ScrollArea className="min-h-0 flex-1">
              <div className="p-3">
                <SidebarNav activeId={activeId} onNavigate={() => setNavOpen(false)} />
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>

        <main className="min-w-0 flex-1">
          {route.name === "note" && note ? (
            <NoteView note={note} section={route.section} query={route.query} />
          ) : route.name === "note" ? (
            <NotFound id={route.id} />
          ) : (
            <Home onSearch={() => setSearchOpen(true)} />
          )}
        </main>
      </div>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}

function NotFound({ id }: { id: string }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="mt-2 text-2xl font-bold">There is no note {id}</h1>
      <Button asChild className="mt-6">
        <a href="#/">Back to the contents</a>
      </Button>
    </div>
  )
}

function ReadingProgress() {
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      setP(max > 0 ? h.scrollTop / max : 0)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <div
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-gradient-to-r from-sky-500 to-violet-500"
      style={{ transform: `scaleX(${p})` }}
      aria-hidden
    />
  )
}
