# First Computer & First Router (Part 2): Subnets, Masks, CIDR, Broadcast — [Docker] 040

- **Video:** [[Docker] 040 - First Computer & First Router - Part 2](https://www.youtube.com/watch?v=EbXeq8OBNPQ)
- **Channel:** Go With Habib · **Length:** 54:01 · **Playlist position:** #41
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [First Computer & First Router (Part 1)](docker-039-first-computer-first-router.md)

---

## 1. Recap and the open question ([0:05](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=5s))
- PC + NIC → APIPA IP. Router: the LAN interface has a pre-configured IP, the WAN has none, and a DHCP server runs inside. Connect them → **DORA** → the router stores MAC↔IP and the PC adopts the new IP.
- ❓ **How does the PC send Discover if it knows neither the router's IP nor its MAC?** Answering that needs **subnets and subnet masks** ([3:20](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=200s)).

## 2. IPv4 address recap ([4:10](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=250s))
- `192.168.1.10` = four **octets** of 8 bits each = **32 bits = 4 bytes**. Each octet holds 0–255 (`00000000`–`11111111`).

> **Correction:** the instructor says "8 bytes" once. It's **4 bytes** (32 bits), matching the 32-bit address fields in the IP header.

## 3. Network, subnet, internet ([5:50](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=350s))
- **Network**: devices connected through one router (PC, phone, printer, your brother's PC) → `192.168.1.2`, `.3`, `.4`, `.5`...
- **Subnet** = **sub-network**: a big network cut into smaller ones, like Bangladesh → divisions → districts → sub-districts ([8:25](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=505s)). People say "go viral on the *net*", not "network", and likewise **subnet**.
- **Internet** = **inter-network**: many networks all interconnected, like an *inter-university* cricket tournament where everyone plays everyone ([12:34](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=754s)).
- (Side rant: Bangladesh's software industry stays small because few engineers go deep. If many people learn the core, the country could build its own AWS, Kubernetes or Docker and sell it.)

## 4. Subnet mask: how many devices fit? ([7:33](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=453s))
- Mask `255.255.255.0` = `11111111.11111111.11111111.00000000`.
  - **1-bits = fixed** (the network part). **0-bits = free** (the host part).
- With IP `192.168.1.10` and mask `/24`:
  - Fixed: `192.168.1` · Free: last octet `0–255` → **256 addresses**.
  - **Two reserved** ([18:29](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=1109s)):
    - **Network address** = all host bits 0 → `192.168.1.0`
    - **Broadcast address** = all host bits 1 → `192.168.1.255`
  - **Usable = 254 devices** (`.1`–`.254`).

> The instructor first says "gateway" for the reserved addresses and then corrects himself to **network + broadcast**. (The gateway, i.e. the router's own IP such as `.1`, is a normal usable address that the router occupies.)

### Formula
**Usable hosts = 2^(host bits) − 2**

### Worked examples (corrected)
| CIDR | Mask | Block size | Example network | Broadcast | Usable hosts |
|---|---|---|---|---|---|
| /16 | 255.255.0.0 | 65,536 | 192.168.0.0 | 192.168.255.255 | **65,534** |
| /24 | 255.255.255.0 | 256 | 192.168.1.0 | 192.168.1.255 | **254** |
| /26 | 255.255.255.192 | 64 | 192.168.1.0 | 192.168.1.63 | **62** |
| /28 | 255.255.255.240 | 16 | 192.168.1.240 | 192.168.1.255 | **14** (.241–.254) |
| /30 | 255.255.255.252 | 4 | 192.168.1.252 | 192.168.1.255 | **2** (.253, .254) |

> **Corrections to on-screen arithmetic** ([22:49](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=1369s)–[36:29](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=2189s)):
> - For `/28` the network address is **`.240`**, not `.241`, so there are **14** usable hosts (`.241`–`.254`), not 13.
> - For `/16`: 2¹⁶ = 65,536 addresses → **65,534** usable.
> - `/24` leaves 8 free bits → 2⁸ = **256** addresses (not "2⁸ − 1 = 15").
> - `255.255.255.252` (`/30`) → network `.252`, hosts **`.253`, `.254`**, broadcast `.255`. That's exactly two devices, which is the instructor's final (correct) answer after some fumbling.

## 5. CIDR notation ([28:42](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=1722s))
- In real life we write **`192.168.10.0/24`**: "the first 24 bits are fixed". That's the same as mask `255.255.255.0`.
- **CIDR** = Classless Inter-Domain Routing.
- `/26` → `11111111.11111111.11111111.11000000` → **255.255.255.192** ([32:12](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=1932s)).

> **Terminology:** the instructor calls `/26` the "subnet mask" and `255.255.255.192` the "subnet". Standard usage: **`255.255.255.192` is the subnet mask**, **`/26` is the prefix length (CIDR notation)**, and the **subnet** is the address block itself (e.g. `192.168.1.0/26`).

## 6. Why learn this? ([33:52](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=2032s))
- **Limit devices**: only a PC and a phone at home? A `/30` lets the router hand out just 2 IPs, so even someone who knows the Wi-Fi password gets no IP.
- **Network design**: a university with 5 floors × 100 PCs → one router and subnet per floor (sized for about 100 hosts), plus an upstream router connecting the 5 floor routers ([37:18](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=2238s)).

> **Note:** an ISP technician may configure your router, but the LAN subnet is your router's setting (home routers default to `/24`). Shrinking the subnet isn't real security; use WPA2/WPA3 and MAC filtering for that.

## 7. Answer: DHCP Discover is a broadcast ([38:58](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=2338s))
- The PC doesn't know the router, so it shouts to everyone:
  - **L3 destination IP = `255.255.255.255`** (all 1s = broadcast)
  - **L2 destination MAC = `ff:ff:ff:ff:ff:ff`**
- Every device on the wire receives it. Only the DHCP server (the router) reacts ([44:42](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=2682s)).
- The **Offer** comes back addressed to the PC's **MAC**. The PC reads the **source IP** and **source MAC** from it, and now **knows the router's IP (`192.168.1.1`) and MAC** ([48:00](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=2880s)).
- **Request** and **Ack** can then go directly. The router records the PC's MAC ↔ IP.

```
PC (no IP yet)                         Router 192.168.1.1 (DHCP server)
  │ Discover  src 0.0.0.0 → dst 255.255.255.255 / MAC ff:ff:ff:ff:ff:ff (broadcast)
  │────────────────────────────────────────────▶ (everyone on LAN hears it)
  │ Offer     src 192.168.1.1 → PC's MAC, "take 192.168.1.2"
  │◀────────────────────────────────────────────
  │ Request   "I'll take 192.168.1.2"
  │ Ack       "it's yours (lease 24h)"
```

> **Precision:** a DHCP Discover is sent from source IP **`0.0.0.0`**, not from the APIPA address. The protocol runs over **UDP 67 (server) / 68 (client)**. The details come in videos 042–044.

## 8. Summary of the 5 new concepts ([50:30](https://www.youtube.com/watch?v=EbXeq8OBNPQ&t=3030s))
1. **Subnet**: a small piece of a bigger network.
2. **Subnet mask**: which bits are fixed (network) and which are free (host).
3. **CIDR notation**: `IP/prefix`, e.g. `192.168.0.0/16` ≡ mask `255.255.0.0`.
4. **Network address**: the first address of the block.
5. **Broadcast address**: the last address of the block; sending there reaches everyone.

Next: connect the router to the **internet** (the WAN side).

---

## Quick cheat sheet
```
hosts = 2^(32 - prefix) - 2
/24 → 254   /25 → 126   /26 → 62   /27 → 30   /28 → 14   /29 → 6   /30 → 2
network = IP AND mask        broadcast = network OR (NOT mask)
```
```bash
ipcalc 192.168.1.241/28      # shows network, broadcast, host range
ip -4 addr show              # your IP with its /prefix
```
