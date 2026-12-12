# UDP In Details — [Docker] 031

- **Video:** [[Docker] 031 - UDP In Details | English & Bangla](https://www.youtube.com/watch?v=jnBJpX5niNg)
- **Channel:** Go With Habib · **Length:** 29:45
- **Playlist position:** #32
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [TCP In Details](docker-030-tcp-in-details.md). The instructor says to watch that one first, even if you skip this.
- **Next:** [HTTP/1.0 In Details](docker-032-http-1.0-in-details.md)

---

## 1. Why TCP/UDP matter for networking ([0:53](https://www.youtube.com/watch?v=jnBJpX5niNg&t=53s))
- It's tempting to skip TCP/UDP and go straight to "networking", but they are closely tied to it. Once the pieces connect, you'll see how networking really works.

## 2. The UDP header ([1:47](https://www.youtube.com/watch?v=jnBJpX5niNg&t=107s))

UDP = **User Datagram Protocol**. Its unit is a **datagram** (TCP's is a segment).

```
 0                   16                  31   (bits)
+-------------------+-------------------+
|  Source Port 16   | Destination Port 16|
+-------------------+-------------------+
|     Length 16     |    Checksum 16    |
+-------------------+-------------------+
|                 DATA ...              |
+---------------------------------------+
```

- **4 fields × 16 bits = 64 bits = 8 bytes.**
- **The UDP header is always exactly 8 bytes.** It has no options, so the size never changes.
- Compare with TCP: a minimum of 20 bytes and up to 60 bytes with options ([5:19](https://www.youtube.com/watch?v=jnBJpX5niNg&t=319s)).

### Source / Destination port ([3:55](https://www.youtube.com/watch?v=jnBJpX5niNg&t=235s))
- Same as in TCP. The sender's source port is an **ephemeral (dynamic/private) port** picked by the OS, so replies know where to go. The destination port is the receiver's port.

### Length ([10:11](https://www.youtube.com/watch?v=jnBJpX5niNg&t=611s))
- The **total size of the datagram (header + data)**.
- The receiver knows the header is always 8 bytes, so **data = Length − 8 bytes**. Anything beyond that is ignored.
- Because the header size is fixed, UDP doesn't need TCP's *Data Offset* field.

> The instructor's example counts in bits (total 100 bits − 64-bit header = 36 bits of data). In the real protocol, **Length is measured in bytes**, so the minimum value is 8 (a header with no data).

### Checksum ([11:40](https://www.youtube.com/watch?v=jnBJpX5niNg&t=700s))
Works the same way as TCP's checksum.

- A 16-bit chunk is called a **word**.
- **Sender:**
  1. Set the checksum field to 0.
  2. Lay out the whole datagram as 16-bit words, line by line.
  3. **Add** them (binary addition).
  4. If the sum overflows to 17 bits, take the extra **carry bit and add it back** to the lowest bit (the "end-around carry"), so the result fits in 16 bits again.
  5. **Flip all the bits** (**one's complement**) and put the result in the checksum field.
- **Receiver:** adds all the words *including* the checksum.
  - **All 1s** → data is OK, so accept it.
  - **Anything else** → corrupted, so **drop it**.

Binary addition refresher ([13:45](https://www.youtube.com/watch?v=jnBJpX5niNg&t=825s)):

| a + b | result | carry |
|---|---|---|
| 0 + 0 | 0 | 0 |
| 0 + 1 | 1 | 0 |
| 1 + 0 | 1 | 0 |
| 1 + 1 | 0 | 1 |

> ⚠️ **Key difference from TCP:** a UDP receiver **drops corrupted data but never asks for it again** ([21:06](https://www.youtube.com/watch?v=jnBJpX5niNg&t=1266s)). The sender just keeps sending.

---

## 3. What UDP does *not* do ([6:46](https://www.youtube.com/watch?v=jnBJpX5niNg&t=406s))

| | TCP | UDP |
|---|---|---|
| Connection setup | 3-way handshake (SYN → SYN+ACK → ACK) | ❌ none. Starts sending right away |
| Acknowledgments | every segment is ACKed | ❌ none |
| Lost / corrupted data | sent again | ❌ dropped and gone |
| Sequence numbers / ordering | yes | ❌ no |
| Flow control (window) | yes | ❌ no |
| Connection close | 4-step FIN/ACK | ❌ none |
| Header size | 20–60 bytes | **8 bytes (fixed)** |
| Speed | slower | **faster** |
| Reliability | guaranteed | best-effort ("if it arrives, good; if not, too bad") |

- UDP's only job is to **send**. The sender keeps sending, and the receiver accepts what it can ([25:05](https://www.youtube.com/watch?v=jnBJpX5niNg&t=1505s)).
- So "Hello World" could arrive as "Hello Wife" 😄, or part of it could be missing, and nobody would fix it.

## 4. When to use which ([21:43](https://www.youtube.com/watch?v=jnBJpX5niNg&t=1303s))

**UDP:** when **speed matters more than accuracy**
- Video calls, live streaming (e.g. Facebook Live).
- A video has around 24–30 frames per second. If you send 26 frames and the other side gets 24, nobody notices. Even if most of a second is lost, it's only a brief stutter.
- Waiting for handshakes, ACKs and retransmissions would only add delay. Old frames are useless by the time they'd arrive.

**TCP:** when you need **100% accuracy**
- Banking and payments. If you send 1 crore taka, it can't arrive as 1 lakh.
- Web pages / HTTP(1.1, 2), REST APIs, file transfer, email.

> **Rule of thumb:** accuracy needed → **TCP**. Speed needed and some loss is OK → **UDP**.

## 5. QUIC: getting the best of both ([26:40](https://www.youtube.com/watch?v=jnBJpX5niNg&t=1600s))
- **QUIC** is a newer transport protocol that **runs on top of UDP**.
- It adds TCP-like reliability (resending lost data) but is **faster than TCP**.
- **HTTP/3** uses QUIC. More on this in a later class.

## 6. Big picture & what's next ([27:14](https://www.youtube.com/watch?v=jnBJpX5niNg&t=1634s))
- With TCP and UDP covered, the transport layer (L4) is done. Topics coming next:
  - **Application layer:** HTTP, SSL/TLS, DNS
  - **Network layer (L3):** IP. How data hops router to router (e.g. Bangladesh → USA)
  - **Data link layer (L2):** local delivery. Devices on the same home router can talk without going out to the public internet
- **Next class:** HTTP versions 1.0, 1.1, 2.0 and 3.0, and how REST sits on HTTP, which sits on TCP.
- The instructor's point: we often know the individual pieces (REST, HTTP, TCP...) but **don't connect the dots**. Once you see the flow, you don't need to memorize the terms.

---

## Quick cheat sheet

| Field | Size | Purpose |
|---|---|---|
| Source port | 16 b | sender's (usually ephemeral) port |
| Destination port | 16 b | receiver's port |
| Length | 16 b | header + data, in bytes (minimum 8) |
| Checksum | 16 b | one's-complement sum to detect corruption (drop only, never resend) |
| **Header total** | **8 bytes, fixed** | |

**UDP = no handshake, no ACKs, no resending, no ordering, no FIN. Small, simple, fast.**
