# HTTP/1.0 In Details — [Docker] 032

- **Video:** [[Docker] 032 - HTTP/1.0 In Details | English & Bangla](https://www.youtube.com/watch?v=NqyUJl9GsYM)
- **Channel:** Go With Habib · **Length:** 37:07
- **Playlist position:** #33
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [UDP In Details](docker-031-udp-in-details.md) · Also see [TCP In Details](docker-030-tcp-in-details.md). This note relies on TCP.

---

## 1. Where we are: from L4 to L7 ([0:12](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=12s))

- Last classes covered **TCP and UDP**, which are **transport layer (L4)** protocols.
- Now we move up to the **application layer (L7)**, starting with **HTTP/1.0**.
- Why the course goes L4 → L7 before L3/L2/L1: going this way makes it easier to **connect the dots**, so networking "grows" in your head step by step.

## 2. What HTTP is ([2:16](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=136s))

| Acronym | Full form | Layer |
|---|---|---|
| **HTTP** | **HyperText Transfer Protocol** | L7 Application |
| TCP | Transmission Control Protocol | L4 Transport |
| UDP | User Datagram Protocol | L4 Transport |

- Quick recap: **TCP** resends missing or broken data. **UDP** keeps sending, and whatever is lost or broken is just gone.
- HTTP is another set of rules, but at the application layer.

## 3. A bit of history ([3:45](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=225s))

- **HTTP/1.0 came out in 1996.** (The instructor says "one point zero".)
- For context: Google was founded in **1998** and Facebook in **2004**. When HTTP/1.0 arrived, the big companies of today didn't exist (Yahoo was around).
- **What the web looked like in 1996** ([12:31](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=751s)):
  - Mostly **read-only, static websites**: plain HTML, some CSS, and **images were rare**.
  - Users didn't create content (no Facebook posts). You just read pages and clicked links.
  - Computers had slow memory and weak CPUs.
- So HTTP/1.0 was designed for a simple world, and that's where its problems come from (§7).

## 4. Seeing HTTP in the browser ([5:04](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=304s))

- Right-click → **Inspect** → **Network** tab → reload the page.
- Each row is one HTTP request (HTML, JSON, JPEG images...).
- Click a request (e.g. a `.jpeg`) to see:
  - **Headers**: General (request URL, **method** e.g. `GET`), Request Headers, Response Headers
  - **Preview / Response**: for an image, the body is **binary data**

## 5. Request & Response format in HTTP/1.0 ([9:04](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=544s))

A simplified example: the client (a browser on your PC) asks the server for an image.

**Request** (client → server):
```http
GET /roman.jpeg HTTP/1.0
```
- `GET` = method · `/roman.jpeg` = the resource you want · `HTTP/1.0` = protocol version
- Headers (e.g. `Accept`) can be added, but they're optional.

**Response** (server → client):
```http
HTTP/1.0 200 OK
Content-Type: image/jpeg

<binary image data...>
```
- Version, **status code** (`200`) and status text (`OK`), then headers like `Content-Type`, then the **data** (the body).

> The request is just **text**. It gets turned into binary and sent using TCP's rules.

## 6. How HTTP/1.0 uses TCP: the 6 rules ([13:54](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=834s))

The application layer **can't send data on its own**. It goes down through Presentation → Session → **Transport (TCP)**. HTTP is basically a **wrapper protocol around TCP**. Its rules describe how to use TCP to complete a request.

What it looks like in code (pseudo-code from the class, [15:58](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=958s)):
```js
conn = http.connect("190.0.0.6:80")   // 1. open a connection (port 80 = HTTP)
page = conn.get("/world-war")         // 2. send the request, get the page back
```
Your browser does exactly this behind the scenes every time you open a page.

### The HTTP/1.0 rules ([21:08](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=1268s))
1. The **user wants to send data** to the server.
2. That data becomes an **HTTP request**.
3. To complete it, HTTP **creates a TCP connection**. It asks the **kernel** (where TCP is implemented), and the kernel does the **3-way handshake** (SYN → SYN+ACK → ACK).
4. **Send the data over the TCP connection.** The request text (e.g. `GET /world-war HTTP/1.0`) is converted to binary and split into **TCP segments**. Each segment is sent and ACKed.
5. The **server sends a response** back (e.g. `HTTP/1.0 200 OK` + the HTML of the page).
6. **The TCP connection is closed** (4-step FIN/ACK). In HTTP/1.0 **the server closes it** right after sending the response ([29:04](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=1744s)).

```
Client                                   Server
  |── SYN ───────────────────────────────▶|
  |◀────────────────────────── SYN+ACK ───|   TCP connect
  |── ACK ───────────────────────────────▶|
  |── GET /index.html HTTP/1.0 (segments)▶|
  |◀──────────── HTTP/1.0 200 OK + body ──|
  |◀─ FIN / ACK / FIN / ACK (close) ─────▶|   server closes
```

> **One request = one TCP connection, and it is closed right after.**

## 7. The problem: a real page needs many requests ([29:46](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=1786s))

- Opening even a single page today makes **100+ requests** (the instructor's demo showed about 110).
- Even a simple 1996-style page needs several:
  1. `/index.html`
  2. `/logo.png` (an image inside the HTML)
  3. `/style.css`
  4. `/script.js`

With HTTP/1.0, each one goes like this ([32:40](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=1960s)):

```
[handshake] GET /index.html  → response → [close]
[handshake] GET /logo.png    → response → [close]
[handshake] GET /style.css   → response → [close]
[handshake] GET /script.js   → response → [close]
```

- The requests go **one after another**. You can't send the next request until the current one finishes.
- If `index.html` is large and takes 5 s, the small files (1 s each) just **wait**.

## 8. Drawbacks of HTTP/1.0 ([35:27](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=2127s))

1. **3-way handshake for every request**: extra round trips before any data moves.
2. **4-step close for every request**: more overhead after the data.
3. **One request = one new TCP connection**: the **biggest problem**. Every file, image and script pays for a full connect + close.
4. **One at a time**: a slow response blocks everything behind it.

→ Slow, and wasteful for the weak hardware of the time.

> In practice, browsers of that era often opened a few connections **at the same time** to work around this. Each one still cost a full handshake and close.

## 9. What's next ([36:46](https://www.youtube.com/watch?v=NqyUJl9GsYM&t=2206s))
- Between **1997 and 1998, HTTP/1.1** arrived to fix these problems. Covered in the next class (033).

---

## Quick cheat sheet

| | HTTP/1.0 |
|---|---|
| Year | 1996 |
| Layer | L7 Application, runs on **TCP** (default port **80**) |
| Request line | `METHOD /path HTTP/1.0` (+ optional headers) |
| Response line | `HTTP/1.0 <code> <text>` + headers + body |
| Connection model | **new TCP connection per request**, closed by the server after the response |
| Concurrency | one request at a time per connection |
| Main pain | handshake + close for every single file → slow pages |
