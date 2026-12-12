import type { Element, ElementContent, Root } from "hast"
import { toText } from "hast-util-to-text"
import { createLowlight } from "lowlight"
import { visit } from "unist-util-visit"
import bash from "highlight.js/lib/languages/bash"
import dockerfile from "highlight.js/lib/languages/dockerfile"
import go from "highlight.js/lib/languages/go"
import http from "highlight.js/lib/languages/http"
import javascript from "highlight.js/lib/languages/javascript"
import json from "highlight.js/lib/languages/json"
import powershell from "highlight.js/lib/languages/powershell"
import yaml from "highlight.js/lib/languages/yaml"

/**
 * Syntax highlighting for fenced code blocks, registering only the languages
 * the notes use (```bash, ```dockerfile, ...). rehype-highlight would bundle
 * ~40 languages; this keeps the bundle small. Unknown languages stay plain.
 */
const lowlight = createLowlight({ bash, dockerfile, go, http, javascript, json, powershell, yaml })
lowlight.registerAlias({ bash: ["sh", "shell"], javascript: ["js"] })

export default function rehypeCodeHighlight() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element, _index, parent) => {
      if (node.tagName !== "code" || !parent || (parent as Element).tagName !== "pre") return
      const classes = (node.properties.className as string[] | undefined) ?? []
      const lang = classes.find((c) => c.startsWith("language-"))?.slice("language-".length)
      if (!lang || !lowlight.registered(lang)) return
      const result = lowlight.highlight(lang, toText(node, { whitespace: "pre" }))
      node.properties.className = [...classes, "hljs"]
      node.children = result.children as ElementContent[]
    })
  }
}
