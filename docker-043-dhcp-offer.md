# DHCP Offer (Layer by Layer) — [Docker] 043

- **Video:** [[Docker] 043 - DHCP Offer](https://www.youtube.com/watch?v=aPzaFVYcSpc)
- **Channel:** Go With Habib · **Length:** 14:22 · **Playlist position:** #44
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [DHCP Discover](docker-042-dhcp-discover.md)

---

The router got the Discover. Now **the router initiates** the reply, so everything starts at the **router's** application layer ([0:05](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=5s)).

## 1. Router builds the Offer

### L7 Application: the DHCP server ([0:59](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=59s))
| Field | Example | Meaning |
|---|---|---|
| **chaddr** (Client Hardware Address) | `aa:bb:cc:dd:ee:ff` | the MAC of the client that sent the Discover |
| **Offered IP** (`yiaddr`) | `192.168.1.2` | "I'm offering you this IP" |
| **Subnet mask** | `255.255.255.0` | the default unless you configure another one (e.g. to cap the number of devices) |
| **Default gateway** | `192.168.1.1` | the **router's own LAN-interface IP** ([3:31](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=211s)) |

### L4 Transport: UDP ([5:09](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=309s))
- Source port **67** (the DHCP server) → destination port **68** (the client sent from 68, so the reply goes back to 68).

### L3 Network: IP ([5:58](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=358s))
- Source IP **`192.168.1.1`** (the router knows its own IP).
- Destination IP **`255.255.255.255`**: the client **has no IP yet**, so it can't be addressed directly. Send to everyone (the limited broadcast).

### L2 Data link ([7:35](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=455s))
- Source MAC = the router's MAC (e.g. `a1:b1:c1:d1:e1:f1`).
- Destination MAC = **`ff:ff:ff:ff:ff:ff`**. The router *does* know the client's MAC (it's even in `chaddr`), but since the client isn't configured yet the designers chose to broadcast at L2 as well. "It could have used the MAC; I see no problem, but it doesn't" ([8:23](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=503s)).

> **Precision:** whether the Offer is broadcast or **unicast to the client's MAC** depends on the **broadcast flag** in the client's Discover. Many clients and servers use unicast at L2. Both are valid under RFC 2131.

## 2. Every host on the LAN receives it ([9:20](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=560s))
Say there are two PCs: yours (which sent the Discover) and another one.

| Layer | What both PCs see | Conclusion |
|---|---|---|
| L2 | src = router MAC, dst = `ff:ff...` | "it went to everyone; maybe it's for me" |
| L3 | src = `192.168.1.1` (they don't yet know it's the router), dst = `255.255.255.255` | still unsure |
| L4 | src port 67, dst port **68** | **only the PC that sent a Discover has 68 open** |

- **The other PC** has no listener on port 68, so it **rejects** the packet at L4 ([11:49](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=709s)).
- **Your PC** has port 68 open, so it reads the L7 data: `chaddr` = **my MAC** → "This is for me!"

## 3. Your PC's decision ([12:36](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=756s))
- "The router offers me IP `192.168.1.2`, mask `255.255.255.0`, gateway `192.168.1.1`."
- "I'm not a disobedient child. I won't just take it without telling the owner." If the router doesn't record the assignment, the IP is useless (or might be given to someone else). So the PC sends a **Request** (next class) ([13:27](https://www.youtube.com/watch?v=aPzaFVYcSpc&t=807s)).

> **Notes:**
> - A real Offer also carries the **lease time** (e.g. 24 h), the **DNS server(s)** (often the router itself), and the **server identifier** (option 54). That's how your PC learns which DNS resolver to use (see the DNS class, 035).
> - Strictly speaking, port checks are done by the **OS network stack**, not the NIC. The NIC only filters by MAC.

---

## Quick cheat sheet
| Layer | Offer header values |
|---|---|
| L7 | DHCPOFFER: chaddr = client MAC, yiaddr = 192.168.1.2, mask, gateway (+lease, DNS) |
| L4 | UDP 67 → 68 |
| L3 | src 192.168.1.1 → dst 255.255.255.255 |
| L2 | src router MAC → dst ff:ff:ff:ff:ff:ff (or client MAC) |
