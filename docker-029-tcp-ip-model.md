# TCP/IP Model — [Docker] 029

- **Video:** [[Docker] 029 - TCP/IP Model](https://www.youtube.com/watch?v=Uzah4X4aSzw)
- **Channel:** Go With Habib · **Length:** 19:08 · **Playlist position:** #29
- **Language:** Bangla (with English terms). These notes are in English.
- Next: [030 — TCP in Details](docker-030-tcp-in-details.md)

---

## 1. OSI is theory; TCP/IP is what's used ([0:00](https://www.youtube.com/watch?v=Uzah4X4aSzw&t=0s))
- The OSI model (class 028) is a **philosophical, conceptual** model. In real life the whole world runs on **TCP/IP**.
- TCP/IP has **5 layers** (in this course's version). **Presentation and session are merged into application.**

```
 OSI (7)               TCP/IP (5)
 L7 Application  ┐
 L6 Presentation ├──▶  Application
 L5 Session      ┘
 L4 Transport    ───▶  Transport
 L3 Network      ───▶  Network (Internet)
 L2 Data link    ───▶  Data link
 L1 Physical     ───▶  Physical
```

> **Note:** the original RFC 1122 TCP/IP model has **4 layers**: Application, Transport, Internet, and Link (data link and physical together). The 5-layer version is common in textbooks.

### The naming convention used by engineers ([1:39](https://www.youtube.com/watch?v=Uzah4X4aSzw&t=99s))
- Even when talking about TCP/IP, engineers keep the **OSI numbering**: application = **L7** (never "L5"), transport = L4, network = L3, data link = L2, physical = L1.

## 2. The application does three jobs ([3:17](https://www.youtube.com/watch?v=Uzah4X4aSzw&t=197s))
- In real apps (the browser, Messenger, WhatsApp) the **application itself**:
  - formats the data: `"hello"` → `{"message":"hello"}` (JSON) → compressed → binary
  - manages the **session**: online/offline indicators, reconnecting

## 3. Transport layer: TCP vs UDP ([5:44](https://www.youtube.com/watch?v=Uzah4X4aSzw&t=344s))
| | **TCP** — Transmission Control Protocol | **UDP** — User Datagram Protocol |
|---|---|---|
| Delivery | **controlled**: every byte arrives, in order | best effort: some data may be lost |
| Unit | **segment** | **datagram** |
| Use when | losing data is unacceptable: text, JSON, XML, images, important messages | small losses are OK: **live video streaming**, calls, games |
| Example | "I love you" must arrive intact, not "I ove u" | losing 1–2 frames out of 10 million doesn't matter |

- Interview answer: *TCP guarantees delivery and order. With UDP, some data may be lost. Use TCP for critical data and UDP for real-time streaming* ([11:35](https://www.youtube.com/watch?v=Uzah4X4aSzw&t=695s)).

## 4. Encapsulation in TCP/IP ([9:04](https://www.youtube.com/watch?v=Uzah4X4aSzw&t=544s))
```
Transport  [srcPort | data | dstPort]                      → segment (TCP) / datagram (UDP)
Network    [srcIP | segment/datagram | dstIP]              → packet
Data link  [srcMAC | packet | dstMAC]                      → frame
Physical   010110…                                          → bits
```

## 5. History ([12:24](https://www.youtube.com/watch?v=Uzah4X4aSzw&t=744s))
- **ARPANET** (Advanced Research Projects Agency Network) was created under the **US Department of Defense** in **1969**.
- The motivation was the **Cold War** (USA vs USSR): a resilient network to share data between universities, army camps and research sites, so that data wouldn't be lost if one computer was destroyed.
- TCP/IP was developed over roughly **1972–1980**. That's **before OSI (1984)**, but OSI is taught first because it's the clean, fundamental model.
- TCP/IP grew in a messy way; protocols came in random order. OSI later helped make networking standard across vendors and OSes (Mac vs Windows, Google vs IBM).

> **Note:** TCP/IP was designed by Vint Cerf and Bob Kahn (1974 paper). ARPANET switched to TCP/IP on **1 January 1983**.

## 6. What a software engineer needs ([16:27](https://www.youtube.com/watch?v=Uzah4X4aSzw&t=987s))
- Know these four very well: **application, transport, network, data link**, and their protocols. Physical-layer detail is for electrical engineers. It's optional.
- Coming next: TCP in depth, IP, MAC, what the internet is.
- 📝 **Write about what you learn** (LinkedIn, a blog). Writing forces understanding. Ignore likes, discuss with friends, and learn more than what's taught.

---

## Quick cheat sheet
- TCP/IP (5): **Application (L7) · Transport (L4) · Network (L3) · Data link (L2) · Physical (L1)**.
- **TCP** → segment, reliable · **UDP** → datagram, fast, may lose data.
- ARPANET (US DoD, 1969) → TCP/IP (1970s) → OSI (1984).
