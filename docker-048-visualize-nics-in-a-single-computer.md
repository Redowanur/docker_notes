# Visualize NICs in a Single Computer — [Docker] 048

- **Video:** [[Docker] 048 - Visualize NICs In A Single Computer](https://www.youtube.com/watch?v=rvhwTqfWsr0)
- **Channel:** Go With Habib · **Length:** 17:46 · **Playlist position:** #49
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [Multiple NICs in a Single Computer](docker-047-multiple-nics-in-a-single-computer.md)

---

## 1. Old-style interface names ([0:05](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=5s))
| Name | Meaning |
|---|---|
| `eth0`, `eth1` | 1st and 2nd **Ethernet** device, numbered in the order the kernel detected them |
| `wlan0`, `wlan1` | 1st and 2nd **Wireless LAN** device |

- You'll still see these on older OSes. The problem: detection order can change between boots, so `eth0` might suddenly be a different card.

## 2. Modern "predictable" names ([2:42](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=162s))
The name encodes **where the device sits on the PCI bus**:
| Name | Read as |
|---|---|
| `enp2s0` | **en** = Ethernet, **p2** = PCI bus 2, **s0** = slot 0 |
| `enp3s1` | Ethernet on PCI bus 3, slot 1 |
| `wlp2s0` | **wl** = wireless, PCI bus 2, slot 0 |
| `eno1` | Ethernet **onboard** (built into the motherboard), index 1 |

- Move a card to another slot and its name changes ([12:41](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=761s)).

> **Correction:** the instructor says a laptop's built-in Wi-Fi shows up as `en0`/"Ethernet onboard". On **macOS**, `en0`, `en1`... are just BSD-style names used for both Ethernet and Wi-Fi; the Linux-style `eno`/`enp`/`wlp` scheme doesn't apply there. On **Linux**, built-in Wi-Fi is normally `wlp…s…` (Wi-Fi chips sit on PCIe even when soldered on) or `wlo1`. `en`=Ethernet, `wl`=WLAN, `ww`=WWAN; the `o` suffix means an onboard index from firmware.

## 3. See your interfaces and routes ([6:49](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=409s))
| OS | Routing table | Interfaces / IPs |
|---|---|---|
| macOS | `netstat -rn` | `ifconfig` |
| Linux | `ip route` (or `route -n`) | `ip addr` (`ip a`) |
| Windows | `route print` | `ipconfig` |

On the instructor's Mac (`ifconfig`, [8:30](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=510s)):
- `en0`: inet **192.168.0.81**, a 255.255.255.0 netmask, broadcast 192.168.0.255. This IP came from the home router via DHCP. The gateway (router) is **192.168.0.1**, which matches *System Settings → Network* ([10:11](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=611s)).

## 4. Physical vs virtual interfaces ([9:18](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=558s))
| Interface | What it is | Type |
|---|---|---|
| `lo` / `lo0` | **loopback** (127.0.0.1); covered next class | virtual |
| `utun0`, `utun1`... | **user-space tunnel**: one per VPN / tunnel | virtual |
| `bridge0` / **`docker0`** | a bridge (virtual switch). Docker creates one, and **this is where the course is heading** ([12:41](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=761s)) | virtual |
| `llw0` | Apple **low-latency WLAN** | virtual |
| `awdl0` | **Apple Wireless Direct Link**: AirDrop, Sidecar and the like ([14:18](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=858s)) | virtual |
| `en0`, `enp…`, `wlp…` | real NIC hardware | physical |

- **Physical NIC** = hardware + a **driver** so the OS can control it.
- **Virtual NIC** = **only code** (a driver/software) that acts like an interface; no hardware ([15:06](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=906s)).
- The instructor's point: all this background is why "bridge0" in Docker will finally make sense ([13:30](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=810s)).

> **Precision:** on macOS, Docker Desktop runs Linux inside a VM, so `docker0` lives **inside that VM**, not on the Mac host. The `bridge0` seen in the Mac's `ifconfig` is typically macOS's own bridge (Thunderbolt bridge / Internet Sharing). On a Linux host you'll see `docker0` directly.

## 5. Teaser ([15:54](https://www.youtube.com/watch?v=rvhwTqfWsr0&t=954s))
- With three interfaces leading to three routers/networks, **how does the OS know which NIC to send a packet out of**? It must work out which network the destination is in and use that network's NIC. That's next class.

---

## Quick cheat sheet
```bash
# Linux
ip -br link                 # all interfaces (physical + virtual)
ip -br addr                 # IPs per interface
ip route                    # routing table
ls -l /sys/class/net/       # virtual ones link under /sys/devices/virtual/net/
ethtool -i enp2s0           # driver + PCI bus info for a physical NIC

# macOS
ifconfig ; netstat -rn

# Windows
ipconfig /all ; route print
```
