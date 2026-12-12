# Networking Inside a Network (ARP, End to End) — [Docker] 046

- **Video:** [[Docker] 046 - Networking Inside A Network](https://www.youtube.com/watch?v=kw6s28dRF7U)
- **Channel:** Go With Habib · **Length:** 57:24 · **Playlist position:** #47
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [Hub, Switch, Router](docker-045-hub-switch-router.md)

---

## 1. The big lab network ([0:05](https://www.youtube.com/watch?v=kw6s28dRF7U&t=5s))
```
                    ┌────────── home router ──────────┐
                    │ [real router] LAN 192.168.1.1   │
                    │      │        MAC R             │
                    │ [router switch] p1  p2  p3      │
                    └──────────────────┬───┬───┬──────┘
             p1: Hub2 ─── Hub1 ─┬─ A 192.168.1.2 (MAC A)
                   │            ├─ B
                   └─ K         └─ C
             p2: Switch1 ─ p1 ─ (router switch)
                   ├─ p2 single PC
                   └─ p3 Switch2 ─┬─ p2 D 192.168.1.5 (MAC D)  ← runs Go server :3000
                                  └─ p3 another PC
```
**Scenario** ([3:23](https://www.youtube.com/watch?v=kw6s28dRF7U&t=203s)): you (**D**, `192.168.1.5`) took the Go course and wrote an HTTP server: `GET /hello` → `"hello world"` on port **3000**. Your friend on **A** (`192.168.1.2`), on the same home router, opens `http://192.168.1.5:3000/hello`.

## 2. A builds the request ([8:32](https://www.youtube.com/watch?v=kw6s28dRF7U&t=512s))
| Layer | Value |
|---|---|
| L7 | the browser creates `GET /hello HTTP/1.1` and hands it to the OS |
| L4 | src port = **ephemeral** (e.g. 51720) → dst port **3000** (TCP) |
| L3 | src `192.168.1.2` → dst `192.168.1.5` |
| L2 | src MAC **A** → dst MAC **???** |

- ❓ The friend was given an **IP and a port**, never a MAC. Where does A get D's MAC ([11:02](https://www.youtube.com/watch?v=kw6s28dRF7U&t=662s))?

## 3. ARP: Address Resolution Protocol ([11:52](https://www.youtube.com/watch?v=kw6s28dRF7U&t=712s))
- **"I know the destination's IP, but not its MAC."** ARP resolves **IP → MAC**.
- The TCP send is **paused** while ARP runs.

### ARP request (broadcast) ([14:25](https://www.youtube.com/watch?v=kw6s28dRF7U&t=865s))
- "Who has `192.168.1.5`? Tell `192.168.1.2`." The frame is src MAC A → dst **`ff:ff:ff:ff:ff:ff`**, with **type = ARP**.
- Path:
  - A's NIC → **Hub1** floods to B, C and **Hub2**. Hub2 floods to K and to the **router's switch** ([17:48](https://www.youtube.com/watch?v=kw6s28dRF7U&t=1068s)).
  - B, C and K: broadcast + ARP → check the target IP (`.5` ≠ mine) → **drop** ([20:28](https://www.youtube.com/watch?v=kw6s28dRF7U&t=1228s)).
  - **Router switch**: learns `A → p1`. Broadcast → floods to the real router (target `.5` ≠ `.1` → drop) and to **Switch1** ([24:41](https://www.youtube.com/watch?v=kw6s28dRF7U&t=1481s)).
  - **Switch1**: learns `A → p1`, floods. **Switch2**: learns `A → p1`, floods.
  - **D**: target IP = mine ✔ → "someone wants my MAC!" ([30:40](https://www.youtube.com/watch?v=kw6s28dRF7U&t=1840s))
- D **saves A's IP ↔ MAC in its own ARP table** ([33:54](https://www.youtube.com/watch?v=kw6s28dRF7U&t=2034s)).

### ARP reply (unicast) ([33:06](https://www.youtube.com/watch?v=kw6s28dRF7U&t=1986s))
- D → A: "`192.168.1.5` is at **MAC D**". Frame src D → dst **A** (taken from D's ARP table).
- Path, now with **no flooding at the switches**:
  - Switch2 learns `D → p2`. A is known on **p1** → forwards **only** to p1 ([36:27](https://www.youtube.com/watch?v=kw6s28dRF7U&t=2187s)).
  - Switch1 learns `D → p3` → p1. The router switch learns `D → p2` → p1. It never involves the real router ([39:46](https://www.youtube.com/watch?v=kw6s28dRF7U&t=2386s)).
  - Hub2 and Hub1 are dumb and flood. K, B and C drop it (MAC mismatch).
  - **A** accepts it → **ARP table: `192.168.1.5 → D`** ([43:50](https://www.youtube.com/watch?v=kw6s28dRF7U&t=2630s)). Next time it comes **from the cache**, with no ARP.

## 4. The real HTTP request finally goes ([45:48](https://www.youtube.com/watch?v=kw6s28dRF7U&t=2748s))
- A resumes at L2: src A → dst **D**. Hubs flood, and everyone except the path drops it.
- The router switch knows `D → p2` → Switch1 (`D → p3`) → Switch2 (`D → p2`) → **D**.
- D: L2 MAC ✔ → L3 IP ✔ → L4 port 3000 → the Go server → `/hello` → responds **"hello world"** back along the same path ([51:35](https://www.youtube.com/watch?v=kw6s28dRF7U&t=3095s)).

## 5. If the destination were outside the LAN ([52:24](https://www.youtube.com/watch?v=kw6s28dRF7U&t=3144s))
- E.g. `8.8.8.8`: A computes `(8.8.8.8 AND mask) ≠ 192.168.1.0`, so it's **not** on my network.
- dst MAC = the **router's MAC**, and the switches deliver the frame to the router. What the router does next comes in later classes.

## 6. Main takeaway ([54:00](https://www.youtube.com/watch?v=kw6s28dRF7U&t=3240s))
- Blogs and ChatGPT say "on the same subnet the source passes it **directly** to the destination; no router is needed". That's true, but it explains nothing. **There's no magic**: ARP, CAM tables, hubs flooding, switches learning, and each layer accepting or rejecting.
- Homework: pick any two machines in the diagram and trace a packet between them.

> **Corrections / precision:**
> - **ARP isn't carried inside IP.** It runs directly over Ethernet (EtherType `0x0806`). The ARP payload holds sender MAC/IP and target MAC/IP. The instructor's "go up to the network layer to compare IPs" is really "read the target-IP field in the ARP message".
> - For an off-LAN destination, the sender **ARPs for the default gateway's IP** (`192.168.1.1`) to learn the router's MAC. It never ARPs for `8.8.8.8`.
> - ARP entries **expire** (typically after seconds to minutes) and get refreshed.

---

## Quick cheat sheet
```
Need to send to IP X on my LAN?
  ├─ X in ARP cache?  → use its MAC
  └─ no → ARP request (broadcast "who has X?") → ARP reply (unicast "X is at MAC") → cache → send
X outside my LAN? → same thing, but resolve the GATEWAY's MAC
```
```bash
ip neigh show                 # ARP cache
sudo ip neigh flush all       # clear it, then ping a LAN host and watch it refill
sudo tcpdump -n -e arp        # watch ARP requests (broadcast) and replies (unicast)
```
