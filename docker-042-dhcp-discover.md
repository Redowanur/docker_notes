# DHCP Discover (Layer by Layer) — [Docker] 042

- **Video:** [[Docker] 042 - DHCP Discover](https://www.youtube.com/watch?v=9SzieJXarZQ)
- **Channel:** Go With Habib · **Length:** 20:12 · **Playlist position:** #43
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [CIDR vs Subnet vs Subnet Mask](docker-041-cidr-subnet-subnet-mask.md)

---

## 0. Goal: *feel* DORA, don't memorize it ([0:05](https://www.youtube.com/watch?v=9SzieJXarZQ&t=5s))
- The earlier classes were abstract. Now each DORA step is broken down **layer by layer**, starting with **D = Discover**. One step per class.

## 1. Sender side: your PC builds the Discover

### L7 Application ([1:47](https://www.youtube.com/watch?v=9SzieJXarZQ&t=107s))
- A DHCP **client application inside the OS** creates the payload: *"I want an IP."*

### L4 Transport: UDP ([3:23](https://www.youtube.com/watch?v=9SzieJXarZQ&t=203s))
UDP datagram = source port | destination port | length | checksum | data
| Field | Value | Why |
|---|---|---|
| Source port | **68** | the standard DHCP **client** port |
| Destination port | **67** | the standard DHCP **server** port; the whole world agrees on it |
| Data | "I want an IP" | from L7 |

- The DHCP server is a **UDP** server, not TCP or HTTP ([5:08](https://www.youtube.com/watch?v=9SzieJXarZQ&t=308s)).

### L3 Network: IP ([6:55](https://www.youtube.com/watch?v=9SzieJXarZQ&t=415s))
| Field | Value | Why |
|---|---|---|
| Source IP | **`0.0.0.0`** | "I have no IP yet" |
| Destination IP | **`255.255.255.255`** | I don't know the router, so **send to everyone**. This is the **limited broadcast address** |

🏢 **Analogy** ([9:23](https://www.youtube.com/watch?v=9SzieJXarZQ&t=563s)): a girl you've never seen walks into your building and takes the lift. You don't know her flat. The only option is to send your little sister to knock on **every flat** asking about "the girl with golden hair and blue eyes". You aren't a mind-reader, and neither are scientists, so computers were designed the way humans would think: when you don't know the address, **ask everyone**.

### L2 Data link: Ethernet frame ([13:31](https://www.youtube.com/watch?v=9SzieJXarZQ&t=811s))
| Field | Value |
|---|---|
| Source MAC | the PC's own MAC, e.g. `aa:bb:cc:dd:ee:ff` |
| Destination MAC | **`ff:ff:ff:ff:ff:ff`** (broadcast; the router's MAC is unknown) |

- MACs are written in **hexadecimal** (0–9, A–F). Binary = base 2, octal = base 8, decimal = base 10, hex = base 16 ([15:18](https://www.youtube.com/watch?v=9SzieJXarZQ&t=918s)).

### L1 Physical
- The NIC turns the frame into 0s and 1s on the cable. **Every device on the wire receives it** ([16:06](https://www.youtube.com/watch?v=9SzieJXarZQ&t=966s)).

```
┌──────────── Ethernet ─────────────┬──────────── IP ─────────────┬──── UDP ────┬──────────────┐
│ dst ff:ff:ff:ff:ff:ff src aa:bb.. │ src 0.0.0.0 dst 255.255.255.255 │ 68 → 67 │ DHCPDISCOVER │
└───────────────────────────────────┴─────────────────────────────┴─────────────┴──────────────┘
```

## 2. Receiver side: the router unwraps it ([16:58](https://www.youtube.com/watch?v=9SzieJXarZQ&t=1018s))
1. **L1**: the router's NIC receives the bits.
2. **L2**: dest MAC is all `ff` → "this was sent to everyone, so it **might** be for me". Strip the frame and pass it up.
3. **L3**: src `0.0.0.0` → "the sender has **no IP**, and devices without IPs ask for one. This is probably for my DHCP server." Dest `255.255.255.255` = broadcast. Now **fairly sure** ([17:49](https://www.youtube.com/watch?v=9SzieJXarZQ&t=1069s)).
4. **L4**: src port 68, dst port **67**, and "67 is *my* DHCP server". Now **"300% sure"** ([18:38](https://www.youtube.com/watch?v=9SzieJXarZQ&t=1118s)).
5. **L7**: the DHCP server reads "I want an IP" → **this is a DHCP Discover**.

Next class: **Offer**.

> **Notes:**
> - The real Discover payload carries the client's MAC (`chaddr`), a transaction ID (`xid`) and options (e.g. option 53 = DHCPDISCOVER, plus the parameter request list). "I want an IP" is the gist.
> - Any other host on the LAN also receives the broadcast but discards it at L4, because nothing is listening on UDP 67. That's why only the DHCP server answers.

---

## Quick cheat sheet
| Layer | Discover header values |
|---|---|
| L7 | DHCPDISCOVER ("I want an IP") |
| L4 | UDP src 68 → dst 67 |
| L3 | src 0.0.0.0 → dst 255.255.255.255 (limited broadcast) |
| L2 | src = own MAC → dst ff:ff:ff:ff:ff:ff |

```bash
sudo tcpdump -i any -n -e port 67 or port 68   # watch DORA while reconnecting Wi-Fi
sudo dhclient -v -r && sudo dhclient -v        # release & renew; prints DHCPDISCOVER/OFFER/REQUEST/ACK
```
