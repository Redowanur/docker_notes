# Routing Table — [Docker] 049

- **Video:** [[Docker] 049 - Routing Table](https://www.youtube.com/watch?v=zP_v0ZESoLo)
- **Channel:** Go With Habib · **Length:** 38:16 · **Playlist position:** #50
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [Visualize NICs in a Single Computer](docker-048-visualize-nics-in-a-single-computer.md)

---

## 1. Setup: one computer, three NICs, three networks ([0:00](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=0s))
```
            ┌─ en0     (built-in) ── Router R1  gw 192.168.3.1  → my IP 192.168.3.13 ── hosts .3.10, .3.12
 [ My PC ]──┼─ enp1s0  (Ethernet) ── Router R0  gw 192.168.1.1  → my IP 192.168.1.10 ── hosts .1.11, .1.12
            └─ wlp2s0  (USB Wi-Fi)── Router R2  gw 192.168.2.1  → my IP 192.168.2.12 ── hosts .2.10, .2.11
                           all masks 255.255.255.0 (/24)
```
- Each router's **LAN IP = the default gateway**, usually the first usable address (`.1`) ([3:18](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=198s)).
- `gateway AND mask` gives the **network address**: `192.168.1.0`, `192.168.2.0`, `192.168.3.0`. They're all different networks.
- With `/24`: 256 addresses − 2 reserved (network and broadcast) = 254, minus the router = **253 hosts** ([4:58](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=298s)).
- **Quiz from the video:** can you give a host `192.168.2.10` on R0's `192.168.1.0/24` network? **No.** It's outside that subnet. If this confuses you, rewatch the subnet classes.

## 2. The problem: which source IP, which NIC? ([9:07](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=547s))
- The app requests `http://192.168.3.10:3000/hello`. At L4 the OS picks an ephemeral source port, with destination port 3000.
- At **L3 the OS needs a source IP, and the PC has three.** Which one? Which NIC should the frame go out of ([10:48](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=648s))?
- That's what the **routing table** is for. **Every L3 device has one**: PCs, phones, routers. Hubs and switches don't ([11:45](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=705s)).

## 3. How entries get there ([12:34](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=754s))
The DHCP Offer gives each NIC an **IP + subnet mask + default gateway**. Then `IP AND mask` = the network address, which goes into the table as a **destination**, mapped to that **interface**:

| Destination | Gateway | Interface |
|---|---|---|
| `192.168.3.0/24` | (directly connected) | `dev en0` |
| `192.168.1.0/24` | (directly connected) | `dev enp1s0` |
| `192.168.2.0/24` | (directly connected) | `dev wlp2s0` |
| **`default`** = `0.0.0.0/0` | **via `192.168.3.1`** | `dev en0` (the primary NIC) |

- `/24` is **CIDR notation**: the first 24 bits are the network ([14:17](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=857s)).
- The **default route** points at the **primary** interface's gateway: built-in first; on a desktop, the first Ethernet/Wi-Fi connected ([16:47](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1007s)).
- Some systems print `default`, others `0.0.0.0` ([18:22](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1102s)). On the instructor's Mac, `netstat -rn` shows `default → 192.168.0.1 → en0`, matching the router in Wi-Fi settings ([19:12](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1152s)).
- Real tables have more columns (flags, expire, metric), but **destination → interface (+ gateway)** is the essence.

> **Correction:** the instructor writes the default as `0.0.0.0/24`. It's **`0.0.0.0/0`**: zero network bits, so it matches *every* address.

## 4. Lookup, case 1: a destination on a connected network ([20:02](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1202s))
Target `192.168.3.10`:
1. `192.168.3.10 AND 255.255.255.0 = 192.168.3.0`. In the table that maps to **`en0`** ([22:34](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1354s)).
2. **Source IP = en0's IP** `192.168.3.13`. Check: `.3.13 AND mask = 192.168.3.0` ✔, the same network.
3. L3: `192.168.3.13 → 192.168.3.10`.
4. L2: src = **en0's MAC**. Dst MAC from the **ARP table**; if it's missing, send an **ARP request**, then cache the answer ([29:59](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1799s)).
5. Bits → **en0** → R1's switch. The dst MAC isn't the router's, so the switch delivers it straight to `.3.10` ([30:48](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1848s)).

If the networks had **different masks**, the OS would try each NIC's mask in turn: AND the destination with it and look for a matching network ([23:24](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1404s)).

## 5. Lookup, case 2: an outside destination ([31:37](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1897s))
Target `8.8.8.8:3000`:
1. `8.8.8.8 AND 255.255.255.0 = 8.8.8.0`. It matches none of the three networks.
2. Use the **default** route: **via `192.168.3.1` dev en0** ([33:13](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=1993s)).
3. L3: src = en0's IP `192.168.3.13` → dst **`8.8.8.8`** (unchanged).
4. L2: dst MAC = **the gateway's MAC** (R3), from the ARP table or via ARP for `192.168.3.1`.
5. en0 → R1's switch sees the dst MAC = the router → hands it to the **real router** ([34:49](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=2089s)). What the router does next = **external networking**, in a future class.

> **How real OSes do it (precision):** the kernel doesn't loop "NIC by NIC". Each route entry carries its own prefix length. The kernel picks the **longest-prefix match** among all entries (a /24 beats a /16 beats /0), with ties broken by **metric**. The source IP is the `src` hint on the chosen route, normally the outgoing interface's address. Also, `8.8.8.8 AND 255.255.255.0` is `8.8.8.0`; in the video it's said as "8.8.0".

## 6. Course map ([35:37](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=2137s))
- Done:
  - the OSI layers
  - HTTP, HTTPS/TLS, TCP/UDP, IP, Ethernet
  - DHCP, subnetting, ARP and switching
  - routing tables
- Next:
  - **loopback** (`lo`, `localhost`, `127.0.0.1`): why `localhost:3000` works
  - a wrap-up
  - external networking
  - **Docker bridge networking**
  - volumes
  - roughly 10–12 classes left ([37:13](https://www.youtube.com/watch?v=zP_v0ZESoLo&t=2233s))

---

## Quick cheat sheet
```
send(dst):
  route = longest_prefix_match(routing_table, dst)   # falls back to default 0.0.0.0/0
  out_if, src_ip = route.dev, route.src or out_if.ip
  next_hop = route.gateway or dst                    # on-link → dst itself, else gateway
  dst_mac  = arp_cache[next_hop] or ARP(next_hop)
  frame(src=out_if.mac, dst=dst_mac) / IP(src_ip → dst) → out_if
```
```bash
ip route                         # Linux routing table
ip route get 8.8.8.8             # which route, interface and src IP the kernel would use
ip route get 192.168.3.10
netstat -rn                      # macOS (Linux: route -n)
route print                      # Windows
```
