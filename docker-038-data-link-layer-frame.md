# Data Link Layer Frame — [Docker] 038

- **Video:** [[Docker] 038 - Data Link Layer Frame](https://www.youtube.com/watch?v=M8wgeTLmMYI)
- **Channel:** Go With Habib · **Length:** 27:27 · **Playlist position:** #39
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [Internet Protocol (IP)](docker-037-internet-protocol-ip.md)

---

## 0. An "abstract" wrap-up ([0:05](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=5s))
- L2 is complicated, and frame formats differ per protocol (Ethernet, Wi-Fi...). The instructor keeps this class high-level.

## 1. Encapsulation, top to bottom ([0:57](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=57s))
```
L7  "I love you"
L6  → JSON → binary  (say 10 MB)
L5  (session, skipped)
L4  split into TCP segments (say 10 × 1 MB): [TCP hdr | data]
L3  each segment → IP packet:                [IP hdr | TCP hdr | data]
L2  each packet  → frame:            [L2 hdr | IP hdr | TCP hdr | data | L2 trailer]
L1  bits on the wire (Ethernet cable) or radio waves (Wi-Fi)
```
- A **frame** = **header + packet + trailer**.
- How the 0s and 1s become voltages or radio waves is the subject of **Data Communication**, a separate course ([6:55](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=415s)).

## 2. Frame formats depend on the protocol ([8:37](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=517s))
Ethernet II frame:
```
| Preamble 7B | SFD 1B | Dest MAC 6B | Src MAC 6B | EtherType/Length 2B | Payload 46–1500B | FCS (CRC-32) 4B | (inter-packet gap)
```
- Wi-Fi (802.11) frames have a different, more complex layout.
- There are thousands of protocols, and nobody knows them all. "Even I don't fully know this one" ([9:30](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=570s)).
- **What's common** to all of them: **source MAC, destination MAC, data (the packet), and an error check (FCS)**.

## 3. MAC addresses ([11:07](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=667s))
- **6 bytes = 48 bits**, burned in by the manufacturer. A **physical address**: every NIC (phone, PC, router) has one.
- When your PC joins a router, it learns the router's MAC. To send something, it frames it to the router's MAC. The router knows the MACs of its directly connected devices and delivers it ([12:55](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=775s)).

> **Note:** MACs are written in **hex**, separated by colons, e.g. `3c:22:fb:1a:0e:6d`, not as decimal dots like `10.20.30.1.15.6`. The first 3 bytes are the vendor's **OUI**.

## 4. Type/Length and payload size ([13:43](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=823s))
- **EtherType** says what the payload is: IPv4 (`0x0800`), IPv6 (`0x86DD`), ARP (`0x0806`)... ARP comes later.
- **Ethernet payload ≤ 1500 bytes** (the **MTU**). An IP packet can be up to 65,535 bytes, so large packets get **fragmented** into many frames, using the IP ID and fragment offset from the previous class ([14:33](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=873s)).
- Why so small? **Hardware limits**, and when a frame is corrupted, resending a small one is cheap ([15:27](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=927s)). Wi-Fi allows about 2304–2312 bytes. Each protocol picks its own limit.

> **Corrections:**
> - The Ethernet payload minimum is **46 bytes** (42 with a VLAN tag), maximum **1500**. "Jumbo frames" (~9000) exist on some networks.
> - Fragmentation is done by **IP (L3)**, by the sender or a router when a packet exceeds the next link's MTU. In practice TCP avoids it by sizing segments to the MSS, and IPv6 routers never fragment.

## 5. FCS / CRC: error detection ([17:05](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=1025s))
- The sender runs the header + data through the **CRC** algorithm, which produces a **32-bit** value that goes in the **FCS** (Frame Check Sequence) trailer.
- The receiver recomputes the CRC. **Match** → pass the packet up to L3. **Mismatch** → **drop it silently**.
- L2 (and IP) **don't ask for retransmission. That's TCP's job.** The receiver's TCP notices segment 2 is missing (while 3 has arrived) and asks for it again ([18:51](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=1131s)).

## 6. De-encapsulation, bottom to top ([23:51](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=1431s))
Frame → (strip L2 header/trailer) packet → (strip IP header) segment → (strip TCP header) data → session → presentation (JSON/XML/PNG...) → the application shows "I love you".

## 7. Why so many versions are skipped ([21:20](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=1280s))
- Wi-Fi alone has **802.11a/b/g/n/ac/ax**..., and Ethernet has 10M/100M/1G/10G variants, each with differences. You learn the specific one when you need it.

## 8. What's next ([25:33](https://www.youtube.com/watch?v=M8wgeTLmMYI&t=1533s))
- The basics are done. Next: **gateway, subnet mask, CIDR notation, how IP addresses work, routing tables, ARP, LAN/WAN**, and later Docker's **bridge / host / overlay** networks.
- Why networking in a Docker course? **You can't understand Docker networking without networking**, just as Go needed OS concepts.

---

## Quick cheat sheet
| Item | Ethernet II |
|---|---|
| Dest / Src MAC | 6 B each (48-bit, hex) |
| EtherType | 0x0800 IPv4 · 0x86DD IPv6 · 0x0806 ARP |
| Payload | 46–1500 B (MTU 1500) |
| FCS | 4 B CRC-32; mismatch → drop |
| Retransmit? | no (TCP's job) |

```bash
ip link show            # see your NICs and their MAC addresses ("link/ether")
ip link show eth0 | grep mtu
sudo tcpdump -e -n -c 5 # -e prints the L2 (MAC) header of each frame
```
