# Loopback Interface & localhost — [Docker] 051

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Visualize NICs](docker-048-visualize-nics-in-a-single-computer.md) · [Routing Table](docker-049-routing-table.md) · [How the OS Chooses a NIC](docker-050-how-os-choose-nic.md)
- **Previous:** [How the OS Chooses a NIC](docker-050-how-os-choose-nic.md)

---

At the end of [049](docker-049-routing-table.md) the instructor promised this class. Every day we write `localhost:3000` or `127.0.0.1:3000` in the browser. **Where does `127` come from? Which NIC does that packet go out of?** If you can't answer that, then one day your container will say "connection refused" and you won't know why. So let's understand it properly, from the root.

## 1. The scenario
You wrote the same Go server as always:

```go
package main

import (
	"fmt"
	"net/http"
)

func main() {
	http.HandleFunc("/hello", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintln(w, "hello world")
	})
	http.ListenAndServe(":3000", nil)
}
```

You run it and open `http://localhost:3000/hello`. It works. But think about it like a network engineer now:
- At L7 the browser makes `GET /hello`.
- At L4 the OS gives an ephemeral source port, destination port 3000.
- At L3... **what's the source IP? What's the destination IP? Which NIC?** There is no router involved, no cable. Yet the whole stack runs.

## 2. Step one: `localhost` → an IP
The browser can't send to a *name*. It needs an IP, so the OS resolves the name, just like DNS in [035](docker-035-dns.md). But before asking any DNS server, it checks a local file:

```bash
$ cat /etc/hosts
127.0.0.1   localhost
::1         localhost ip6-localhost ip6-loopback
```

So `localhost` → **`127.0.0.1`** (and `::1` for IPv6). No packet left the machine for this.

## 3. Step two: the loopback interface `lo`
Remember in [048](docker-048-visualize-nics-in-a-single-computer.md) we saw an interface called `lo` (macOS: `lo0`) and said "next class"? Here it is.

```bash
$ ip addr show lo
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 ...
    inet 127.0.0.1/8 scope host lo
    inet6 ::1/128 scope host
```

- `lo` is a **virtual NIC**: pure code inside the kernel, no hardware, no cable, no MAC on the wire.
- Its job: **whatever you send into it comes straight back in**, to the same machine. "Loop back".
- Its network is **`127.0.0.0/8`**. A `/8` means 2²⁴ addresses: `127.0.0.1`, `127.0.0.2`... `127.255.255.254` **all** mean "this machine". `127.0.0.1` is just the one everybody uses.

## 4. Step three: the routing table decides, as always
In [050](docker-050-how-os-choose-nic.md) we learned: the OS looks up the destination with **longest prefix match**. Where is `127.0.0.0/8`? On Linux there is a second routing table called **`local`**, checked **before** the main one:

```bash
$ ip route show table local
local 127.0.0.0/8 dev lo proto kernel scope host src 127.0.0.1
local 127.0.0.1 dev lo proto kernel scope host src 127.0.0.1
local 192.168.1.10 dev enp1s0 proto kernel scope host src 192.168.1.10   # ← my own LAN IP!
broadcast 192.168.1.255 dev enp1s0 ...
```

So for `127.0.0.1` the answer is: **device `lo`, source `127.0.0.1`**. Packet:

| Layer | Value |
|---|---|
| L4 | src port 51720 (ephemeral) → dst port 3000 |
| L3 | src `127.0.0.1` → dst `127.0.0.1` |
| L2 | nothing real: loopback needs no ARP, no MAC lookup |
| L1 | **nothing**: the packet never becomes an electrical signal |

The kernel "sends" it into `lo`, `lo` hands it straight back to the receive side of the stack → L3 says "dst IP is mine" → L4 finds the socket listening on port 3000 → your Go server. **No NIC, no switch, no router. Pure kernel.**

> Look at the `local` table again: your **own LAN IP** (`192.168.1.10`) is also listed as `local`. So if you open `http://192.168.1.10:3000` from the same machine, that packet *also* goes through `lo`, not out of the Wi-Fi card. The kernel is smart: why send it to the router just to come back?

You can check it yourself:
```bash
ip route get 127.0.0.1      # → local 127.0.0.1 dev lo
ip route get 192.168.1.10   # → local 192.168.1.10 dev lo   (your own IP)
ip route get 8.8.8.8        # → via 192.168.1.1 dev enp1s0  (really leaves)
```

## 5. The most important part: who can reach my server? `127.0.0.1` vs `0.0.0.0`
When a server starts, it **binds** (attaches) its listening socket to an IP + port. The IP you choose decides who can connect:

| Bind address | Meaning | Who can connect |
|---|---|---|
| `127.0.0.1:3000` | listen **only on `lo`** | only programs on the same machine |
| `192.168.1.10:3000` | listen only on that NIC's IP | anyone who can reach that IP |
| `0.0.0.0:3000` (Go: `":3000"`) | listen on **all interfaces** | everyone: lo + every NIC |

