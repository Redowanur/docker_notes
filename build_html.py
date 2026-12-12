#!/usr/bin/env python3
"""Combine docker-0NN-*.md notes into one self-contained, responsive HTML file.

usage: build_html.py NOTES_DIR OUT.html
"""
import html
import json
import re
import sys
from pathlib import Path

import markdown

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])
FIRST_SUPPLEMENTARY = 51

PARTS = [
    (5, 9, "Getting started"),
    (10, 14, "VMs, containers & the engine"),
    (15, 20, "Linux essentials"),
    (21, 27, "Docker hands-on & Dockerfile"),
    (28, 34, "OSI / TCP-IP, TCP, UDP, HTTP"),
    (35, 38, "DNS, TLS, IP & Ethernet"),
    (39, 44, "Routers, subnets & DHCP"),
    (45, 50, "Switching, ARP & routing"),
    (51, 52, "Loopback, NAT & the internet"),
    (53, 55, "Container internals"),
    (56, 59, "Docker networking & storage"),
    (60, 63, "Build, ship & compose"),
    (64, 68, "Production & beyond"),
]

LIST_RE = re.compile(r"^(\s*)([-*+]|\d+\.)\s")


def preprocess(text: str) -> str:
    """Make GitHub-style markdown palatable to Python-Markdown."""
    out, in_code, prev = [], False, ""
    for line in text.splitlines():
        if line.lstrip().startswith("```"):
            if not in_code and prev.strip() and not LIST_RE.match(prev):
                out.append("")
            in_code = not in_code
            out.append(line.lstrip())
            prev = line
            continue
        if in_code:
            out.append(line)
            prev = line
            continue
        m = LIST_RE.match(line)
        if m:
            indent = len(m.group(1))
            if indent:  # 2-space nesting -> 4-space nesting
                line = " " * (indent * 2) + line.lstrip()
            elif prev.strip() and not LIST_RE.match(prev) and not prev.startswith(">"):
                out.append("")  # list needs a blank line before it
        elif re.match(r"^ {2,3}\S", line):
            line = "    " + line.lstrip()  # list-item continuation needs 4 spaces
        elif line.startswith("|") and prev.strip() and not prev.startswith("|"):
            out.append("")  # table needs a blank line before it
        out.append(line)
        prev = line
    return "\n".join(out)


def slug(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"[^\w\s-]", "", s.lower())
    return re.sub(r"[\s_]+", "-", s).strip("-")[:60]


def title_html(t):
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", html.escape(t))


def part_of(num):
    return next((lbl for lo, hi, lbl in PARTS if lo <= num <= hi), "")


notes = []
for p in sorted(SRC.glob("docker-0[0-9][0-9]-*.md")):
    num = int(p.name[7:10])
    if num < 5:
        continue
    raw = p.read_text(encoding="utf-8")
    first = raw.splitlines()[0]
    title = re.sub(r"^#\s*", "", first)
    title = re.sub(r"\s*—\s*\[Docker\]\s*\d+\s*$", "", title)
    body = preprocess("\n".join(raw.splitlines()[1:]))
    body = re.sub(r"\]\(docker-(\d{3})-[^)]*\.md\)", lambda m: f"](#note-{m.group(1)})", body)
    md = markdown.Markdown(extensions=["tables", "fenced_code", "sane_lists", "md_in_html"])
    h = md.convert(body)
    h = re.sub(r'<a href="(https?://[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', h)

    sections = []

    def h2(m, num=num, sections=sections):
        inner = m.group(1)
        sid = f"n{num:03d}-{slug(inner)}"
        sections.append((sid, re.sub(r"\s*\(?<a [^>]*>.*?</a>\)?", "", inner).strip()))
        return f'<h2 id="{sid}">{inner}</h2>'

    h = re.sub(r"<h2>(.*?)</h2>", h2, h)

    def callout(m):
        lead = re.sub(r"<[^>]+>", "", m.group(1)) + m.group(2)
        kind = "warn" if re.match(r"\W*(Correction|Careful|⚠)", lead) else "info"
        return f'<blockquote class="callout {kind}"><p>{m.group(1)}'

    h = re.sub(r"<blockquote>\s*<p>((?:⚠️?|💡)?\s*<strong>)(?=([^<]{0,40}))", callout, h)
    h = h.replace("<details>", '<details class="quiz">')
    h = re.sub(r"<summary>(.*?)</summary>",
               lambda m: "<summary>" + re.sub(r"`([^`]+)`", r"<code>\1</code>", m.group(1)) + "</summary>", h)
    h = h.replace("<ul>", '<ul class="meta">', 1)
    notes.append({"num": num, "title": title, "html": h, "sections": sections,
                  "supp": num >= FIRST_SUPPLEMENTARY})

