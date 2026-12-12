# Hub, Switch, Router — [Docker] 045

- **Video:** [[Docker] 045 - Hub, Switch, Router](https://www.youtube.com/watch?v=O9MmB4dY2LI)
- **Channel:** Go With Habib · **Length:** 55:58 · **Playlist position:** #46
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [DHCP Request & Acknowledge](docker-044-dhcp-request-acknowledge.md)

---

DHCP is done. To understand **how data moves inside a LAN**, you first need to know the devices ([0:05](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=5s)).

## 1. Hub: the blind repeater (L1) ([0:55](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=55s))
- A box with a few Ethernet ports (usually 4–8).
- It reads **only bits (L1)**. It can't decode frames, so it can't see MACs, IPs or ports.
- Whatever arrives on one port is **forwarded out of every other port** (all except the incoming one) ([2:32](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=152s)).
- Each receiving PC decides for itself whether to keep the frame. "Not intelligent, not smart." Hubs are obsolete now.

## 2. Switch: learns where MACs live (L2) ([4:58](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=298s))
- It looks similar but has 1–2 dozen ports, and it's **"a little smart"**: it decodes bits into **frames** and reads the **MAC header**.
- It keeps a **MAC ↔ port table** ([12:28](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=748s)).

### Walk-through: A (port 1) sends "I love you" to D (port 4) ([6:41](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=401s))
```
A builds:  L4 src 51561 → dst 3000 | L3 192.168.1.10 → 192.168.1.13 | L2 src A → dst D
```
1. The frame arrives on **port 1**. The switch **learns `A → port 1`** ([13:17](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=797s)).
2. Lookup **D**: not in the table yet → **flood** to every port except 1 ("it's not a mind-reader").
3. B, C and E decode the frame at L2, see dst MAC ≠ theirs, and **drop it right there**. It never reaches L3 ([14:54](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=894s)).
4. D: dst MAC = mine → L3: dst IP = mine → L4: port 3000 → hand to the server on :3000 → "I love you" ✔.
5. D replies (TCP SYN+ACK, "I love you too") with ports, IPs and MACs reversed. It arrives on port 4, so the switch **learns `D → port 4`**. Lookup A → **port 1** → forward **only to port 1** ([19:52](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=1192s)).
- After a few frames the switch knows every device and stops flooding.
- A switch **can't read IP headers**; it only sees the L2 header. Hence: **hub = L1 device, switch = L2 device, router = L3 device** ([21:27](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=1287s)).

### The table's many names ([50:13](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=3013s))
| Name | Who uses it |
|---|---|
| **CAM table** (Content Addressable Memory) | the hardware it lives in |
| **MAC address table** | CCNA and textbooks |
| **Forwarding Database (FDB)** | IEEE / Linux |
| **Bridge table** | historical: switches evolved from bridges |

## 3. What's inside a home "router" ([24:42](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=1482s))
```
┌──────────── home "router" box ─────────────┐
│  [switch]─────────[real router]─── WAN     │
│  p1  p2  p3          LAN IP 192.168.1.1    │
│  (+ Wi-Fi = logical ports)                 │
└────────────────────────────────────────────┘
```
- A home router = **a switch + a router** in one box. The LAN ports you plug into are **switch ports**. Wi-Fi clients get logical ports ([27:31](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=1651s)).
- **This applies only to home routers.** In AWS or enterprise networks, routers and switches are separate devices.
- The router has two IPs: the **LAN IP** (`192.168.1.1`, the default gateway, private) and the **WAN IP** (public, assigned once it's connected to the ISP) ([30:08](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=1808s)). It has its own MAC too (say **D**).

## 4. The sender decides: same network or not? ([36:06](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=2166s))
When building the L2 header, the sender's **OS** uses what DHCP gave it (IP, mask, gateway):

```
my_net  = my_IP   AND mask     # 192.168.1.10 AND 255.255.255.0 = 192.168.1.0
dst_net = dst_IP  AND mask     # 192.168.1.11 AND 255.255.255.0 = 192.168.1.0
if my_net == dst_net:  dst MAC = destination's own MAC   (deliver via the switch)
else:                  dst MAC = ROUTER's MAC (gateway)  (e.g. 8.8.8.8 → 8.8.8.0 ≠ 192.168.1.0)
```
- The **destination IP stays the real target** (e.g. `8.8.8.8`); only the **MAC** changes to the gateway's ([42:46](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=2566s)).
- In the A→C example (same LAN), the switch floods at first (C is unknown). The router's internal port gets a copy too, since to the switch the router is just another device. The router sees the MAC isn't its own and drops it. C accepts. The reply teaches the switch where C is ([44:22](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=2662s)).
- **The actual router took no part in this internal LAN conversation.** The switch handled it ([49:23](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=2963s)).
- **Who decides whether data stays inside or leaves the network? The sender**, by choosing which MAC to put in the frame ([55:13](https://www.youtube.com/watch?v=O9MmB4dY2LI&t=3313s)).

> **Corrections / gaps:**
> - The instructor says a `/24` allows "512" computers. It's **2⁸ − 2 = 254**.
> - Missing piece: **how does A learn C's MAC (or the router's MAC)?** Through **ARP** (Address Resolution Protocol). A broadcasts "who has 192.168.1.11? tell 192.168.1.10" and C replies with its MAC, which A caches in its ARP table (`ip neigh`).
> - A hub isn't strictly "reading" bits. It's an electrical repeater, and all ports share one collision domain. Switches give each port its own collision domain.

---

## Quick cheat sheet
| Device | Layer | Reads | Forwarding |
|---|---|---|---|
| Hub | L1 | bits only | everything out of every other port |
| Switch | L2 | MAC header | learn src MAC→port; known dst → one port; unknown/broadcast → flood |
| Router | L3 | IP header | between networks, via the routing table |
| Home router | L2+L3 (+DHCP, NAT, Wi-Fi) | — | switch for the LAN, router for the WAN |

```bash
ip neigh                    # your ARP table (IP → MAC)
bridge fdb show             # a Linux bridge's forwarding database (= the switch's CAM table)
docker network inspect bridge   # docker0 is a Linux *bridge*, i.e. a virtual switch
```
