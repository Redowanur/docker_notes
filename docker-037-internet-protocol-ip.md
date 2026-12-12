# Internet Protocol (IP) — [Docker] 037

- **Video:** [[Docker] 037 - Internet Protocol - IP](https://www.youtube.com/watch?v=WbVJ19F7VN0)
- **Channel:** Go With Habib · **Length:** 48:28 · **Playlist position:** #38
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [TLS](docker-036-tls.md)

---

## 0. Why this class matters ([0:05](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=5s))
- Two foundation classes remain: **L3 (network layer, IP)** today and **L2 (data link)** next. After that comes "advanced networking".
- The motivating question: you text "I love you" from Bangladesh, and it crosses oceans to a phone in America. **How does each device know where to send it?** That's networking ([0:55](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=55s)).

## 1. Recap: names per layer ([3:22](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=202s))
| Layer | Unit | Header adds |
|---|---|---|
| L4 transport | **segment** | source/dest **port** |
| L3 network | **packet** | source/dest **IP** (+ much more) |
| L2 data link | **frame** | source/dest **MAC** |

- **IP** = **Internet Protocol**, and an "IP address" is an Internet Protocol address.
- Earlier the instructor drew L3 as "just IPs on the sides". The real **IPv4 header** has many fields.

## 2. The IPv4 header ([4:59](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=299s))
```
 0                   1                   2                   3
 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
+-------+-------+-----------+---+-------------------------------+
|Version|  IHL  |   DSCP    |ECN|         Total Length          |
+-------+-------+-----------+---+-----+-------------------------+
|        Identification         |Flags|    Fragment Offset      |
+---------------+---------------+-----+-------------------------+
|  TTL (8)      | Protocol (8)  |       Header Checksum         |
+---------------+---------------+-------------------------------+
|                    Source Address (32)                        |
+---------------------------------------------------------------+
|                 Destination Address (32)                      |
+---------------------------------------------------------------+
|              Options (0–40 bytes, rarely used)                |
+---------------------------------------------------------------+
|                Data = the whole TCP/UDP segment               |
```
Each row = 32 bits = 4 bytes. 5 mandatory rows = **20-byte minimum header**. Options add up to 40 more bytes, for a **maximum of 60** ([10:50](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=650s)).

| Field | Bits | Meaning |
|---|---|---|
| **Version** | 4 | `0100` = 4 → IPv4; `0110` = 6 → IPv6. Everything is binary ([5:47](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=347s)) |
| **IHL** (Internet Header Length) | 4 | header size in 32-bit words: **5 → 20 bytes**, **15 (`1111`) → 60 bytes**. It tells the router where the header ends and the data begins ([10:02](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=602s)) |
| **TOS → DSCP + ECN** | 8 | the old "Type of Service" is now **DSCP** (6 bits, priority) + **ECN** (2 bits, congestion) |
| **Total Length** | 16 | header + data, max **65,535** bytes (2¹⁶−1) ([22:34](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=1354s)) |
| **Identification** | 16 | every fragment of the same original packet carries the **same ID** ([24:16](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=1456s)) |
| **Flags** | 3 | reserved · **DF** (Don't Fragment) · **MF** (More Fragments) |
| **Fragment Offset** | 13 | where this fragment sits in the original, used for reassembly |
| **TTL** (Time To Live) | 8 | hop limit (64 or 128 at the start) |
| **Protocol** | 8 | what's inside: TCP / UDP / ... |
| **Header Checksum** | 16 | error check of the header |
| **Source / Destination Address** | 32 each | the IP addresses |

### DSCP and ECN ([16:46](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=1006s))
- **DSCP = priority.** On a road jammed with traffic you let the ambulance through first. In a hospital, the heart-attack patient comes before the broken hand.
  - **Voice call** (WhatsApp) → highest priority: a delayed "hello" ruins the call.
  - **Browsing** → medium.
  - **10 GB file download** → low: a few seconds or minutes later is fine.
- **ECN = an early congestion warning.** "I'm overloaded, send slower." A router that slows you down is better than one that melts down ("half a loaf is better than none") ([20:05](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=1205s)).

### Fragmentation ([26:44](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=1604s))
🚚 A big truck can't pass a narrow lane, so you split the cargo into small trucks and the receiver reassembles it.
- **DF = 1**: "don't split me" (drop me if I don't fit). **DF = 0**: splitting allowed.
- **MF = 1**: more fragments follow, so wait and collect fragments with the same ID.
- **Fragment offset**: lets the receiver put fragments in the right order even if they arrive shuffled ([30:51](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=1851s)).

### TTL ([31:38](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=1898s))
- Without a limit, packets could circulate between routers forever.
- Each router **decrements TTL by 1**. When it hits **0**, the packet is **dropped**.
- "Only 64 hops to reach America?" Yes, because routing algorithms find short paths. That "magic" comes in later classes ([35:02](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=2102s)).

> **Correction:** the instructor says, admittedly simplifying, that a router forwards to *every* router it's connected to. In reality routers forward each packet out **one** interface chosen from the **routing table** (covered in video 049). Flooding is what hubs (and switches with unknown MACs) do at L2.

### Protocol and checksum ([36:40](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=2200s))
- **Protocol** says what the data section holds: **6 = TCP**, **17 = UDP**, **1 = ICMP**.
- 🪆 From IP's point of view, the entire TCP segment (TCP header + "I love you") is just "data". Layers inside layers.
- **Checksum**: add the header in 16-bit words, then take the **ones' complement** (flip the bits). The receiver adds everything plus the checksum; if the result is all 1s, the header is intact ([38:18](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=2298s)).

### Addresses and why IPv4 is 32 bits ([39:58](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=2398s))
- The source and destination fields are each **32 bits**, which is why an IPv4 address is 32 bits.
- Split it into four 8-bit **octets**, each 0–255: `192.168.10.3`.
- IPv6 (128-bit) works differently and isn't covered here.

## 3. Devices by the layer they can read ([42:27](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=2547s))
- A **router** reads and **modifies** the L3 header (decrements TTL, fragments, updates the checksum), so it's an **L3 device**.
- A **switch** reads only L2 (MAC) headers, so it's an **L2 device**.
- **Load balancers** are labelled by how deep they can look:
  - **L4 LB**: IP + TCP/UDP headers (ports).
  - **L7 LB**: everything up to the HTTP request (paths, headers, the data itself).

## 4. Takeaways ([46:33](https://www.youtube.com/watch?v=WbVJ19F7VN0&t=2793s))
- Sending one letter adds headers at every layer: TCP 20–60 B, IP 20–60 B, then the L2 frame header. That overhead feeds into **latency and throughput** engineering.
- "I don't believe in magic." Break every buzzword down, so nobody can show off with jargon.

> **Corrections:**
> - The instructor says the **UDP** header is 20 bytes; it's **8 bytes**.
> - **DSCP** = Differentiated Services Code Point; **ECN** = Explicit Congestion Notification.
> - **Fragment Offset** is measured in **8-byte units** from the start of the original data, not 1, 2, 3 sequence numbers.
> - Routers recompute the header checksum at every hop because TTL changes. **IPv6 dropped the header checksum** and in-network fragmentation altogether.

---

## Quick cheat sheet
| Field | Size | Key fact |
|---|---|---|
| Version | 4 b | 4 or 6 |
| IHL | 4 b | ×4 = header bytes (5→20, 15→60) |
| DSCP / ECN | 6 b / 2 b | priority / congestion signal |
| Total length | 16 b | ≤ 65,535 B |
| ID / Flags / Offset | 16 / 3 / 13 b | fragmentation & reassembly |
| TTL | 8 b | −1 per hop; 0 → drop |
| Protocol | 8 b | 6 TCP, 17 UDP, 1 ICMP |
| Src / Dst | 32 b each | IPv4 addresses |

```bash
ping -t 1 8.8.8.8         # (Linux: ping -t sets TTL) watch "Time to live exceeded"
traceroute google.com     # uses increasing TTLs to reveal each hop
sudo tcpdump -v -n ip     # see real IPv4 headers (ttl, id, flags, proto)
```
