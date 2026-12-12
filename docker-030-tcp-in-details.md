# TCP In Details — [Docker] 030

- **Video:** [[Docker] 030 - TCP In Details | English & Bangla](https://www.youtube.com/watch?v=JhuIYWGrKm8)
- **Channel:** Go With Habib · **Length:** 1:47:06 · **Published:** 2025-12-28
- **Playlist position:** #31
- **Next:** [UDP In Details](docker-031-udp-in-details.md)
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Recap: where TCP sits ([0:12](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=12s))

- In practice the **TCP/IP model** is used, but for explaining ideas we use the **OSI layers** (L1–L7).
- When the sender sends "Hello World", each layer wraps the data (encapsulation):

| Layer | What it adds | Unit |
|---|---|---|
| L7 Application | the data itself (e.g. `axios.post(url, data)`) | data |
| L4 Transport | **source port + destination port** (and more, see §4) | **segment** (TCP) / **datagram** (UDP) |
| L3 Network | source IP + destination IP | packet |
| L2 Data Link | source MAC + destination MAC | frame |
| L1 Physical | sends bits through the **NIC** (Network Interface Card) | bits |

- The receiver does the reverse. It removes the MAC, then the IP, then the ports, and hands the data up.
- **Each layer only talks to the layer below it.** The application layer doesn't know the lower layers exist. TCP just says "send this segment" and doesn't care how L3/L2/L1 do it.
- So when we talk about TCP we simply say **"the sender sends a segment to the receiver"**, even though it really goes down through the lower layers.

## 2. What TCP is ([9:05](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=545s))

- **TCP = Transmission Control Protocol.** A protocol is a *set of rules*.
- The OS implements TCP. Your program just says "send this over TCP" and the OS handles the rest. You still need to understand it to understand networking.
- The transport layer (L4) decides **which process** gets the data, and **how to connect, send, and finish**.

## 3. The 3 phases of a TCP connection ([10:09](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=609s))

1. **3-way handshake**: connect
2. **Data transfer**: both sides can send, each send is ACKed
3. **4-step finish**: disconnect

### 3.1 Three-way handshake
```
Client                          Server
  | ---- SYN ------------------> |   "I want to send data"
  | <--- SYN + ACK ------------- |   "Got it (ACK), and I'm starting too (SYN)"
  | ---- ACK ------------------> |   "I acknowledge your SYN"
          connection established
```

### 3.2 Data transfer ([14:01](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=841s))
- Client sends data → server ACKs → client sends more → server ACKs...
- It's **not one-directional**. The server can send data too, and the client ACKs it. Both can send at the same time without clashing.

### 3.3 Four-step finish ([14:50](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=890s))
```
Client                          Server
  | ---- FIN ------------------> |   "I'm done sending"
  | <--- ACK ------------------- |   "OK"
  | <--- FIN ------------------- |   server may still have been sending, so it finishes too
  | ---- ACK ------------------> |   "OK", connection closed
```
- Why 4 steps instead of 3: the server might still be in the middle of sending data when the client's FIN arrives, so it closes its own side separately.

## 4. TCP segment = Header + Data ([17:57](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=1077s))

Every TCP message (SYN, ACK, data, FIN) is a **segment** made of a **header** plus **data**. It's much bigger than just "ports wrapped around the data".

```
 0                   16                  31   (bits)
+-------------------+-------------------+
|   Source Port 16  | Destination Port 16|
+-------------------+-------------------+
|          Sequence Number (32)          |
+---------------------------------------+
|       Acknowledgment Number (32)       |
+------+-----+---------+----------------+
|Offset| Rsv | Flags   |  Window Size 16|
|  4   |  3  |   9     |                |
+------+-----+---------+----------------+
|   Checksum 16     | Urgent Pointer 16 |
+-------------------+-------------------+
|        Options + Padding (0–40 B)     |
+---------------------------------------+
|                 DATA                  |
+---------------------------------------+
```

**Bits and bytes refresher:** 1 bit = 0 or 1, 8 bits = 1 byte. An *n*-bit field can hold 0 to 2ⁿ − 1.

---

## 5. Ports ([28:24](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=1704s))

### Why the maximum port is 65,535
- Source and destination ports are **16 bits** each → 2¹⁶ = 65,536 values → **0 to 65,535**.
- That's why `localhost:3000`, `8080` and so on work, but `70000` or `80000` never will: the number doesn't fit in the TCP header.

### Three types of ports ([31:44](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=1904s))
Assigned by **IANA** (Internet Assigned Numbers Authority) so that services don't clash.

| Type | Range | Examples |
|---|---|---|
| **Well-known** | 0 – 1023 | HTTP **80**, HTTPS **443**, SSH **22**, Telnet **23**, SMTP **25**, DNS **53** (hence AWS "Route 53") |
| **Registered** | 1024 – 49151 | MySQL **3306**, MS SQL **1433**, PostgreSQL **5432** |
| **Dynamic / Private / Ephemeral** | 49152 – 65535 | picked by the OS for clients |

- Browsers leave out the default port: `http://facebook.com` really means `:80`, and `https://` means `:443`. Any other port must be written, e.g. `facebook.com:3000`.

### Ephemeral ports: the important one ([37:27](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=2247s))
- A **client (browser, Messenger app) doesn't run on a port**, but TCP needs a source port so the response can find its way back.
- The **OS picks a free port from the ephemeral range** (e.g. 49200) and records which app it belongs to.
  - Source port = ephemeral port (e.g. 49200)
  - Destination port = server's port (e.g. 3000 or 80)
- When the response arrives, the OS looks up who owns that ephemeral port and hands the data to that app.
- Number of ephemeral ports = 65535 − 49152 + 1 = **16,384**, so one machine can have about **16,384 simultaneous outgoing connections** using this range.

> **Remember:** ephemeral ports, and why the limit is 2¹⁶ − 1 = 65,535 (because the port field is 16 bits).

---

## 6. Sequence & Acknowledgment numbers ([43:52](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=2632s))

- Both are **32 bits** (about 4.29 billion possible values).
- Each side picks a **random Initial Sequence Number (ISN)** at connection start.
- **Sequence number** = "this is the position of the data I'm sending."
- **Acknowledgment number** = "I've received everything up to N−1. **Send me N next.**"
- In the very first SYN, the ack number is all 32 zeros because there's nothing to acknowledge yet.
- All values are stored as binary in the header (e.g. port 50153 → its 16-bit binary form).

### Worked handshake (client ISN = 1000, server ISN = 2000)

| Step | From | Src→Dst port | Flags | Seq | Ack |
|---|---|---|---|---|---|
| 1 | Client | 50153 → 3000 | SYN | 1000 | 0 |
| 2 | Server | 3000 → 50153 | SYN, ACK | 2000 | **1001** ("got 1000, send 1001 next") |
| 3 | Client | 50153 → 3000 | ACK | **1001** | **2001** |

Note that the ports swap depending on who is sending, since **whoever sends is the "source"**.

---

## 7. Data Offset ([58:29](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=3509s))

- **4 bits** → values 0–15. Tells the receiver **how long the header is**, so it knows where the data starts.
- The header length is **Data Offset × 4 bytes**.
- Fixed fields (ports, seq, ack, offset/rsv/flags/window, checksum/urgent) = 4+4+4+4+4 = **20 bytes**, so:
  - **Minimum header = 20 bytes** → offset = **5**
  - **Maximum header = 60 bytes** → offset = **15** (15 × 4)
- The receiver gets one long stream of bits. Without the offset it couldn't tell header from data, because Options make the header length vary.

## 8. Reserved ([1:04:36](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=3876s))
- **3 bits**, always **0**. Kept for future use, so the TCP format never has to change. Changing it would mean updating every OS and network device on the planet.

## 9. Flags ([1:05:34](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=3934s))
- **9 flags, 1 bit each** (1 = on, 0 = off).

| Flag | Meaning | Important? |
|---|---|---|
| **SYN** | start connection / sync sequence numbers | ⭐ |
| **ACK** | the ack number is valid | ⭐ |
| **FIN** | I'm done sending | ⭐ |
| **RST** | reset: forget everything, abort | ✅ |
| PSH | push data to the app immediately | – |
| URG | urgent pointer is valid (obsolete) | – |
| ECE | ECN-Echo (congestion) | – |
| CWR | Congestion Window Reduced | – |
| NS | ECN nonce sum | – |

- SYN segment → SYN bit = 1. SYN+ACK → both bits = 1. Final handshake ACK → SYN = 0, ACK = 1. FIN → FIN bit = 1.

## 10. Window Size ([1:10:26](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=4226s))
- **16 bits** (up to 65,535). The receiver says: **"this is how many bytes I can take before you must wait for my ACK."**
- Why it exists: waiting for an ACK after every segment is very slow, and ACKs can get lost and need re-sending.
- Example: window = 10,000 bytes and segment = 1,000 bytes → the sender sends **10 segments back-to-back** without waiting. As ACKs come in (1 or 3 at a time), it sends that many more.
- It protects the receiver from being **overwhelmed / overflowed** (this is **flow control**).

## 11. Checksum ([1:15:55](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=4555s))
- **16 bits.** Detects bits that got corrupted on the way (routers, switches, Wi-Fi, undersea cables...). "I love you" must not arrive as "I hate you".
- **Sender:**
  1. Set the checksum field to all 0s.
  2. Split the entire segment (header + data) into **16-bit words**.
  3. **Add them all** (binary, one's complement addition).
  4. **Flip all the bits** (one's complement) → put the result in the checksum field.
- **Receiver:**
  1. Split the received segment into 16-bit words, *including* the checksum, and add them.
  2. Result is **all 1s** → data is intact (sum + its complement = all 1s).
  3. Any other result → something flipped. **Discard it and ask for it again.**
- **Retransmission:** if the segment at seq 1006 is corrupted, the receiver keeps ACKing **1006** instead of 1007, so the sender sends 1006 again.
- ➡️ This is the *"Control"* in Transmission **Control** Protocol: transmission happens, but in a controlled, reliable way ([1:43:53](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=6233s)).

## 12. Urgent Pointer ([1:29:11](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=5351s))
- Used in old times along with the URG flag. **Not used today**, because the application layer handles it itself.

## 13. Options & Padding ([1:29:41](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=5381s))
- Optional, which is why the header ranges from 20 to 60 bytes (and why Data Offset is needed).
- Examples: **Timestamp**, **MSS**.
- **MSS = Maximum Segment Size**: the most data one segment may carry.
  - Exchanged during the handshake. E.g. client says 1460 B, server says 1400 B → **the smaller one (1400) is used**.
- A typical segment is about 1400–1500 bytes. "Hello World" (about 70 B total) fits in one segment, while a 1–10 MB file needs hundreds or thousands of segments.

---

## 14. Full walkthrough: sending "Hello World" ([1:32:45](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=5565s))

ASCII: **1 character = 1 byte**, so each byte uses one sequence number. For teaching, the MSS is pretend-tiny so "Hello World" needs 3 data segments.

| # | From | Flags | Seq | Ack | Data / meaning |
|---|---|---|---|---|---|
| 1 | C | SYN | 1000 | 0 | handshake |
| 2 | S | SYN, ACK | 2000 | 1001 | handshake |
| 3 | C | ACK | 1001 | 2001 | handshake done |
| 4 | C | ACK | 1001 | 2001 | `Hello` (bytes 1001–1005) |
| 5 | S | ACK | 2001 | **1006** | "got up to 1005" |
| 6 | C | ACK | 1006 | 2001 | `" "` (byte 1006) |
| 7 | S | ACK | 2001 | **1007** | |
| 8 | C | ACK | 1007 | 2001 | `World` (bytes 1007–1011) |
| 9 | S | ACK | 2001 | **1012** | |
| 10 | C | FIN | 1012 | 2001 | client done |
| 11 | S | ACK | 2001 | 1013 | |
| 12 | S | FIN | 2001 | 1013 | server done |
| 13 | C | ACK | 1013 | 2002 | closed ✅ |

> The instructor's whiteboard numbers drift by one or two near the end (e.g. server FIN shown as 2002, and "enable the SYN flag" when sending FIN). The table above uses the standard TCP rules: **SYN and FIN each use up one sequence number, and data uses one per byte.**

---

## 15. Big picture / what's next ([1:45:19](https://www.youtube.com/watch?v=JhuIYWGrKm8&t=6319s))
- Application protocols (HTTP, HTTPS, SSH, SMTP...) all run on top of **TCP or UDP**. A REST API → HTTP → TCP.
- **Understand TCP and you understand half of data communication. Add UDP and you have the whole picture.**
- Next classes: how HTTP uses TCP, then the **network layer** (L3), where networking really begins.
- Instructor's advice: rewatch over 5–10 days, take notes, and write blogs until it really clicks.

---

## Quick cheat sheet

| Field | Size | One-liner |
|---|---|---|
| Source / Dest port | 16 b each | which process; max 65,535 |
| Sequence no. | 32 b | position of my data (random ISN) |
| Ack no. | 32 b | next byte I expect from you |
| Data offset | 4 b | header length ÷ 4 (5–15 → 20–60 B) |
| Reserved | 3 b | always 0, future use |
| Flags | 9 b | SYN, ACK, FIN, RST, PSH, URG, ECE, CWR, NS |
| Window size | 16 b | bytes you may send before waiting for ACK |
| Checksum | 16 b | one's-complement sum → detect corruption |
| Urgent pointer | 16 b | obsolete |
| Options + padding | 0–40 B | MSS, timestamp, ... |
