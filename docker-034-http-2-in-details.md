# HTTP/2 In Details — [Docker] 034

- **Video:** [[Docker] 034 - HTTP/2 In Details](https://www.youtube.com/watch?v=lUSOfEdpNXc)
- **Channel:** Go With Habib · **Length:** 27:09 · **Playlist position:** #35
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [HTTP/1.1](docker-033-http-1.1-in-details.md)

---

## 1. Recap of the problem ([0:05](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=5s))
- **1.0:** a new TCP connection per request.
- **1.1:** one TCP connection, but responses come back **in order**. A slow response A **blocks** fast B and C (head-of-line blocking). Browsers worked around it by opening about 6 TCP connections, which costs memory and CPU.

## 2. The HTTP/2 idea: streams over one connection ([3:28](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=208s))
- One pipe (one TCP connection), but carrying many different requests at once. "Water, oil, milk and honey in one pipe" sounds like it would mix, so how does it work? ([4:16](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=256s))
- HTTP/2's answer:
  1. Convert each request (method, path, headers, body) to **binary**.
  2. Give each request its own **stream ID**: `index.html` → stream 1, `style.css` → stream 3, `index.js` → stream 5, ...
  3. Cut each stream's data into small **chunks** (**frames**), each with a header that carries its **stream ID**.
  4. **Interleave** frames from different streams and send them over the **single TCP connection**.

```
Client  ──[1][3][5] [1][7][3] [1][5] …──▶  Server     (frames tagged with stream IDs)
Client  ◀──[3][5] [3] [1][1][5] …─────────  Server     (responses in ANY order)
```
- How much data goes into each chunk is up to the HTTP/2 implementation. A flag (`END_STREAM`) marks a stream's last frame, so the receiver knows when a request or response is complete ([13:34](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=814s)).

### Server side ([14:21](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=861s))
- The server starts processing each request as soon as **its** stream is complete. It sends back **whatever is ready first** (say, responses 2 and 3 before 1), tagged with the same stream ID.
- The client **reassembles** the frames per stream. **No more waiting for the slow one.**
- Because computers do billions of operations per second, the interleaved chunks *feel* fully parallel ([17:39](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=1059s)).

### Stream ID rule ([18:32](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=1112s))
- Streams the **client** opens use **odd** IDs (1, 3, 5...).
- Streams the **server** opens on its own (server push) use **even** IDs (2, 4, 6...).

## 3. Benefits ([19:23](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=1163s))
1. **Parallel requests and responses** (multiplexing) over **one** TCP connection.
2. **No HTTP-level blocking**: responses don't wait for each other.
3. **Binary framing**, which is efficient to parse.
- Modern browsers use HTTP/2, and so does **gRPC** ([20:12](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=1212s)).
- Browsers **negotiate** versions: they speak 1.1 to 1.1-only servers and 2 (or 3) to servers that support it. Check the "Protocol" column in DevTools → Network ([22:03](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=1323s)).

> **Notes:**
> - HTTP/2 also brings **HPACK header compression** and stream **prioritization**. Server push exists in the spec, but browsers have since removed support for it.
> - HTTP/2 removes HOL blocking at the **HTTP** layer, but **TCP-level HOL blocking remains**: one lost TCP packet stalls every stream. That's what HTTP/3 fixes.

## 4. HTTP sits on top of TCP ([22:52](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=1372s))
- HTTP/1.0, 1.1 and 2 are **L7** protocols, and all of them use **TCP (L4)** underneath.
- The app only says "send this much data". The handshake, flags, ACKs, retransmission and flow control all belong to **TCP**. When you work at L7 you don't think about them; at L4 you do.

## 5. HTTP/3 (pointer) ([26:16](https://www.youtube.com/watch?v=lUSOfEdpNXc&t=1576s))
- **HTTP/3** runs on **QUIC**, a transport protocol built on top of **UDP**. It's faster and more advanced. Out of scope here.
- Next: **SSL/TLS**.

---

## Quick cheat sheet
| | HTTP/1.0 | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|---|
| Connections | 1 per request | 1 persistent (+browser ×6) | **1, multiplexed** | 1 (QUIC) |
| Format | text | text | **binary frames** | binary |
| Ordering | — | in order (HOL) | **any order, per stream** | per stream, no TCP HOL |
| Transport | TCP | TCP | TCP | **UDP/QUIC** |
| Year | 1996 | 1997/99 | 2015 | 2022 |