So in our story from [046](docker-046-networking-inside-a-network.md): your friend on the same Wi-Fi opens `http://192.168.1.10:3000/hello`.
- If your server is bound to `0.0.0.0:3000` → the packet comes in through `enp1s0`, the kernel finds a socket on port 3000 for "any IP" → ✔ works.
- If it's bound to `127.0.0.1:3000` → the packet arrives on `enp1s0` with dst `192.168.1.10`, but no socket listens on that IP:port → the kernel replies **TCP RST** → your friend sees **"connection refused"**.

```bash
ss -tlnp          # see what is listening, and on which IP
# LISTEN 0 4096 127.0.0.1:3000  *:*  users:(("server",pid=...))   ← only local
# LISTEN 0 4096         *:3000  *:*                                ← all interfaces
```

## 6. Why this matters so much for Docker (the classic bug)
Spoiler for [053](docker-053-namespaces-build-a-container-by-hand.md) and [056](docker-056-docker-bridge-network-under-the-hood.md): **every container gets its own network stack**, including **its own `lo`**. The container's `127.0.0.1` is **the container itself**, not your laptop.

```
 ┌──────── your laptop ─────────────┐
 │ lo 127.0.0.1    enp1s0 .1.10     │
 │        docker0 172.17.0.1        │
 │           │                      │
 │   ┌───────┴── container ───────┐ │
 │   │ lo 127.0.0.1  (its OWN lo!)│ │
 │   │ eth0 172.17.0.2            │ │
 │   │ server bound to 127.0.0.1  │ │  ← traffic from the host arrives on eth0,
 │   └────────────────────────────┘ │     not lo → "connection refused / reset"
 └──────────────────────────────────┘
```

Two famous mistakes:
1. **Server inside the container binds to `127.0.0.1`.** You run `docker run -p 3000:3000 ...`, open `localhost:3000` on your laptop and get "connection reset". Docker forwards traffic to the container's **`eth0`**, but the server only listens on the container's **`lo`**. **Fix:** bind to `0.0.0.0` inside containers (in Go `":3000"`; Flask `--host=0.0.0.0`; Vite `--host`).
2. **Container tries to reach a database on the host using `localhost`.** Inside the container, `localhost` is the container itself, so there's nothing on port 5432. **Fix:** use the host's address (Docker Desktop provides `host.docker.internal`; on Linux add `--add-host=host.docker.internal:host-gateway`), or better, put the DB in a container on the same network ([058](docker-058-user-defined-networks-docker-dns.md)).

No magic: each network namespace has its own `lo`, its own routing table and its own sockets.

## 7. Recap
- `localhost` → `/etc/hosts` → `127.0.0.1`.
- `127.0.0.0/8` belongs to `lo`, a virtual NIC. Packets loop back inside the kernel and never touch hardware.
- The **`local` routing table** sends anything addressed to one of *my own* IPs through `lo`.
- **Bind address** decides who can reach a server: `127.0.0.1` = only me; `0.0.0.0` = everyone.
- In Docker, every container has its **own** `lo`. Bind to `0.0.0.0` inside containers.

## Try it yourself
```bash
# 1. Start a server bound only to loopback, and one bound to all interfaces
python3 -m http.server 8001 --bind 127.0.0.1 &
python3 -m http.server 8002 --bind 0.0.0.0 &
ss -tln | grep -E '800[12]'
# 2. From another device on your Wi-Fi, open http://<your-LAN-IP>:8001 and :8002
#    → 8001 refused, 8002 works.
# 3. Watch loopback traffic: nothing appears on your Wi-Fi interface
sudo tcpdump -i lo -n port 8001 &
curl -s localhost:8001 >/dev/null
kill %1 %2 %3
```

## Check yourself
<details markdown="1"><summary>1. You ping 127.8.9.10. Does it work? Why?</summary>

Yes. The whole `127.0.0.0/8` network is routed to `lo` by the `local` table, so any 127.x.y.z address means "this machine".
</details>

<details markdown="1"><summary>2. You curl your own LAN IP from your own laptop. Does the packet go to the router?</summary>

No. Your own IP is in the `local` routing table, so the kernel delivers it via `lo`.
</details>

<details markdown="1"><summary>3. Your containerized server logs "listening on 127.0.0.1:8080", and `-p 8080:8080` doesn't work. Why?</summary>

Docker forwards traffic to the container's `eth0` IP. The server only listens on the container's own loopback. Bind to `0.0.0.0:8080`.
</details>

---

## Quick cheat sheet
```bash
cat /etc/hosts                  # localhost → 127.0.0.1
ip addr show lo                 # 127.0.0.1/8, ::1/128
ip route show table local       # "my own addresses" table
ip route get 127.0.0.1          # → dev lo
ss -tlnp                        # who listens on which IP:port
```