# ---------- sidebar ----------
nav = []
for lo, hi, label in PARTS:
    items = [n for n in notes if lo <= n["num"] <= hi]
    if not items:
        continue
    if lo == FIRST_SUPPLEMENTARY:
        nav.append('<div class="phase">Supplementary chapters<small>written in the course\'s style, not from videos</small></div>')
    nav.append(f'<div class="part"><div class="part-label">{html.escape(label)}</div><ol>')
    for n in items:
        badge = '<span class="badge" title="Supplementary chapter">S</span>' if n["supp"] else ""
        nav.append(
            f'<li><a href="#note-{n["num"]:03d}"><span class="num">{n["num"]:03d}</span>'
            f'<span class="t">{title_html(n["title"])}</span>{badge}</a></li>'
        )
    nav.append("</ol></div>")

# ---------- articles ----------
arts = []
for i, n in enumerate(notes):
    prev_n = notes[i - 1] if i else None
    next_n = notes[i + 1] if i + 1 < len(notes) else None
    pager = '<nav class="pager" aria-label="Previous and next note">'
    pager += (f'<a class="prev" href="#note-{prev_n["num"]:03d}"><small>← Previous</small>'
              f'{prev_n["num"]:03d} · {title_html(prev_n["title"])}</a>' if prev_n else "<span></span>")
    pager += (f'<a class="next" href="#note-{next_n["num"]:03d}"><small>Next →</small>'
              f'{next_n["num"]:03d} · {title_html(next_n["title"])}</a>' if next_n else "<span></span>")
    pager += "</nav>"
    toc = ""
    if len(n["sections"]) > 2:
        toc = '<details class="mini-toc"><summary>In this note</summary><ol>' + "".join(
            f'<li><a href="#{sid}">{t}</a></li>' for sid, t in n["sections"]) + "</ol></details>"
    kind = "Supplementary chapter" if n["supp"] else "Video notes"
    arts.append(
        f'<article id="note-{n["num"]:03d}" class="note{" supp" if n["supp"] else ""}">'
        f'<header><div class="eyebrow"><span>[Docker] {n["num"]:03d}</span><span>{html.escape(part_of(n["num"]))}</span>'
        f'<span class="kind">{kind}</span></div>'
        f'<h1>{title_html(n["title"])}</h1></header>{toc}{n["html"]}{pager}</article>'
    )

count = len(notes)
n_video = sum(1 for n in notes if not n["supp"])
n_supp = count - n_video
first, last = notes[0]["num"], notes[-1]["num"]

