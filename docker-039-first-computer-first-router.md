# First Computer & First Router (Part 1) — [Docker] 039

- **Video:** [[Docker] 039 - First Computer & First Router](https://www.youtube.com/watch?v=NtCw8A6HVLA)
- **Channel:** Go With Habib · **Length:** 33:57 · **Playlist position:** #40
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [Data Link Layer Frame](docker-038-data-link-layer-frame.md)

---

## 0. "Real networking starts now" ([0:05](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=5s))
- The class is told as a **story**: you buy your first computer, then your first router. Don't skip it, or the following classes won't make sense.

## 1. Your first computer ([0:55](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=55s))
- A desktop **PC** plus monitor (output), keyboard and mouse (input). You can only look at local files; there's no internet yet.
- Without a **NIC** the PC has **no IP and no MAC** ([2:38](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=158s)).

## 2. NIC: Network Interface Card ([3:31](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=211s))
- The hardware that connects a computer to a network. It comes in **wired, wireless and USB** versions. In the old days you plugged in an external NIC; laptops have one built in.
- Like a keyboard or mouse, a NIC needs a **driver** in the OS. Modern OSes ship with them ([7:01](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=421s)).
- The NIC carries a **MAC address**, so the moment it's attached, the computer *has* a MAC.

## 3. APIPA: a temporary self-assigned IP ([6:01](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=361s))
- **APIPA** = **Automatic Private IP Addressing**.
- "The OS doesn't like being without an IP", so it picks one for itself from **`169.254.0.0` – `169.254.255.255`**.

> **Correction / precision:** the OS first tries **DHCP**. It falls back to APIPA (`169.254.x.x`, a "link-local" address) **only if no DHCP server answers**. Seeing a 169.254 address on a real network usually means DHCP failed.

## 4. IP vs MAC ([9:26](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=566s))
| | IP address | MAC address |
|---|---|---|
| Analogy | house address ("House 32, Bashundhara, Dhaka") | the person's fingerprint |
| Kind | **logical**: virtual, can change any second | **physical**: comes with the NIC hardware |
| Size | 32 bits (IPv4), 4 octets 0–255 | 48 bits = 6 bytes |
| Assigned by | APIPA / DHCP / manually | the manufacturer |

> MAC bytes are written in **hex** (`00:1a:2b:3c:4d:5e`), not decimal.

## 5. Your first router ([13:37](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=817s))
- You buy a ৳2–3k router with two antennas ("horns") and power it on, **without an internet connection yet**.
- A router has two "faces" or **interfaces** ([15:19](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=919s)):
  - **LAN interface**: faces your home devices.
  - **WAN interface**: faces the ISP and the internet.
- **What is an interface?** The part you see from outside. You see a person's face and clothes, not the heart and kidneys. A **GUI** (graphical user interface) is the visible screen in front of the hidden machinery ([17:00](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=1020s)).
- When powered on, the router gives its **LAN interface a pre-configured IP**, e.g. **`192.168.0.1`**. The **WAN interface has no IP** yet because there's no ISP connection ([19:26](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=1166s)).

```
 [PC] NIC: MAC=aa:bb.. IP=169.254.24.10 (APIPA)
   │  Ethernet cable
 [Router] LAN: 192.168.0.1   WAN: (none)
```

## 6. DHCP server inside the router ([21:54](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=1314s))
- The router runs a **program** called DHCP. While it runs, that process is the **DHCP server**.
- **DHCP** = **Dynamic Host Configuration Protocol**.
- Plug the PC into the router with an **Ethernet cable**. The OS (through the NIC) immediately asks the router for a proper IP, because the APIPA one is only temporary ([26:04](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=1564s)).
- ❓ **Open question:** how can the PC ask the router if it doesn't know the router's IP or MAC yet? This is answered in the DHCP classes.

## 7. DORA ([27:43](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=1663s))
| Letter | Message | Meaning |
|---|---|---|
| **D** | **Discover** | PC: "I found you, please give me an IP" |
| **O** | **Offer** | Router: "here's `192.168.0.2`, for **24 hours**" (the lease) |
| **R** | **Request** | PC: "Yes, please assign me that IP" |
| **A** | **Acknowledge** | Router: "Done, it's yours" |

- The router stores a **MAC ↔ IP mapping** for this PC (where, exactly, comes later). The PC **drops the APIPA address** and uses the DHCP-assigned one ([30:14](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=1814s)).

## 8. Where the story goes ([31:54](https://www.youtube.com/watch?v=NtCw8A6HVLA&t=1914s))
- This is **part 1** (buy a PC, buy a router, connect them). Next: connect the router to the **internet**.
- The story ends when you can explain how a Facebook, WhatsApp or YouTube message actually reaches you.

---

## Quick cheat sheet
| Term | Meaning |
|---|---|
| NIC | network interface card; holds the MAC |
| APIPA | 169.254.0.0/16 self-assigned when DHCP fails |
| LAN / WAN interface | router's inside / outside face |
| Router LAN IP | factory default, e.g. 192.168.0.1 / 192.168.1.1 |
| DHCP | Dynamic Host Configuration Protocol (server runs in the router) |
| DORA | Discover → Offer → Request → Acknowledge |

```bash
ip addr          # your NICs, MACs and IPs (look for 169.254.x.x = no DHCP)
ip route         # "default via 192.168.0.1" = your router's LAN IP
```
