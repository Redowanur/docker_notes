# DHCP Request & Acknowledge, LAN and Network Address — [Docker] 044

- **Video:** [[Docker] 044 - DHCP Request & Acknowledge](https://www.youtube.com/watch?v=m7LgplfmurI)
- **Channel:** Go With Habib · **Length:** 28:05 · **Playlist position:** #45
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [DHCP Offer](docker-043-dhcp-offer.md)

---

## 1. Request: PC → router ([0:05](https://www.youtube.com/watch?v=m7LgplfmurI&t=5s))
| Layer | Value |
|---|---|
| L7 | "I want the IP `192.168.1.10`, mask `255.255.255.0`, gateway `192.168.1.1` you offered" |
| L4 | UDP **68 → 67** |
| L3 | src **`0.0.0.0`** (still no IP) → dst **`192.168.1.1`**: the PC **learned the router's IP** from the Offer's source address ([2:45](https://www.youtube.com/watch?v=m7LgplfmurI&t=165s)) |
| L2 | src = PC MAC → dst = **router MAC** (also learned from the Offer) |

- The router checks: dst MAC is mine ✔, dst IP is mine ✔, src `0.0.0.0` means a client without an IP, and port 67 means it goes to my DHCP server. The server reads that the device wants this IP, mask and gateway → **"no problem, grant it"** ([6:12](https://www.youtube.com/watch?v=m7LgplfmurI&t=372s)).

> **Precision (RFC 2131):** in the normal first-time case the **Request is broadcast** too (dst `255.255.255.255`, `ff:ff:ff:ff:ff:ff`), carrying the chosen server's ID (option 54). That way **every** DHCP server on the LAN learns which offer was accepted, and the others withdraw theirs. Unicast Requests are used when renewing a lease.

## 2. Acknowledge: router → PC ([7:02](https://www.youtube.com/watch?v=m7LgplfmurI&t=422s))
- L7: "I'm assigning you this IP, this subnet mask, this default gateway."
- The DHCP server records the binding in its **DHCP lease table**: **MAC `aa:bb:cc:dd:ee:ff` ↔ IP `192.168.1.10`** ([8:11](https://www.youtube.com/watch?v=m7LgplfmurI&t=491s)).
- L4 UDP **67 → 68** · L3 src `192.168.1.1` → dst **`255.255.255.255`** (the PC's IP isn't configured yet) · L2 src router MAC → dst `ff:ff:ff:ff:ff:ff` ([9:49](https://www.youtube.com/watch?v=m7LgplfmurI&t=589s)).
- Other hosts drop it at L4 (port 68 isn't open). Your PC accepts it ([11:33](https://www.youtube.com/watch?v=m7LgplfmurI&t=693s)).

## 3. What the PC does with the Ack ([11:33](https://www.youtube.com/watch?v=m7LgplfmurI&t=693s))
1. Configures the IP and mask on its NIC and shows them to you (`ipconfig` / `ip addr`).
2. Adds a **default route** to the OS **routing table** ([12:24](https://www.youtube.com/watch?v=m7LgplfmurI&t=744s)):
   ```
   0.0.0.0/0  →  192.168.1.1   (default gateway)
   ```
   That's "anything I don't know how to reach → send to the router". More on this in video 049.
3. **DORA complete.**

```
PC                                      Router (DHCP server)
 │ D  Discover  0.0.0.0 → 255.255.255.255   ─────▶
 │ O  Offer     192.168.1.1 → broadcast     ◀─────  (ip, mask, gateway)
 │ R  Request   "I'll take 192.168.1.10"    ─────▶
 │ A  Ack       "assigned" + lease-table entry  ◀─  PC configures IP + default route
```

## 4. The LAN forms ([13:59](https://www.youtube.com/watch?v=m7LgplfmurI&t=839s))
- Your brother's PC joins → `192.168.1.11`. Your mother's phone → `.12`. All get the **same subnet mask** (the router's default, or whatever you configured).
- You, your brother and your mother, all connected through the router's **LAN interface**, form one **network** (a "net" we cast among ourselves) ([15:39](https://www.youtube.com/watch?v=m7LgplfmurI&t=939s)).
- A broadcast (`255.255.255.255` / `ff:ff…`) from any of them reaches all the others.
- The router has **no internet** yet, so nobody outside (not the US President, not your school teacher) can reach this network. It's a **private network**, an island ([16:28](https://www.youtube.com/watch?v=m7LgplfmurI&t=988s)).
- **LAN** = **Local Area Network**: the small private network the router builds on its LAN side ([26:03](https://www.youtube.com/watch?v=m7LgplfmurI&t=1563s)).

## 5. Network address = IP AND mask ([17:17](https://www.youtube.com/watch?v=m7LgplfmurI&t=1037s))
```
IP    192.168.1.1   = 11000000.10101000.00000001.00000001
Mask  255.255.255.0 = 11111111.11111111.11111111.00000000
AND                 = 11000000.10101000.00000001.00000000  = 192.168.1.0  ← network address
```
- AND **any** host IP of this LAN (`.10`, `.11`, ...) with the mask and you get the same `192.168.1.0` ([22:45](https://www.youtube.com/watch?v=m7LgplfmurI&t=1365s)).
- **Same-network test**: to send to your brother (`.11`), compute `(his IP AND my mask)`. If it equals my network address, **we're on the same LAN** ([23:37](https://www.youtube.com/watch?v=m7LgplfmurI&t=1417s)).
- On the same LAN, delivery happens directly at **L2 with MAC addresses**: "I know your physical address, so I don't need the road (the router)". If the result differs, send to the **default gateway** instead.

> **Corrections:**
> - The instructor describes AND as "same bits → 1, different → 0". That's actually **XNOR**. **AND gives 1 only when both bits are 1**, otherwise 0. (The examples come out right because the mask bits are 1 for the network part and 0 for the host part.)
> - Same-LAN traffic is still IP packets. They're just delivered in a frame addressed to the peer's MAC instead of the gateway's MAC. The peer's MAC is found with **ARP**, covered in later classes.

## 6. Coming up ([27:39](https://www.youtube.com/watch?v=m7LgplfmurI&t=1659s))
- Sending files between PCs on the LAN **without internet** (fast).
- Then connecting the router to the internet: sending data to a friend in another area.

---

## Quick cheat sheet
| Message | L4 | L3 (typical first boot) | Purpose |
|---|---|---|---|
| Discover | 68→67 | 0.0.0.0 → 255.255.255.255 | find a DHCP server |
| Offer | 67→68 | server → broadcast/unicast | propose IP, mask, gateway, lease, DNS |
| Request | 68→67 | 0.0.0.0 → 255.255.255.255 | accept one offer |
| Ack | 67→68 | server → broadcast/unicast | confirm; lease recorded |

```bash
ip route                 # "default via 192.168.1.1 dev wlan0"
cat /var/lib/dhcp/dhclient.leases 2>/dev/null || nmcli -f DHCP4 device show   # your lease details
```
