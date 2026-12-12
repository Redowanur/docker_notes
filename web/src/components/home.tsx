import { useEffect } from "react"
import { ArrowRightIcon, BookOpenIcon, LayersIcon, SearchIcon, SparklesIcon, VideoIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Kbd } from "@/components/ui/kbd"
import { FIRST_SUPPLEMENTARY, NOTES, PARTS, notesInPart, supplementaryCount, videoCount } from "@/lib/notes"
import { noteHref } from "@/lib/router"
import { cn } from "@/lib/utils"

export function Home({ onSearch }: { onSearch: () => void }) {
  useEffect(() => {
    document.title = "Docker Course Notes — Fundamentals to Advanced"
    window.scrollTo({ top: 0 })
  }, [])

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-20 sm:px-6 lg:px-10 lg:pt-14">
      {/* hero */}
      <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-sky-500/10 via-background to-violet-500/10 px-6 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="relative max-w-3xl">
          <Badge variant="secondary" className="mb-4 gap-1">
            <span aria-hidden>🐳</span> Go With Habib · Docker course
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-5xl">
            Docker, from the <span className="bg-gradient-to-r from-sky-500 to-violet-500 bg-clip-text text-transparent">fundamentals</span> up
          </h1>
          <p className="mt-4 text-base text-pretty text-muted-foreground sm:text-lg">
            English notes from the Bangla video series: Docker and Linux basics, then networking from the ground up (OSI, TCP/UDP,
            HTTP, DNS, TLS, IP, Ethernet, DHCP, subnets, switches, ARP, routing tables). They continue into supplementary chapters
            that build containers by hand and take you to production.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <a href={noteHref(NOTES[0].id)}>
                <BookOpenIcon /> Start reading
              </a>
            </Button>
            <Button variant="outline" size="lg" onClick={onSearch}>
              <SearchIcon /> Search notes <Kbd className="ml-1 hidden sm:inline-flex">/</Kbd>
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            <Badge variant="outline" className="gap-1">
              <VideoIcon /> {videoCount} video notes
            </Badge>
            <Badge variant="outline" className="gap-1 border-violet-500/40 text-violet-700 dark:text-violet-300">
              <SparklesIcon /> {supplementaryCount} supplementary chapters
            </Badge>
            <Badge variant="outline" className="gap-1">
              <LayersIcon /> {PARTS.length} parts
            </Badge>
          </div>
        </div>
      </section>

      {/* roadmap */}
      <section className="mt-12" aria-labelledby="roadmap">
        <h2 id="roadmap" className="text-xl font-semibold tracking-tight sm:text-2xl">
          The roadmap
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Parts 1–8 follow the videos. Parts 9–13 are supplementary chapters written in the same fundamentals-first style.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PARTS.map((part, i) => {
            const notes = notesInPart(part)
            const supp = part.from >= FIRST_SUPPLEMENTARY
            return (
              <Card
                key={part.from}
                className={cn("group gap-3 transition-colors hover:border-primary/40", supp && "border-violet-500/25 bg-violet-500/[0.03]")}
              >
                <CardHeader>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className={cn("font-mono", supp && "text-violet-600 dark:text-violet-300")}>Part {i + 1}</span>
                    <span>·</span>
                    <span className="font-mono">
                      {String(part.from).padStart(3, "0")}–{String(part.to).padStart(3, "0")}
                    </span>
                    {supp && <SparklesIcon className="size-3.5 text-violet-500" aria-label="Supplementary" />}
                  </div>
                  <CardTitle className="text-base">{part.title}</CardTitle>
                  <CardDescription>{part.blurb}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="flex flex-col gap-1 text-sm">
                    {notes.map((n) => (
                      <li key={n.id}>
                        <a href={noteHref(n.id)} className="flex gap-2 rounded px-1 py-0.5 hover:bg-muted">
                          <span className="font-mono text-xs leading-5 text-muted-foreground">{n.id}</span>
                          <span className="leading-5">{n.title}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                  <a
                    href={noteHref(notes[0].id)}
                    className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    Start part <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>
    </div>
  )
}
