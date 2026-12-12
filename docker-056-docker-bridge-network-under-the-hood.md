# Docker Bridge Network Under the Hood — [Docker] 056

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Hub, Switch, Router](docker-045-hub-switch-router.md) · [ARP](docker-046-networking-inside-a-network.md) · [Routing Table](docker-049-routing-table.md) · [NAT](docker-052-external-networking-nat.md) · [Namespaces](docker-053-namespaces-build-a-container-by-hand.md)
- **Previous:** [Image Layers & OverlayFS](docker-055-image-layers-overlayfs.md)

---

This is the class the whole networking series was building toward. In [048](docker-048-visualize-nics-in-a-single-computer.md) we saw an interface called `docker0` / `bridge0` and the instructor said: "to reach bridge0, I'm teaching you all of networking first". Now you have everything: NIC, MAC, ARP, switch, CAM table, subnet, routing table, gateway, NAT. **Docker networking = a home network built inside one Linux machine.** Let's prove it.

## 1. The mapping: home router ↔ Docker
| Home network (classes 039–052) | Docker default bridge network |
|---|---|
| Home router's **built-in switch** | **`docker0`**, a Linux **bridge** (virtual switch) |
| Router LAN IP / default gateway `192.168.1.1` | `docker0` IP **`172.17.0.1`** |
| Network `192.168.1.0/24` | **`172.17.0.0/16`** |
| Ethernet cable + laptop NIC | **veth pair**: one end in the host on the bridge, other end = container's `eth0` |
| Laptop | **container** (its own network namespace) |
| DHCP gives IPs | **Docker's IPAM** assigns `172.17.0.2`, `.3`, ... |
| Router's NAT to the internet | host **iptables MASQUERADE** |
| Port forwarding | `-p` → **DNAT** ([057](docker-057-port-publishing-under-the-hood.md)) |

```
 ┌──────────────────────────── Linux host ─────────────────────────────────┐
 │                                                                          │
 │   ┌─ container A (netns) ─┐        ┌─ container B (netns) ─┐            │
 │   │ eth0 172.17.0.2  MAC a │        │ eth0 172.17.0.3  MAC b │            │
 │   └──────────┬─────────────┘        └──────────┬─────────────┘            │
 │        veth-a (no IP)                     veth-b (no IP)                  │
 │              └──────────┬──────────────────────┘                          │
 │                   ┌─────┴──────┐                                          │
 │                   │  docker0   │  bridge = virtual SWITCH (has a CAM table)│
 │                   │ 172.17.0.1 │  + the host's "LAN interface" on it      │
 │                   └─────┬──────┘                                          │
 │            host routing + ip_forward + iptables NAT                       │
 │                         │                                                 │
 │                   eth0 192.168.1.10 ──────────► home router ──► internet  │
 └──────────────────────────────────────────────────────────────────────────┘
```

## 2. See it with your own eyes
```bash
ip addr show docker0                 # inet 172.17.0.1/16, a bridge
docker run -dit --name A alpine sh
docker run -dit --name B alpine sh
ip -br link | grep veth              # vethXXXX@if5, vethYYYY@if7: the host ends of the cables
bridge link                          # both veths are "master docker0" → plugged into the switch
docker exec A ip addr show eth0      # 172.17.0.2/16 ... eth0@if6
docker exec A ip route               # default via 172.17.0.1 dev eth0 ; 172.17.0.0/16 dev eth0
```
The `@ifN` numbers tell you which host veth is paired with which container `eth0`: the cable's two ends.

## 3. Packet walk 1: container A → container B (same bridge)
`docker exec A ping 172.17.0.3`. Now think exactly like [046](docker-046-networking-inside-a-network.md):

1. **A's routing table** ([050](docker-050-how-os-choose-nic.md)): `172.17.0.3` matches `172.17.0.0/16 dev eth0` (longer than default `/0`) → **same network, send directly**, no gateway.
2. **A's ARP table** has no entry for `.3` → **ARP request**: "who has 172.17.0.3? tell 172.17.0.2", dst MAC `ff:ff:ff:ff:ff:ff`.
3. The frame goes out of A's `eth0` → through the veth cable → arrives at **`docker0`** on port `veth-a`.
4. `docker0` is a **switch**: it learns `MAC a → port veth-a` in its **FDB** (the CAM table from [045](docker-045-hub-switch-router.md)). Broadcast → **flood** to all other ports: `veth-b` (and the host itself).
5. B sees "who has 172.17.0.3" → that's me → **ARP reply** (unicast) to MAC a. The bridge learns `MAC b → veth-b` and forwards **only** to `veth-a`.
6. A caches `172.17.0.3 → b`, sends the ICMP echo with dst MAC b → the bridge forwards to `veth-b` only → B replies.

```bash
bridge fdb show br docker0 | grep -v permanent   # the learned MAC → port table, like a real switch!
docker exec A ip neigh                           # A's ARP cache: 172.17.0.3 lladdr <b> REACHABLE
sudo tcpdump -i docker0 -n -e arp or icmp        # watch the ARP and ICMP (run before the ping)
```
**No router, no NAT, no iptables.** Pure L2 switching, exactly like two laptops on the same home switch.

