# CIDR vs Subnet vs Subnet Mask — [Docker] 041

- **Video:** [[Docker] 041 - CIDR, Subnet, Subnet mask](https://www.youtube.com/watch?v=ebBMnXjic8s)
- **Channel:** Go With Habib · **Length:** 12:14 · **Playlist position:** #42
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [First Computer & First Router (Part 2)](docker-040-first-computer-first-router-part-2.md)

---

This short class keeps the three terms from blurring into one ([0:05](https://www.youtube.com/watch?v=ebBMnXjic8s&t=5s)).

## 1. CIDR: a *notation* ([0:59](https://www.youtube.com/watch?v=ebBMnXjic8s&t=59s))
- **CIDR** = **Classless Inter-Domain Routing**. The history (the old class A/B/C system) is skipped on purpose.
- The style is `IP/prefix-length`. Example: `192.168.1.10/24` → **first 24 bits fixed** (network), **last 8 bits dynamic** (host).
- `/24` → 2⁸ = **256 addresses** (the "host addresses" `.0`–`.255`) ([2:39](https://www.youtube.com/watch?v=ebBMnXjic8s&t=159s)):
  - `192.168.1.0` = **network address**: it's how we *name* this network.
  - `192.168.1.255` = **broadcast address**: a packet sent here reaches every device on the network.
  - **254** addresses are assignable by the router.

## 2. Subnet: *splitting* a network ([5:11](https://www.youtube.com/watch?v=ebBMnXjic8s&t=311s))
Split `192.168.1.0/24` into two halves by lending one more bit to the network part (`/25`):

| Subnet | Range | Usable hosts |
|---|---|---|
| `192.168.1.0/25` | .0 – .127 | 126 (.1–.126) |
| `192.168.1.128/25` | .128 – .255 | 126 (.129–.254) |

- Put one router on each half, and **one big network becomes two subnets** ([7:38](https://www.youtube.com/watch?v=ebBMnXjic8s&t=458s)).

## 3. Subnet mask: the *bit pattern* ([7:38](https://www.youtube.com/watch?v=ebBMnXjic8s&t=458s))
- The dotted-decimal form of "which bits are fixed":

| Prefix | Last octet bits | Subnet mask |
|---|---|---|
| /24 | `00000000` | 255.255.255.0 |
| /25 | `10000000` | 255.255.255.128 |
| /26 | `11000000` | 255.255.255.192 |

- From the mask you can read how many hosts a network can hold ([11:01](https://www.youtube.com/watch?v=ebBMnXjic8s&t=661s)).

> **Precision:** the instructor sums up as "subnet mask = written like this (`/24`), CIDR = this notation". More precisely, **`255.255.255.0` is the subnet mask** and **`/24` is the same mask in CIDR (prefix) notation**. They carry identical information. In the video he also says `/25` means "the first 128 bits are fixed"; he means the network starts at **.128**, with the first **25** bits fixed.

---

## Quick cheat sheet
| Term | What it is | Example |
|---|---|---|
| **CIDR notation** | a way of writing address + prefix length | `10.0.0.0/16` |
| **Subnet mask** | the prefix as a 32-bit dotted mask | `255.255.0.0` |
| **Subnet** | an address block carved out of a larger network | `10.0.1.0/24` inside `10.0.0.0/16` |
| Network address | first address (host bits all 0) | `10.0.1.0` |
| Broadcast address | last address (host bits all 1) | `10.0.1.255` |

```bash
ipcalc 192.168.1.0/25
docker network inspect bridge | grep Subnet   # Docker networks are just CIDR subnets (e.g. 172.17.0.0/16)
```
