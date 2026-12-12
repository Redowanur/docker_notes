# How the OS Chooses a NIC (Longest Prefix Match) — [Docker] 050

- **Video:** [[Docker] 050 - How OS choose NIC](https://www.youtube.com/watch?v=OXK5s_h7SiQ)
- **Channel:** Go With Habib · **Length:** 20:19 · **Playlist position:** #51
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [Routing Table](docker-049-routing-table.md)

---

The instructor felt the last class explained NIC selection badly, so this class **redoes it properly** ([0:05](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=5s)).

## 1. Setup ([0:55](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=55s))
```
            ┌─ enp1s0 ── Router 1 (192.168.1.1) ── hosts .1.2, .1.3   → my IP 192.168.1.4
 [ My PC ]──┼─ wlp2s0 ── Router 2 (10.10.1.1)   ── hosts 10.10.1.2/.3 → my IP 10.10.1.4
            └─ en0    ── Router 3 (192.168.2.1) ── hosts .2.2, .2.3   → my IP 192.168.2.4   (primary, built-in)
```
Routing table, built from the DHCP-assigned IP + mask of each NIC ([4:22](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=262s)):

| Destination | Via | Device |
|---|---|---|
| `192.168.1.0/24` | — | `enp1s0` |
| `10.10.1.0/24` | — | `wlp2s0` |
| `192.168.2.0/24` | — | `en0` |
| `0.0.0.0/0` (default) | `192.168.2.1` | `en0` |

> The video writes the default's gateway as "192.168.2.0". The gateway is the router's address, **192.168.2.1**.

- **Subnet mask = netmask.** They're the same thing, and `ifconfig` shows it as `netmask` ([8:56](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=536s)).

## 2. Sending to `192.168.2.2:3000/hello` ([7:11](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=431s))
- L7 `GET /hello` → L4 ephemeral port (e.g. 50154) → 3000 → L3: **which source IP / which NIC?**
- The OS applies **each route's mask** to the destination and compares the result with that route's network ([10:33](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=633s)):

| Route | `192.168.2.2 AND mask` | equals the route's network? | prefix length |
|---|---|---|---|
| `192.168.1.0/24` | `192.168.2.0` | ✗ | — |
| `10.10.1.0/24` | `192.168.2.0` | ✗ | — |
| `192.168.2.0/24` | `192.168.2.0` | ✔ | **24** |
| `0.0.0.0/0` | `0.0.0.0` | ✔ (always) | 0 |

- Two routes match: `192.168.2.0/24` and the default. **The longest prefix wins**: `/24` beats `/0` ([17:12](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=1032s)).
- So: **out of `en0`**, **source IP = `192.168.2.4`**, dst `192.168.2.2`. Then the ARP table, or an ARP request, gives the destination MAC ([18:03](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=1083s)).

> **Correction: how the instructor counts "matching bits".** In the video he lines up each AND result with the destination and counts equal bits ("16 bits", "32 bits", even "32 bits" for the default). That isn't how longest-prefix match works. The real rule:
> 1. A route **matches** if `dst AND route_mask == route_network`. It's yes or no.
> 2. Among the matching routes, pick the one with the **largest prefix length** (`/32` > `/24` > `/16` > `/0`).
> 3. On a tie in prefix length, the lower **metric** wins.
>
> The default `0.0.0.0/0` always matches but has the shortest possible prefix, so it's used **only when nothing more specific matches**. That's the instructor's conclusion too ("non-default gets priority"), but the reason is prefix length, not a tie-break rule for defaults.

## 3. Summary ([18:54](https://www.youtube.com/watch?v=OXK5s_h7SiQ&t=1134s))
**How the OS decides the NIC:**
1. Look up the destination IP in the **routing table**.
2. Keep the routes whose network matches `dst AND mask`.
3. Choose the **longest prefix**. If the only match is the default, send via the default gateway.
4. The chosen route's **interface** is the outgoing NIC. Its **IP** becomes the source IP.
5. Resolve the next hop's MAC via **ARP**, build the frame and send it.

---

## Quick cheat sheet
```
dst = 192.168.2.2
192.168.1.0/24 ✗   10.10.1.0/24 ✗   192.168.2.0/24 ✔(24)   0.0.0.0/0 ✔(0)
→ winner /24 → dev en0, src 192.168.2.4
dst = 8.8.8.8 → only 0.0.0.0/0 matches → via 192.168.2.1 dev en0
```
```bash
ip route get 192.168.2.2      # → dev en0 src 192.168.2.4
ip route get 8.8.8.8          # → via 192.168.2.1 dev en0
# Try adding a more specific route and see it win:
sudo ip route add 8.8.8.0/24 via 192.168.1.1 dev enp1s0
ip route get 8.8.8.8          # now /24 beats /0
sudo ip route del 8.8.8.0/24
```
