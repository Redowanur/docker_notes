# HTTP/1.1 In Details — [Docker] 033

- **Video:** [[Docker] 033 - HTTP/1.1 In Details](https://www.youtube.com/watch?v=TigXFg-VHoA)
- **Channel:** Go With Habib · **Length:** 35:44 · **Playlist position:** #34
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [HTTP/1.0 In Details](docker-032-http-1.0-in-details.md)

---

## 0. "How do I remember all this?" ([0:05](https://www.youtube.com/watch?v=TigXFg-VHoA&t=5s))
- Don't try to memorize it; try to **feel** it. Take notes and keep them. When you look back months later, it comes back right away.

## 1. Recap: HTTP/1.0 in one line ([0:56](https://www.youtube.com/watch?v=TigXFg-VHoA&t=56s))
> **For each request: create a TCP connection → send the request → receive the response → close the connection.**

- One page needs HTML + CSS + JS + 100 images = **104 requests**, so **104 TCP connections**, each with a 3-way handshake and a 4-step close.
- Open DevTools → Network on a Wikipedia page and see how many requests a single page makes ([5:13](https://www.youtube.com/watch?v=TigXFg-VHoA&t=313s)).

## 2. HTTP/1.1: one connection, many requests ([6:50](https://www.youtube.com/watch?v=TigXFg-VHoA&t=410s))
- **Persistent connection (keep-alive):** do the 3-way handshake **once**, send **all** the requests over that **one TCP connection**, and close (4-way) at the end.
- **Pipelining:** the client doesn't wait for response A before sending B and C. It can fire A, B, C... one after another.
- ⚠️ But **responses must come back in the same order** the requests were sent. **No parallelism.** If A was sent first, A's response must come first ([11:07](https://www.youtube.com/watch?v=TigXFg-VHoA&t=667s)).
- The instructor says this cut roughly **90% of the overhead**: if 1.0 took 100 s, 1.1 might take ~10 s.

```
Client                                 Server
  │── SYN / SYN+ACK / ACK (once) ────────│
  │── req A ─▶ req B ─▶ req C ─▶         │
  │◀── resp A ◀── resp B ◀── resp C      │   (strictly in order)
  │── req D ─▶ ...                       │
  │── FIN/ACK/FIN/ACK (once at the end) ─│
```

> **Note:** keep-alive (persistent connections) is the big, widely used win of 1.1. **Pipelining** was in the spec, but browsers mostly **disabled** it in practice because of buggy proxies and HOL blocking. Dates: HTTP/1.0 = RFC 1945 (**1996**), HTTP/1.1 = RFC 2068 (**1997**), revised as RFC 2616 (**1999**).

## 3. Drawback: head-of-line (HOL) blocking ([14:30](https://www.youtube.com/watch?v=TigXFg-VHoA&t=870s))
- Requests A, B and C are sent. A takes **10 s** to prepare; B and C take **1 s** each.
- Because responses must be in order, B and C wait behind A: they arrive at **11 s and 12 s** instead of 1–2 s.
- If B and C had come first, part of the page could have rendered early, which is a better user experience ([17:01](https://www.youtube.com/watch?v=TigXFg-VHoA&t=1021s)).

## 4. The browser's workaround: multiple parallel TCP connections ([19:31](https://www.youtube.com/watch?v=TigXFg-VHoA&t=1171s))
- Browsers open **several TCP connections to the same server ahead of time** (typically ~6 per host) and spread the requests over them, so they travel in **parallel**.
- 🚗 **Analogy:** one road meant cars return in the order they left. Building 6–10 roads lets many cars travel at once.
- **This is a browser trick, not part of HTTP/1.1.**
- ❌ Cost: **more TCP connections → more memory and CPU**. That mattered a lot in 1998, when PCs had tiny RAM and Celeron-class CPUs ([24:36](https://www.youtube.com/watch?v=TigXFg-VHoA&t=1476s)).
- That remaining problem led to **HTTP/2** (the next class). Modern browsers use HTTP/2.

## 5. Rant: learn the core, not just frameworks ([27:55](https://www.youtube.com/watch?v=TigXFg-VHoA&t=1675s))
- 95% of people say "HTTPS, SSL, TLS, certificates" without knowing what they do. TLS/SSL gets a full class later.
- Languages and frameworks change (PHP → Node → Go → Rust...). **HTTP (1996) is still here after ~30 years.** Learn core things that don't change.
- 📝 Use LinkedIn as your **personal notebook**: post what you learn, re-read your own posts before interviews, and ignore likes and negative comments. If you can't write about something, you haven't understood it.

---

## Quick cheat sheet
| Version | Connection model | Problem |
|---|---|---|
| **HTTP/1.0** | a new TCP connection **per request** | handshake/close overhead × N |
| **HTTP/1.1** | **one persistent TCP connection**; pipelined requests | responses **in order** → **head-of-line blocking** |
| Browser hack | ~6 parallel TCP connections per host | more memory/CPU |
| **HTTP/2** | (next class) | — |