CSS = r"""
:root{
  --bg:#f6f6f3;--panel:#fff;--side:#fbfbf9;--text:#1f2328;--muted:#5f6670;--line:#e2e2dd;
  --accent:#1d63ed;--accent-soft:#e8f0fe;--code-bg:#efefeb;--pre-bg:#1e2230;--pre-text:#e6e8ee;
  --warn:#a5520a;--warn-bg:#fff6e8;--info:#1d63ed;--info-bg:#eef4ff;--th:#f1f2ef;--mark:#ffe58a;
  --supp:#7c3aed;--supp-soft:#f1eafe;--shadow:0 1px 2px rgba(0,0,0,.04),0 4px 16px rgba(0,0,0,.04);
  --top:56px;color-scheme:light;
}
[data-theme="dark"]{
  --bg:#0f1115;--panel:#161920;--side:#12141a;--text:#e3e6ea;--muted:#9aa1ab;--line:#2a2e37;
  --accent:#78a6ff;--accent-soft:#1c2740;--code-bg:#242834;--pre-bg:#0b0d12;--pre-text:#dfe3ea;
  --warn:#f5b453;--warn-bg:#2a2112;--info:#86b4ff;--info-bg:#152036;--th:#1d2029;--mark:#6b5a12;
  --supp:#b69cff;--supp-soft:#2a2140;--shadow:none;color-scheme:dark;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:calc(var(--top) + 12px);-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);
  font:16px/1.65 Inter,"Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif;
  -webkit-font-smoothing:antialiased;overflow-wrap:break-word}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
button{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

/* top bar */
.topbar{position:fixed;inset:0 0 auto 0;height:var(--top);display:flex;align-items:center;gap:10px;
  padding:0 14px;background:var(--panel);border-bottom:1px solid var(--line);z-index:40}
@supports (backdrop-filter:blur(8px)){.topbar{background:color-mix(in srgb,var(--panel) 85%,transparent);backdrop-filter:blur(10px)}}
.brand{font-weight:700;letter-spacing:-.01em;display:flex;align-items:center;gap:10px;min-width:0;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)}
.brand:hover{text-decoration:none}
.brand .logo{width:30px;height:30px;flex:none;border-radius:8px;background:var(--accent);display:grid;place-items:center;font-size:16px}
.brand small{font-weight:500;color:var(--muted)}
.spacer{flex:1}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line);
  background:var(--panel);border-radius:9px;height:36px;min-width:36px;padding:0 11px;cursor:pointer;font-size:14px;flex:none}
.btn:hover{border-color:var(--accent)}
.btn .lbl{display:inline}
#menuBtn,#searchBtn{display:none}
.progress{position:fixed;top:var(--top);left:0;height:2px;background:var(--accent);width:0;z-index:41}

/* layout */
.layout{display:grid;grid-template-columns:310px minmax(0,1fr);padding-top:var(--top)}
aside{position:sticky;top:var(--top);height:calc(100vh - var(--top));height:calc(100dvh - var(--top));overflow:auto;
  overscroll-behavior:contain;background:var(--side);border-right:1px solid var(--line);padding:14px 10px 48px}
.searchbox{position:sticky;top:-14px;background:var(--side);padding:0 0 8px;margin-top:-2px;z-index:2}
.search{width:100%;height:40px;border:1px solid var(--line);border-radius:10px;background:var(--panel);
  color:var(--text);padding:0 12px;font:inherit;font-size:15px}
.search:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.search-status{font-size:12.5px;color:var(--muted);min-height:18px;padding:5px 4px 0}
.phase{margin:22px 8px 4px;padding:10px 12px;border-radius:10px;background:var(--supp-soft);color:var(--supp);
  font-weight:700;font-size:13px}
.phase small{display:block;font-weight:500;opacity:.85;font-size:12px}
.part-label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:650;margin:16px 10px 6px}
aside ol{list-style:none;margin:0;padding:0}
aside li a{display:flex;align-items:flex-start;gap:10px;padding:7px 10px;border-radius:8px;color:var(--text);font-size:14px;line-height:1.35}
aside li a:hover{background:var(--accent-soft);text-decoration:none}
aside li a.active{background:var(--accent-soft);color:var(--accent);font-weight:600}
aside .num{font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--muted);flex:none}
aside .t{flex:1}
aside li a.active .num{color:var(--accent)}
aside .t code{font-size:.85em;padding:.05em .3em}
.badge{flex:none;font:700 10px/16px ui-monospace,monospace;width:16px;text-align:center;border-radius:4px;
  background:var(--supp-soft);color:var(--supp);margin-top:2px}
.hidden{display:none!important}
.backdrop{display:none}

main{padding:28px clamp(14px,4vw,56px) 80px;min-width:0}
.hero,.note{max-width:920px;margin:0 auto 28px;background:var(--panel);border:1px solid var(--line);
  border-radius:16px;box-shadow:var(--shadow)}
.hero{padding:30px 34px}
.hero h1{margin:0 0 8px;font-size:clamp(24px,4.2vw,32px);letter-spacing:-.02em;line-height:1.2}
.hero p{margin:6px 0;color:var(--muted)}
.stats{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.stat{background:var(--accent-soft);color:var(--accent);border-radius:999px;padding:4px 12px;font-size:13px;font-weight:600}
.stat.s{background:var(--supp-soft);color:var(--supp)}
.roadmap{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:18px}
.roadmap a{display:block;border:1px solid var(--line);border-radius:12px;padding:11px 13px;color:var(--text);background:var(--bg)}
.roadmap a:hover{border-color:var(--accent);text-decoration:none}
.roadmap b{display:block;font-size:14px}
.roadmap span{font:12px ui-monospace,monospace;color:var(--muted)}
.roadmap a.s b{color:var(--supp)}

.note{padding:32px 38px 26px;scroll-margin-top:calc(var(--top) + 12px)}
.note.supp{border-top:3px solid var(--supp)}
.eyebrow{display:flex;flex-wrap:wrap;gap:6px 12px;font:600 12px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  color:var(--accent);text-transform:uppercase;letter-spacing:.05em}
.eyebrow span+span::before{content:"·";margin-right:12px;color:var(--muted)}
.eyebrow .kind{color:var(--muted)}
.note.supp .eyebrow .kind{color:var(--supp)}
.note h1{font-size:clamp(23px,3.6vw,29px);line-height:1.25;margin:10px 0 6px;letter-spacing:-.02em}
.note h2{font-size:clamp(18px,2.6vw,21px);line-height:1.35;margin:34px 0 10px;border-top:1px solid var(--line);padding-top:22px;letter-spacing:-.01em}
.note h2 a{font-size:12.5px;font-weight:500;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  background:var(--accent-soft);padding:2px 7px;border-radius:6px;white-space:nowrap;vertical-align:2px}
.note h3{font-size:17px;margin:24px 0 8px}
.note hr{border:0;border-top:1px dashed var(--line);margin:22px 0}
.note img{max-width:100%}
ul.meta{list-style:none;padding:12px 16px;margin:14px 0;background:var(--bg);border:1px solid var(--line);
  border-radius:12px;font-size:14px;color:var(--muted)}
ul.meta li{margin:3px 0}
ul.meta strong{color:var(--text)}
ul.meta + hr{display:none}
.mini-toc{margin:10px 0 4px;font-size:14px}
.mini-toc summary{cursor:pointer;color:var(--muted);font-weight:600}
.mini-toc ol{margin:6px 0 0;padding-left:22px}
code{font:.88em/1.5 "JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  background:var(--code-bg);padding:.12em .38em;border-radius:5px;overflow-wrap:anywhere}
pre{background:var(--pre-bg);color:var(--pre-text);padding:14px 16px;border-radius:12px;overflow:auto;
  font-size:13.5px;line-height:1.55;position:relative;border:1px solid var(--line);-webkit-overflow-scrolling:touch;tab-size:4}
pre code{background:none;padding:0;color:inherit;font-size:inherit;overflow-wrap:normal}
.copy{position:absolute;top:8px;right:8px;opacity:0;transition:opacity .15s;font-size:12px;height:26px;
  padding:0 9px;border-radius:6px;border:1px solid #3a4050;background:#2a2f3d;color:#dfe3ea;cursor:pointer}
pre:hover .copy,.copy:focus{opacity:1}
@media (hover:none){.copy{opacity:.85}}
.tablewrap{overflow-x:auto;margin:14px 0;border-radius:10px;-webkit-overflow-scrolling:touch}
table{border-collapse:collapse;width:100%;font-size:14.5px}
th,td{border:1px solid var(--line);padding:7px 11px;text-align:left;vertical-align:top}
th{background:var(--th);font-weight:600}
tr:nth-child(even) td{background:color-mix(in srgb,var(--th) 45%,transparent)}
blockquote{margin:16px 0;padding:10px 16px;border-left:4px solid var(--line);background:var(--bg);border-radius:0 12px 12px 0}
blockquote.callout.warn{border-left-color:var(--warn);background:var(--warn-bg)}
blockquote.callout.warn > p:first-child strong:first-child{color:var(--warn)}
blockquote.callout.info{border-left-color:var(--info);background:var(--info-bg)}
blockquote.callout.info > p:first-child strong:first-child{color:var(--info)}
blockquote p{margin:6px 0}
details.quiz{border:1px solid var(--line);border-radius:12px;margin:10px 0;background:var(--bg);overflow:hidden}
details.quiz summary{cursor:pointer;padding:11px 14px;font-weight:600;list-style:none;position:relative;padding-right:90px}
details.quiz summary::-webkit-details-marker{display:none}
details.quiz summary::after{content:"Show answer";position:absolute;right:12px;top:10px;font-size:12px;font-weight:600;
  color:var(--accent);background:var(--accent-soft);padding:2px 8px;border-radius:999px}
details.quiz[open] summary::after{content:"Hide"}
details.quiz[open] summary{border-bottom:1px solid var(--line)}
details.quiz > *:not(summary){margin:10px 14px}
li{margin:3px 0}
ul,ol{padding-left:1.4em}
.pager{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:30px;padding-top:16px;border-top:1px solid var(--line);font-size:14px}
.pager a{display:block;border:1px solid var(--line);border-radius:12px;padding:10px 14px;color:var(--text)}
.pager a:hover{border-color:var(--accent);text-decoration:none}
.pager small{display:block;color:var(--muted);font-size:12px}
.pager .next{text-align:right}
.totop{position:fixed;right:16px;bottom:16px;width:44px;height:44px;border-radius:50%;border:1px solid var(--line);
  background:var(--panel);cursor:pointer;box-shadow:var(--shadow);font-size:18px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:20}
.totop.show{opacity:1;pointer-events:auto}
::highlight(search){background:var(--mark);color:inherit}
footer{max-width:920px;margin:0 auto;color:var(--muted);font-size:13px;text-align:center}

/* tablet & phone: off-canvas sidebar */
@media (max-width:1024px){
  .layout{grid-template-columns:1fr}
  aside{position:fixed;left:0;top:var(--top);width:min(330px,88vw);height:calc(100vh - var(--top));height:calc(100dvh - var(--top));
    transform:translateX(-102%);transition:transform .22s ease;z-index:35;box-shadow:0 0 40px rgba(0,0,0,.25);visibility:hidden}
  body.nav-open aside{transform:none;visibility:visible}
  .backdrop{display:block;position:fixed;inset:var(--top) 0 0 0;background:rgba(0,0,0,.35);z-index:30;opacity:0;pointer-events:none;transition:opacity .2s}
  body.nav-open .backdrop{opacity:1;pointer-events:auto}
  body.nav-open{overflow:hidden}
  #menuBtn,#searchBtn{display:inline-flex}
}
@media (max-width:640px){
  :root{--top:52px}
  body{font-size:15.5px}
  .topbar{padding:0 8px;gap:6px}
  .brand small,.btn .lbl{display:none}
  .brand{font-size:15px}
  main{padding:14px 8px 64px}
  .hero{padding:20px 16px}
  .note{padding:20px 15px 18px;border-radius:12px}
  .note h2 a{font-size:11.5px}
  pre{font-size:12.5px;padding:12px;margin-left:-4px;margin-right:-4px;border-radius:10px}
  table{font-size:13.5px}
  th,td{padding:6px 8px}
  blockquote{padding:8px 12px}
  .pager{grid-template-columns:1fr}
  .pager .next{text-align:left}
  ul.meta{padding:10px 12px}
}
@media print{
  .topbar,aside,.totop,.progress,.copy,.pager,.backdrop,.mini-toc{display:none!important}
  .layout{display:block;padding:0}
  .note,.hero{box-shadow:none;border:0;break-after:page}
  pre{white-space:pre-wrap}
  details.quiz{display:block} details.quiz > *{display:block}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
"""

