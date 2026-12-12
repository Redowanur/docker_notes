import { memo, useRef, useState, type ComponentProps, type ReactNode } from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import rehypeRaw from "rehype-raw"
import rehypeSlug from "rehype-slug"
import remarkGfm from "remark-gfm"
import { CheckIcon, CopyIcon, ExternalLinkIcon, LinkIcon } from "lucide-react"

import rehypeCodeHighlight from "@/lib/rehype-code-highlight"
import { cn } from "@/lib/utils"

type HastNode = { type: string; value?: string; tagName?: string; children?: HastNode[] }

function hastText(node: HastNode | undefined): string {
  if (!node) return ""
  if (node.type === "text") return node.value ?? ""
  return (node.children ?? []).map(hastText).join("")
}

function CodeBlock({ children, ...props }: ComponentProps<"pre">) {
  const ref = useRef<HTMLPreElement>(null)
  const [copied, setCopied] = useState(false)

  async function copy() {
    const text = ref.current?.querySelector("code")?.textContent ?? ref.current?.textContent ?? ""
    try {
      await navigator.clipboard.writeText(text.replace(/\s+$/, ""))
    } catch {
      // insecure context (plain http on a LAN IP): fall back to a hidden textarea
      const ta = Object.assign(document.createElement("textarea"), { value: text })
      ta.style.cssText = "position:fixed;opacity:0"
      document.body.append(ta)
      ta.select()
      document.execCommand("copy")
      ta.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }

  return (
    <div className="group/code relative">
      <pre ref={ref} {...props}>
        {children}
      </pre>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy code"}
        className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-md border border-white/10 bg-white/5 text-zinc-300 opacity-100 backdrop-blur transition hover:bg-white/15 hover:text-white focus-visible:opacity-100 sm:opacity-0 sm:group-hover/code:opacity-100"
      >
        {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
      </button>
    </div>
  )
}

function Heading({ level, id, children }: { level: 2 | 3 | 4; id?: string; children: ReactNode }) {
  const Tag = `h${level}` as const
  return (
    <Tag id={id} className="group/h scroll-mt-24">
      {children}
      {id && (
        <a
          // a shareable link that keeps the hash router: #/note/056?s=<section-id>
          href={`${window.location.hash.split("?")[0] || "#/"}?s=${encodeURIComponent(id)}`}
          aria-label="Link to this section"
          className="ml-2 inline-flex align-middle text-muted-foreground no-underline opacity-0 transition group-hover/h:opacity-100 focus-visible:opacity-100"
        >
          <LinkIcon className="size-4" />
        </a>
      )}
    </Tag>
  )
}

const components: Components = {
  pre: ({ node: _node, ...props }) => <CodeBlock {...props} />,
  table: ({ node: _node, className, ...props }) => (
    <div className="not-prose my-6 w-full overflow-x-auto rounded-lg border">
      <table className={cn("md-table w-full text-sm", className)} {...props} />
    </div>
  ),
  a: ({ node: _node, href = "", children, ...props }) => {
    const external = /^https?:\/\//.test(href)
    const timestamp = /youtube\.com\/watch\?.*[?&]t=\d+s/.test(href) && /^\d+:\d{2}/.test(String(children))
    if (timestamp) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className="timestamp" title="Open the video at this moment">
          ▶ {children}
        </a>
      )
    }
    return (
      <a href={href} {...props} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
        {external && <ExternalLinkIcon className="ml-0.5 inline size-3 align-baseline opacity-60" aria-hidden />}
      </a>
    )
  },
  blockquote: ({ node, children }) => {
    const lead = hastText(node as HastNode).trim().slice(0, 40)
    const warn = /^\W*(Correction|Careful|⚠)/.test(lead)
    const info = !warn && /^\W*(Note|Precision|Nuance|Key|Remember|Rule|💡|Notes)/.test(lead)
    return <blockquote className={cn(warn && "callout-warn", info && "callout-info")}>{children}</blockquote>
  },
  h2: ({ node: _node, id, children }) => <Heading level={2} id={id}>{children}</Heading>,
  h3: ({ node: _node, id, children }) => <Heading level={3} id={id}>{children}</Heading>,
}

/** Renders one note's markdown: GFM tables, raw <details> quizzes, heading ids and highlighted code. */
export const Markdown = memo(function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div
      className={cn(
        "prose prose-neutral max-w-none dark:prose-invert",
        "prose-headings:scroll-mt-24 prose-headings:font-semibold prose-headings:tracking-tight",
        "prose-h2:mt-12 prose-h2:border-t prose-h2:pt-8 prose-h2:text-xl sm:prose-h2:text-2xl",
        "prose-a:font-medium prose-a:text-primary prose-a:underline-offset-4",
        "prose-code:before:content-none prose-code:after:content-none",
        "prose-pre:my-5 prose-pre:rounded-xl prose-pre:border prose-pre:border-white/10 prose-pre:bg-zinc-950 prose-pre:text-[13px] prose-pre:leading-relaxed",
        "prose-li:my-1 prose-img:rounded-lg",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSlug, rehypeCodeHighlight]}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
})