## 4. Packet walk 2: container A → the internet (8.8.8.8)
`docker exec A ping 8.8.8.8`:

1. **A's routing table**: `8.8.8.8` matches only `default via 172.17.0.1` → send to the **gateway**.
2. ARP for `172.17.0.1` → `docker0`'s own MAC. Frame: dst MAC = docker0, **dst IP = 8.8.8.8** (MAC = next hop, IP = final destination: [052](docker-052-external-networking-nat.md)).
3. The bridge sees the dst MAC is **its own** → hands it up to the **host's L3** (the host is now acting as the router).
4. The host has `net.ipv4.ip_forward=1` (Docker set it) → **host routing table**: `8.8.8.8` → `default via 192.168.1.1 dev eth0`.
5. On the way out, iptables **POSTROUTING MASQUERADE** rewrites src `172.17.0.2` → `192.168.1.10` (the host's IP) and records it in **conntrack**.
6. The home router NATs it **again** (`192.168.1.10` → public IP). Yes, **double NAT**, and it works fine.
7. The reply comes back to the host, conntrack reverses it to `172.17.0.2`, the host routes it to `docker0` → ARP → `veth-a` → A.

```bash
sysctl net.ipv4.ip_forward                     # = 1
sudo iptables -t nat -S POSTROUTING            # -A POSTROUTING -s 172.17.0.0/16 ! -o docker0 -j MASQUERADE
sudo conntrack -L | grep 172.17                # live translations
```
Read the rule in English: "packets **from** 172.17.0.0/16 that are **not** leaving through docker0 (i.e. going outside) → masquerade them as the host". The same rule we wrote by hand in [053](docker-053-namespaces-build-a-container-by-hand.md).

## 5. Lab: build docker0 yourself
Everything Docker did, with plain commands (as root):
```bash
ip link add br0 type bridge                      # 1. the switch
ip addr add 172.30.0.1/24 dev br0 && ip link set br0 up   # 2. the gateway IP on it
for n in 1 2; do
  ip netns add c$n                               # 3. a "container"
  ip link add veth$n type veth peer name eth0 netns c$n   # 4. cable, one end inside
  ip link set veth$n master br0 up               # 5. plug the host end into the switch
  ip -n c$n addr add 172.30.0.1$n/24 dev eth0    # 6. "IPAM": 172.30.0.11, .12
  ip -n c$n link set eth0 up ; ip -n c$n link set lo up
  ip -n c$n route add default via 172.30.0.1     # 7. default gateway
done
ip netns exec c1 ping -c1 172.30.0.12            # ✔ container → container (L2 switch)
sysctl -w net.ipv4.ip_forward=1
iptables -t nat -A POSTROUTING -s 172.30.0.0/24 ! -o br0 -j MASQUERADE   # 8. NAT
ip netns exec c1 ping -c1 8.8.8.8                # ✔ container → internet
```
Cleanup: `ip netns del c1; ip netns del c2; ip link del br0; iptables -t nat -D POSTROUTING -s 172.30.0.0/24 ! -o br0 -j MASQUERADE`.

If you could type that and understand every line, then **you know how Docker networking works**. The rest is details.

> If your host has Docker's default `FORWARD DROP` policy, the c1 → 8.8.8.8 test may need `iptables -A FORWARD -i br0 -j ACCEPT` and `iptables -A FORWARD -o br0 -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT`. Docker adds rules like these for its own bridges.

## 6. Limits of the default bridge
- **No DNS by container name.** On `docker0`, `ping B` fails. You only have IPs, which change every restart. User-defined networks fix this ([058](docker-058-user-defined-networks-docker-dns.md)).
- Every container joins it by default, so unrelated apps can reach each other.
- The legacy `--link` flag is deprecated.

So in practice: **always create your own network**.

## Check yourself
<details markdown="1"><summary>1. Container A pings container B on the same bridge. Does the packet go through iptables NAT?</summary>

No. Both are in `172.17.0.0/16`, so it's L2 switching through `docker0` with ARP and the bridge's forwarding table (FDB). No routing and no NAT.
</details>

<details markdown="1"><summary>2. What is the destination MAC when container A sends to 8.8.8.8?</summary>

The gateway's MAC, which is `docker0`'s (172.17.0.1). The destination IP stays 8.8.8.8.
</details>

<details markdown="1"><summary>3. Which host setting must be on for containers to reach the internet, and why?</summary>

`net.ipv4.ip_forward=1`, so the host routes packets between `docker0` and `eth0` like a router would.
</details>

---

## Quick cheat sheet
```bash
docker network ls ; docker network inspect bridge
ip addr show docker0 ; bridge link ; bridge fdb show br docker0
docker exec C ip route ; docker exec C ip neigh
sudo iptables -t nat -S ; sudo conntrack -L
```
| Thing | Docker name | Networking concept |
|---|---|---|
| `docker0` | bridge | L2 switch + gateway IP |
| `vethXXX` | — | virtual cable |
| `172.17.0.1` | gateway | default gateway |
| MASQUERADE rule | — | SNAT, like your home router |
