# Port Publishing (`-p`) Under the Hood, plus host & none Networks — [Docker] 057

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Loopback](docker-051-loopback-interface-localhost.md) · [NAT & Port Forwarding](docker-052-external-networking-nat.md) · [Docker Bridge](docker-056-docker-bridge-network-under-the-hood.md)
- **Previous:** [Docker Bridge Network Under the Hood](docker-056-docker-bridge-network-under-the-hood.md)

---

Containers can go **out** (masquerade, [056](docker-056-docker-bridge-network-under-the-hood.md)). But your friend can't come **in**: `172.17.0.2` is a private IP that only exists inside your host. Same problem as your laptop behind the home router, same solution: **port forwarding (DNAT)**. In Docker it's called **publishing a port**.

## 1. The scenario
```bash
docker run -d --name api -p 8080:3000 go_server:1.0.0
#                          ^^^^ ^^^^
#                     host port : container port
```
Your Go server listens on `0.0.0.0:3000` **inside** the container (if it listens on `127.0.0.1`, see [051](docker-051-loopback-interface-localhost.md): it won't work!). Your friend opens `http://192.168.1.10:8080/hello`.

## 2. Packet walk: friend → container
```
friend 192.168.1.20:55000 ──► host eth0 192.168.1.10:8080
        iptables nat PREROUTING → DOCKER chain:
        DNAT  dst 192.168.1.10:8080  →  172.17.0.2:3000   (remembered in conntrack)
host routing: 172.17.0.2 → dev docker0 → ARP → veth → container eth0
container: dst 172.17.0.2:3000 ✔ → socket on 0.0.0.0:3000 → Go server
reply: src 172.17.0.2:3000 → conntrack reverses → src 192.168.1.10:8080 → friend
```
See the rules:
```bash
sudo iptables -t nat -S DOCKER
# -A DOCKER ! -i docker0 -p tcp -m tcp --dport 8080 -j DNAT --to-destination 172.17.0.2:3000
sudo iptables -S DOCKER          # filter table: ACCEPT tcp to 172.17.0.2 port 3000
docker port api                  # 3000/tcp -> 0.0.0.0:8080
```
Line by line: "TCP packets for port 8080 that did **not** come from docker0 → change the destination to 172.17.0.2:3000". That's the home router's port-forward rule from [052](docker-052-external-networking-nat.md), written in iptables.

> Recent Docker Engine releases can use **nftables** instead of iptables, and iptables itself is often the `iptables-nft` front end. The rule names differ, but the concept (DNAT + conntrack) is identical.

### What about `curl localhost:8080` on the host itself?
A packet from the host to `127.0.0.1` goes through `lo` ([051](docker-051-loopback-interface-localhost.md)), and PREROUTING doesn't see locally generated packets. Docker handles this with an **OUTPUT** chain DNAT rule and/or a small userspace forwarder, **`docker-proxy`** (`ps aux | grep docker-proxy`), which accepts on the host port and copies bytes to the container. Either way it works. Now you know why that process exists.

## 3. `-p` variants: choose WHO can reach it
| Flag | Binds host | Reachable from |
|---|---|---|
| `-p 8080:3000` | `0.0.0.0:8080` (+ `[::]`) | **everyone** who can reach the host |
| `-p 127.0.0.1:8080:3000` | loopback only | **only this host** (great for databases on dev machines) |
| `-p 192.168.1.10:8080:3000` | one NIC | only via that interface |
| `-p 3000` | random host port | `docker port` tells you which |
| `-p 8080:3000/udp` | UDP | UDP clients |
| `-P` | random ports for every `EXPOSE`d port | — |

> **⚠ Security gotcha:** Docker's rules are evaluated **before** many host firewall front ends (e.g. `ufw` on Ubuntu). So `-p 5432:5432` can expose your database to the internet **even if ufw says the port is closed**. Publish internal services on `127.0.0.1`, or don't publish them at all and connect containers through a network ([058](docker-058-user-defined-networks-docker-dns.md)).

**`EXPOSE 3000` in a Dockerfile publishes nothing.** It's documentation plus a hint for `-P`. Only `-p` creates the DNAT rule.

## 4. `--network host`: no isolation for networking
```bash
docker run -d --network host nginx      # nginx binds directly on the host's :80
```
- The container **doesn't get its own network namespace**. It uses the host's NICs, IPs, ports, routing table and `lo`.
- No veth, no bridge, no NAT. Fastest, simplest. `-p` is ignored.
- Port conflicts are back (two containers can't both use :80), and there's less isolation.
- Use it for network tools, high-performance proxies, or when NAT gets in the way. On Docker Desktop (macOS/Windows), "host" means the **Linux VM's** network, not your Mac's.

## 5. `--network none`: just `lo`
```bash
docker run --rm --network none alpine ip addr     # only lo
```
A new network namespace with nothing in it, like `ip netns add` in [053](docker-053-namespaces-build-a-container-by-hand.md). Perfect for batch jobs that must not touch the network (processing untrusted files, for example).

## 6. Joining another container's network: `--network container:X`
```bash
docker run -d --name web nginx
docker run --rm -it --network container:web nicolaka/netshoot   # same netns as web
# inside: curl localhost:80 → nginx!  (shared lo, shared eth0, shared IP)
```
Two containers, **one** network namespace: they talk via `localhost`. This is exactly how a **Kubernetes Pod** works (all containers in a pod share one network namespace) and how debugging "sidecars" attach ([066](docker-066-debugging-containers.md)).

## Check yourself
<details markdown="1"><summary>1. You run `-p 5432:5432 postgres` on a cloud VM with the cloud firewall open. Who can reach your database?</summary>

The whole internet. The port is bound on 0.0.0.0 and Docker's rules bypass tools like ufw. Use `-p 127.0.0.1:5432:5432`, or keep the database on an internal network.
</details>

<details markdown="1"><summary>2. Does `EXPOSE 80` make the container reachable from outside?</summary>

No. It's metadata. Publishing needs `-p` (or `-P`).
</details>

<details markdown="1"><summary>3. With `--network host`, the app binds 127.0.0.1:3000. Can your friend on Wi-Fi reach it?</summary>

No. It's the host's real loopback, so only that machine can reach it. Bind to 0.0.0.0.
</details>

---

## Quick cheat sheet
```bash
docker run -p [HOST_IP:]HOST_PORT:CONTAINER_PORT[/udp] IMAGE
docker port CONTAINER
sudo iptables -t nat -S DOCKER          # the DNAT rules
docker run --network host|none|container:NAME|MYNET ...
```
