import { useSyncExternalStore } from "react"

/**
 * Tiny hash router, so the static build works from any path and on any
 * static host (nginx, GitHub Pages, file://) without server rewrites.
 *
 *   #/                         home
 *   #/note/056                 a note
 *   #/note/056?s=<id>&q=<term> a note, scrolled to a section, with the term highlighted
 */
export type Route =
  | { name: "home" }
  | { name: "note"; id: string; section: string | null; query: string | null }

export function parseHash(hash: string): Route {
  const m = /^#\/note\/(\d{3})(?:\?(.*))?$/.exec(hash)
  if (m) {
    const params = new URLSearchParams(m[2] ?? "")
    return { name: "note", id: m[1], section: params.get("s"), query: params.get("q") }
  }
  return { name: "home" }
}

export function noteHref(id: string, opts: { section?: string | null; query?: string | null } = {}) {
  const params = new URLSearchParams()
  if (opts.section) params.set("s", opts.section)
  if (opts.query) params.set("q", opts.query)
  const qs = params.toString()
  return `#/note/${id}${qs ? `?${qs}` : ""}`
}

export function navigate(href: string) {
  if (window.location.hash === href) {
    // same route again (e.g. re-selecting a search hit): re-trigger listeners
    window.dispatchEvent(new HashChangeEvent("hashchange"))
  } else {
    window.location.hash = href
  }
}

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb)
  return () => window.removeEventListener("hashchange", cb)
}

export function useHash() {
  return useSyncExternalStore(subscribe, () => window.location.hash, () => "")
}

export function useRoute(): Route {
  return parseHash(useHash())
}
