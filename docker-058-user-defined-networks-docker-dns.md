# User-Defined Networks & Docker's Built-in DNS — [Docker] 058

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [DNS](docker-035-dns.md) · [Docker Bridge](docker-056-docker-bridge-network-under-the-hood.md) · [Port Publishing](docker-057-port-publishing-under-the-hood.md)
- **Previous:** [Port Publishing Under the Hood](docker-057-port-publishing-under-the-hood.md)

---

Real apps are never one container. Your Go API needs **Postgres** and **Redis**. On the default bridge, the API must use the DB's IP (`172.17.0.3`), and after a restart the DB might be `172.17.0.5`. Hard-coding IPs is like phoning people by their seat number in a cinema. We need **names**, and names mean **DNS** ([035](docker-035-dns.md)). Docker gives you a DNS server for free, but only on **user-defined networks**.

## 1. Create a network
```bash
docker network create appnet
docker network inspect appnet      # Subnet 172.18.0.0/16, Gateway 172.18.0.1
ip -br link | grep br-             # br-3f2a9c...: a NEW bridge (virtual switch) on the host
```
A user-defined bridge network is **another switch**, exactly like `docker0` ([056](docker-056-docker-bridge-network-under-the-hood.md)), with its own subnet. Two switches = **two separate LANs**.

## 2. Names that just work
```bash
docker run -d --name db    --network appnet -e POSTGRES_PASSWORD=secret postgres:16
docker run -d --name cache --network appnet redis:7
docker run --rm -it --network appnet alpine sh
/ # ping db            # PING db (172.18.0.2) ✔
/ # nslookup cache     # Address: 172.18.0.3
/ # cat /etc/resolv.conf
nameserver 127.0.0.11  # ← Docker's embedded DNS server
```

### How does `ping db` resolve? No magic, step by step
1. The app calls the resolver. `/etc/resolv.conf` says: ask **`127.0.0.11`**.
2. `127.0.0.11` is in `127.0.0.0/8`, so it goes to the container's own **loopback** ([051](docker-051-loopback-interface-localhost.md)). Docker installed iptables rules **inside the container's network namespace** that redirect port 53 on `127.0.0.11` to a DNS server run by **`dockerd`**.
3. `dockerd` knows every container on `appnet` and its IP → answers `db → 172.18.0.2`.
4. Unknown names (`google.com`) are **forwarded** to the host's upstream DNS servers.
5. Now the app has an IP → routing → ARP → bridge, exactly as in [056](docker-056-docker-bridge-network-under-the-hood.md).

```bash
docker exec <ctr> iptables -t nat -S   # (if the image has iptables) DNAT rules for 127.0.0.11:53
```
Also resolvable: **network aliases** (`--network-alias api`) and the **service name** in Compose ([063](docker-063-docker-compose.md)). If several containers share an alias, DNS returns all of them, giving you simple round-robin.

## 3. Isolation between networks
```
  appnet (br-aaa) 172.18.0.0/16           othernet (br-bbb) 172.19.0.0/16
  ┌─────┐ ┌──────┐ ┌─────┐                ┌─────┐
  │ api │ │  db  │ │cache│                │ x   │
  └─────┘ └──────┘ └─────┘                └─────┘
```
- `x` can't reach `db`: no route between the two bridges, and Docker installs iptables rules that **drop** traffic between different bridge networks. Different LANs, and the router refuses to connect them.
- A container can join **several** networks, which gives it one `eth` per network (multiple NICs: remember [047](docker-047-multiple-nics-in-a-single-computer.md)!):

```bash
docker network create frontnet
docker network create backnet --internal      # --internal: no route to the internet at all
docker run -d --name api --network frontnet -p 8080:3000 go_server
docker network connect backnet api            # api now has eth0 (frontnet) + eth1 (backnet)
docker run -d --name db --network backnet postgres:16
docker exec api ip route                      # 2 connected routes + one default → choose NIC by LPM (050)!
```
Classic secure layout: the proxy/API sits on the public-facing network, and the DB only on an `--internal` network. The DB can't be reached from outside and can't call out either.

## 4. Network drivers at a glance
| Driver | What it is | Use |
|---|---|---|
| `bridge` (default) | virtual switch on one host + NAT | 95% of single-host setups |
| `host` | no network isolation ([057](docker-057-port-publishing-under-the-hood.md)) | performance, network tools |
| `none` | only `lo` | isolated batch jobs |
| `overlay` | one virtual LAN across **many hosts** (VXLAN) | Swarm ([067](docker-067-beyond-one-host-orchestration.md)) |
| `macvlan` / `ipvlan` | container gets an IP **on your real LAN**, like a physical machine | legacy apps, appliances needing a LAN IP |

## 5. Default bridge vs user-defined bridge
| | `docker0` (default) | user-defined |
|---|---|---|
| DNS by container name | ✗ | ✔ (127.0.0.11) |
| Isolation from unrelated containers | ✗ everyone joins | ✔ only who you attach |
| Attach/detach live | ✗ | ✔ `docker network connect/disconnect` |
| Configurable subnet/gateway | daemon-wide only | ✔ per network (`--subnet 10.10.0.0/24`) |

**Rule:** never rely on the default bridge for real apps. Create a network (Compose does this automatically).

## Check yourself
<details markdown="1"><summary>1. Why does `ping db` fail on the default bridge but work on `appnet`?</summary>

Docker's embedded DNS (127.0.0.11) is only provided on user-defined networks.
</details>

<details markdown="1"><summary>2. A container connected to two networks wants to reach 8.8.8.8. Which interface does it use?</summary>

The one its default route points to. That's the same routing-table and longest-prefix-match decision as in 049 and 050.
</details>

<details markdown="1"><summary>3. What does `--internal` do?</summary>

It creates the network without a route or NAT to the outside. Containers on it can talk to each other but not to the internet.
</details>

---

## Quick cheat sheet
```bash
docker network create [--subnet 10.10.0.0/24] [--internal] NAME
docker network ls | inspect NAME | rm NAME | prune
docker run --network NAME --name X [--network-alias A] IMAGE
docker network connect|disconnect NAME CONTAINER
docker exec C cat /etc/resolv.conf     # nameserver 127.0.0.11
```