JS = r"""
(function(){
  'use strict';
  var root=document.documentElement, body=document.body;

  /* ---------- theme ---------- */
  var themeBtn=document.getElementById('themeBtn');
  function currentTheme(){return root.getAttribute('data-theme')==='dark'?'dark':'light';}
  function syncTheme(){
    var dark=currentTheme()==='dark';
    themeBtn.querySelector('.ico').textContent=dark?'☀':'☾';
    themeBtn.querySelector('.lbl').textContent=dark?'Light':'Dark';
    themeBtn.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');
    themeBtn.setAttribute('aria-pressed',String(dark));
    var m=document.querySelector('meta[name="theme-color"]'); if(m)m.setAttribute('content',dark?'#161920':'#ffffff');
  }
  themeBtn.addEventListener('click',function(){
    var next=currentTheme()==='dark'?'light':'dark';
    root.setAttribute('data-theme',next);
    try{localStorage.setItem('dn-theme',next);}catch(e){}
    syncTheme();
  });
  syncTheme();

  /* ---------- sidebar (mobile) ---------- */
  var q=document.getElementById('q');
  function openNav(){body.classList.add('nav-open');document.getElementById('menuBtn').setAttribute('aria-expanded','true');}
  function closeNav(){body.classList.remove('nav-open');document.getElementById('menuBtn').setAttribute('aria-expanded','false');}
  document.getElementById('menuBtn').addEventListener('click',function(){body.classList.contains('nav-open')?closeNav():openNav();});
  document.getElementById('searchBtn').addEventListener('click',function(){openNav();setTimeout(function(){q.focus();},60);});
  document.querySelector('.backdrop').addEventListener('click',closeNav);
  document.querySelectorAll('aside a').forEach(function(a){a.addEventListener('click',closeNav);});

  /* ---------- tables + copy buttons ---------- */
  document.querySelectorAll('.note table').forEach(function(t){
    var w=document.createElement('div');w.className='tablewrap';t.parentNode.insertBefore(w,t);w.appendChild(t);});
  document.querySelectorAll('pre').forEach(function(p){
    var b=document.createElement('button');b.className='copy';b.type='button';b.textContent='Copy';
    b.addEventListener('click',function(){
      var code=p.querySelector('code'), text=(code?code.textContent:p.textContent).replace(/\s+$/,'');
      function done(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy';},1200);}
      if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(done,fallback);}else{fallback();}
      function fallback(){var ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done();}catch(e){}document.body.removeChild(ta);}
    });
    p.appendChild(b);});

  /* ---------- search ---------- */
  var status=document.getElementById('searchStatus');
  var items=Array.prototype.map.call(document.querySelectorAll('aside li'),function(li){
    var a=li.querySelector('a'), id=a.getAttribute('href').slice(1), art=document.getElementById(id);
    return {li:li,a:a,art:art,text:(li.textContent+' '+(art?art.textContent:'')).toLowerCase()};
  });
  var parts=document.querySelectorAll('aside .part, aside .phase');
  var canHighlight=!!(window.CSS&&CSS.highlights&&window.Highlight);
  var timer=null;
  function highlight(terms,arts){
    if(!canHighlight)return;
    CSS.highlights.delete('search');
    if(!terms.length)return;
    var ranges=[], limit=3000;
    arts.forEach(function(art){
      var walker=document.createTreeWalker(art,NodeFilter.SHOW_TEXT,null);var node;
      while((node=walker.nextNode())&&ranges.length<limit){
        var low=node.nodeValue.toLowerCase();
        terms.forEach(function(t){var i=low.indexOf(t);
          while(i!==-1&&ranges.length<limit){var r=new Range();r.setStart(node,i);r.setEnd(node,i+t.length);ranges.push(r);i=low.indexOf(t,i+t.length);}});
      }
    });
    if(ranges.length)CSS.highlights.set('search',new Highlight(...ranges));
  }
  function runSearch(){
    var v=q.value.toLowerCase().trim(), terms=v.split(/\s+/).filter(Boolean), hits=[];
    items.forEach(function(it){
      var ok=terms.every(function(t){return it.text.indexOf(t)!==-1;});
      it.li.classList.toggle('hidden',!ok);
      if(ok&&terms.length)hits.push(it);
    });
    parts.forEach(function(p){
      if(p.classList.contains('phase')){p.classList.toggle('hidden',terms.length>0);return;}
      var any=p.querySelector('li:not(.hidden)');p.classList.toggle('hidden',!any);});
    if(!terms.length){status.textContent='';}
    else if(!hits.length){status.textContent='No notes match “'+q.value.trim()+'”';}
    else{status.textContent=hits.length+' note'+(hits.length>1?'s':'')+' match · Enter opens the first';}
    highlight(terms,hits.map(function(h){return h.art;}));
    return hits;
  }
  q.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(runSearch,120);});
  q.addEventListener('search',runSearch);
  q.addEventListener('keydown',function(e){
    if(e.key==='Enter'){var hits=runSearch();if(hits.length){closeNav();location.hash=hits[0].a.getAttribute('href');}}
    if(e.key==='Escape'){q.value='';runSearch();q.blur();}
  });
  document.addEventListener('keydown',function(e){
    var tag=(document.activeElement&&document.activeElement.tagName)||'';
    if(e.key==='/'&&tag!=='INPUT'&&tag!=='TEXTAREA'){e.preventDefault();if(window.innerWidth<=1024)openNav();q.focus();}
    if(e.key==='Escape')closeNav();
  });

  /* ---------- active note + progress + back to top ---------- */
  var byId={};items.forEach(function(it){byId[it.art&&it.art.id]=it.a;});
  if('IntersectionObserver' in window){
    var obs=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return;
      items.forEach(function(it){it.a.classList.remove('active');});
      var a=byId[e.target.id];if(a){a.classList.add('active');
        if(!body.classList.contains('nav-open')){var s=a.closest('aside'),r=a.getBoundingClientRect(),sr=s.getBoundingClientRect();
          if(r.top<sr.top+60||r.bottom>sr.bottom-20)s.scrollTop+=r.top-sr.top-sr.height/3;}}
    });},{rootMargin:'-40% 0px -55% 0px'});
    document.querySelectorAll('article.note').forEach(function(a){obs.observe(a);});
  }
  var bar=document.querySelector('.progress'), toTopBtn=document.querySelector('.totop'), ticking=false;
  function onScroll(){var h=document.documentElement, max=h.scrollHeight-h.clientHeight;
    bar.style.width=(max>0?h.scrollTop/max*100:0)+'%';toTopBtn.classList.toggle('show',h.scrollTop>800);ticking=false;}
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(onScroll);}},{passive:true});
  toTopBtn.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'});});
  onScroll();
})();
"""

