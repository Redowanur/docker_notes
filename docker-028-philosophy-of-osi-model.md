# Philosophy of the OSI Model — [Docker] 028

- **Video:** [[Docker] 028 - Philosophy of OSI Model](https://www.youtube.com/watch?v=-EXt03pP_FU)
- **Channel:** Go With Habib · **Length:** 57:15 · **Playlist position:** #28
- **Language:** Bangla (with English terms). These notes are in English.
- The start of the **networking** section. The plan is to learn enough networking to understand Docker and Kubernetes and to keep growing as a software engineer.

---

## 1. Why the OSI model exists ([2:30](https://www.youtube.com/watch?v=-EXt03pP_FU&t=150s))
- **OSI = Open Systems Interconnection.** It was published around **1984** by the **ISO** (International Organization for Standardization).
- **The problem before it:** IBM and other companies each had their own **secret, proprietary rules** for sending data between computers. Computers from different companies couldn't talk to each other ([5:02](https://www.youtube.com/watch?v=-EXt03pP_FU&t=302s)).
- ISO said: stop fighting, here is **one standard** everyone can follow.

### What the name means ([6:44](https://www.youtube.com/watch?v=-EXt03pP_FU&t=404s))
| Word | Meaning | Example |
|---|---|---|
| **System** | components that share resources | a school (students, teachers → education); a society |
| **Open** system | takes input from and gives output to the outside environment | students come to school from home; food comes into Dhaka from villages |
| **Inter**connection | systems talk to **other** systems, not just among themselves (that would be *intra*) | inter-university vs intra-university sports |
| **Model** | a **conceptual framework** or philosophy, not a real thing you can touch | every company implements it in its own way |

> 💡 **Theory matters.** Some people have done 10 years of projects and are still mediocre engineers. Depth comes from theory ([10:53](https://www.youtube.com/watch?v=-EXt03pP_FU&t=653s)).

## 2. The 7 layers ([13:22](https://www.youtube.com/watch?v=-EXt03pP_FU&t=802s))
Mnemonic, from L1 up: **P**lease **D**o **N**ot **T**ell **S**ecret **P**assword **A**nyone.

| # | Layer | Data unit | Adds / handles | Protocol examples |
|---|---|---|---|---|
| **L7** | **Application** | data | what the user interacts with (Facebook, WhatsApp...) | HTTP, HTTPS, SMTP, FTP, SFTP, SSH, DNS |
| L6 | Presentation | data | **format**: JSON, XML, HTML, PNG, JPEG, MP4, MKV; **encryption**, **compression**, UTF-8 | SSL/TLS* |
| L5 | Session | data | **keeps the connection** between sender and receiver: keep-alive, reconnect, close | — |
| **L4** | **Transport** | **segment** | splits data into segments; adds **source and destination ports** | **TCP, UDP** |
| L3 | Network | **packet** | adds **source and destination IP** | **IP** |
| **L2** | **Data link** | **frame** | adds **source and destination MAC** | Ethernet, ARP, Wi-Fi |
| L1 | Physical | **bits** | 0/1 as electrical, optical or radio signals over the medium | cable, fiber, radio |

- **Memorize L2 = data link, L4 = transport, L7 = application.** System design talks about "L4 load balancers" and "L7 proxies" ([16:41](https://www.youtube.com/watch?v=-EXt03pP_FU&t=1001s)).
- **Segment → L4 · Packet → L3 · Frame → L2 · Bits → L1.** Never forget this ([34:14](https://www.youtube.com/watch?v=-EXt03pP_FU&t=2054s)).
- In practice, L7, L6 and L5 are handled together as "the application" (see TCP/IP, class 029). In 1984, operating systems couldn't take on these duties, so the model split them. Today the **kernel** does the transport and network work for you ([20:45](https://www.youtube.com/watch?v=-EXt03pP_FU&t=1245s)).

> *Mapping TLS onto one OSI layer is debated. It's often placed at L6, or "between L4 and L7".

## 3. Sending "hello" on Messenger: encapsulation ([18:17](https://www.youtube.com/watch?v=-EXt03pP_FU&t=1097s))
```
L7  "hello"                       ← you type it and click Send
L6  {"msg":"hello"}               ← formatted (JSON), maybe compressed or encrypted
L5  (session kept alive)
L4  [srcPort 3000 | data | dstPort 5000]                          = SEGMENT
L3  [srcIP | srcPort | data | dstPort | dstIP]                    = PACKET
L2  [srcMAC | srcIP | … | dstIP | dstMAC]                         = FRAME
L1  0101101001…                                                   = BITS on the wire
```
- The transport layer splits large data, like a 100 GB movie, into many small segments ([30:00](https://www.youtube.com/watch?v=-EXt03pP_FU&t=1800s)).
- The instructor draws headers on both sides ("before and after") to keep it simple. Real headers sit in **front** (Ethernet also adds a trailer, the FCS).

### Port vs IP vs MAC: the building analogy ([37:31](https://www.youtube.com/watch?v=-EXt03pP_FU&t=2251s))
| Concept | Analogy | Notes |
|---|---|---|
| **IP address** | the building's street address | a **logical** address. It can change |
| **Port** | the flat number (4-A) | one computer (IP) runs many apps (ports) |
| **MAC address** | — | a **physical** address burned in by the manufacturer. Unique per device |

> **Note:** MAC addresses *can* be changed or spoofed in software, and phones randomize them for privacy. The "burned-in" address is fixed at the factory, though.

## 4. Receiving: decapsulation ([47:34](https://www.youtube.com/watch?v=-EXt03pP_FU&t=2854s))
1. **L1** receives the bits from the cable.
2. **L2** rebuilds the frame and checks: *is the destination MAC mine?* If yes, it strips the MACs and passes the packet up.
3. **L3** checks: *is the destination IP mine?* If yes, it strips the IPs and passes the segment up.
4. **L4** looks at the **destination port** to find the right app (WhatsApp vs Facebook vs LinkedIn), then strips the ports.
5. **L6** decodes the bytes back to JSON.
6. **L7**: "hello" appears on the receiver's screen.

---

## Quick cheat sheet
- **OSI** = ISO's 1984 conceptual model, made so different vendors' systems could talk to each other.
- Layers (L7→L1): **Application · Presentation · Session · Transport · Network · Data link · Physical**.
- Units: **segment (L4) · packet (L3) · frame (L2) · bits (L1)**.
- Addresses: **port (L4) · IP (L3) · MAC (L2)**.
- Next class: the **TCP/IP model** (what's actually used).