HEAD_JS = r"""(function(){try{var t=localStorage.getItem('dn-theme');
if(!t)t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
document.documentElement.setAttribute('data-theme',t);}catch(e){}})();"""

roadmap = "".join(
    f'<a class="{"s" if lo >= FIRST_SUPPLEMENTARY else ""}" href="#note-{lo:03d}"><b>{html.escape(lbl)}</b>'
    f'<span>{lo:03d}–{hi:03d}</span></a>'
    for lo, hi, lbl in PARTS if any(lo <= n["num"] <= hi for n in notes)
)

page = f"""<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#ffffff">
<title>Docker Course Notes — Go With Habib</title>
<script>{HEAD_JS}</script>
<style>{CSS}</style>
</head>
<body>
<header class="topbar">
  <button class="btn" id="menuBtn" type="button" aria-label="Open contents" aria-controls="sidebar" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
  <a class="brand" href="#top"><span class="logo">🐳</span><span>Docker Course Notes <small>· Go With Habib</small></span></a>
  <div class="spacer"></div>
  <button class="btn" id="searchBtn" type="button" aria-label="Search notes"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button>
  <button class="btn" id="themeBtn" type="button"><span class="ico">☾</span><span class="lbl">Dark</span></button>
</header>
<div class="progress"></div>
<div class="backdrop"></div>
<div class="layout" id="top">
<aside id="sidebar" aria-label="Contents">
  <div class="searchbox">
    <input id="q" class="search" type="search" placeholder="Search all notes…  ( / )" autocomplete="off" spellcheck="false" aria-label="Search notes">
    <div class="search-status" id="searchStatus" aria-live="polite"></div>
  </div>
  {''.join(nav)}
</aside>
<main>
  <section class="hero">
    <h1>🐳 Docker: Fundamentals to Advanced</h1>
    <p>English notes from the Bangla video series by <strong>Go With Habib</strong>: Docker and Linux basics, then networking from the ground up (OSI, TCP/UDP, HTTP, DNS, TLS, IP, Ethernet, DHCP, subnets, switches, ARP, routing tables).</p>
    <p>The <span style="color:var(--supp);font-weight:650">supplementary chapters</span> ({FIRST_SUPPLEMENTARY:03d}–{last:03d}) finish the course in the same fundamentals-first style. They cover loopback, NAT, namespaces and cgroups by hand, how Docker networking and storage work underneath, Dockerfiles, registries, Compose, production, security, debugging, orchestration and a capstone. They're written to complete the course and don't come from the videos.</p>
    <div class="stats"><span class="stat">{n_video} video notes</span><span class="stat s">{n_supp} supplementary chapters</span><span class="stat">Press / to search</span></div>
    <div class="roadmap">{roadmap}</div>
  </section>
  {''.join(arts)}
  <footer>Generated from the markdown notes in this folder.</footer>
</main>
</div>
<button class="totop" type="button" aria-label="Back to top">↑</button>
<script>{JS}</script>
</body>
</html>
"""
OUT.write_text(page, encoding="utf-8")
print(f"wrote {OUT}: {count} notes ({n_video} video + {n_supp} supplementary), {OUT.stat().st_size/1024:.0f} KB")
