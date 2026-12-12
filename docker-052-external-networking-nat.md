# External Networking: Routers, NAT & Port Forwarding — [Docker] 052

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [IP](docker-037-internet-protocol-ip.md) · [Hub, Switch, Router](docker-045-hub-switch-router.md) · [Routing Table](docker-049-routing-table.md)
- **Previous:** [Loopback Interface & localhost](docker-051-loopback-interface-localhost.md)

---

So far we sent data **inside** our network: ARP, switch, done. In [049](docker-049-routing-table.md) we stopped at the moment the packet for `8.8.8.8` reached the **router**. "What the router does next, next class." This is that class. After this, **networking is finished** and we go to Docker networking. And Docker networking is exactly this chapter, done inside one Linux machine. So pay attention!

## 1. Problem 1: private IPs can't live on the internet
Your laptop's IP is `192.168.1.10`. Your neighbour's laptop is *also* `192.168.1.10`. Millions of laptops are `192.168.1.10`. How can Google reply to "192.168.1.10"? It can't.

These ranges are **private** (RFC 1918). Internet routers **drop** them:

| Range | CIDR | Typical use |
|---|---|---|
| `10.0.0.0 – 10.255.255.255` | `10.0.0.0/8` | offices, clouds (AWS VPCs) |
| `172.16.0.0 – 172.31.255.255` | `172.16.0.0/12` | **Docker** (`172.17.0.0/16`!) |
| `192.168.0.0 – 192.168.255.255` | `192.168.0.0/16` | home routers |

Only the router's **WAN interface** has a **public IP** given by your ISP, say `203.0.113.7` (in [045](docker-045-hub-switch-router.md) we said "WAN gets an IP when connected"). The whole house shares that one IP. How? **NAT**.

## 2. NAT: Network Address Translation
The router **rewrites** the packet's source address on the way out and **remembers** it in a table, so it can reverse the rewrite on the way back.

### Going out: laptop → 8.8.8.8:53 (a DNS query, UDP)
```
 Laptop 192.168.1.10                Router                       Google DNS 8.8.8.8
   src 192.168.1.10:51561   ─►   LAN 192.168.1.1 | WAN 203.0.113.7
   dst 8.8.8.8:53                  rewrite src → 203.0.113.7:40001     ─►  src 203.0.113.7:40001
                                    remember in NAT table                   dst 8.8.8.8:53
```
**NAT (conntrack) table** inside the router:

| Inside (private) | Outside (public) | Remote | Proto |
|---|---|---|---|
| `192.168.1.10:51561` | `203.0.113.7:40001` | `8.8.8.8:53` | UDP |
| `192.168.1.11:60222` | `203.0.113.7:40002` | `142.250.1.1:443` | TCP |

### Coming back: 8.8.8.8 → 203.0.113.7:40001
The router looks up `40001` in the table → "that's `192.168.1.10:51561`" → rewrites the **destination** → sends it into the LAN (ARP for `.10`, switch, done: you know this part!).

- Because it changes the source address **and port**, the exact name is **PAT / NAPT** (port address translation), also called **"masquerade"** (Linux's word, remember it for Docker).
- Notice: the outside world **can't start** a connection to you. There's no row in the table for an unknown incoming packet → dropped. That's an accidental firewall.

## 3. Hop by hop: what changes and what stays
Your packet to Google passes through many routers: home router → ISP → ... → Google. At **every** hop:

| Field | Changes per hop? | Why |
|---|---|---|
| **MAC src/dst (L2)** | **Yes, every hop** | L2 is only for "this link": the sender puts the **next router's MAC** as destination (ARP for the gateway, [049](docker-049-routing-table.md)) |
| **IP src/dst (L3)** | **No** (except at NAT) | L3 is end-to-end: "from my house to Google" |
| **TTL** | −1 each hop | at 0 the packet is dropped (stops loops); `traceroute` uses this |
| **Ports (L4)** | No (except at NAT) | routers don't even look at L4 normally |

So remember the golden rule: **MAC = next hop, IP = final destination.** Each router does the same thing your laptop did in [050](docker-050-how-os-choose-nic.md): look up the destination IP in its **routing table** (longest prefix match), pick an outgoing interface + next-hop router, ARP for its MAC, rewrite L2, send. Internet routers have huge tables learned through **BGP**, but the lookup is the same idea.

```bash
traceroute -n 8.8.8.8     # each line = one router (one hop), found by sending TTL=1,2,3...
```

## 4. Port forwarding: letting the outside in (DNAT)
You want your friend in another city to open your Go server on port 3000. They can only reach `203.0.113.7`. You add a rule in the router:

> **"Anything arriving on WAN port 8080 → send to `192.168.1.10:3000`."**

That rewrites the **destination** (DNAT = destination NAT):
```
friend → 203.0.113.7:8080   ──router DNAT──►   192.168.1.10:3000
reply  ← 203.0.113.7:8080   ◄─reverse via table─ 192.168.1.10:3000
```
| | SNAT / masquerade | DNAT / port forward |
|---|---|---|
| Rewrites | **source** | **destination** |
| Direction | inside → outside | outside → inside |
| Home router | automatic for everyone | you configure a rule |
| **Docker** | containers reaching the internet | `docker run -p 8080:3000` |

Yes: **`-p 8080:3000` is port forwarding**, and your Linux host is the "router". Keep this table in your head for [057](docker-057-port-publishing-under-the-hood.md).

> Many ISPs put you behind a second NAT (**CGNAT**, `100.64.0.0/10`), so your router's "public" IP isn't really public and port forwarding won't work from outside. That's why people use cloud servers, tunnels or IPv6.

## 5. A Linux box can be a router too
Nothing magical is inside a router. It's a computer with ≥ 2 NICs, a routing table, forwarding enabled, and NAT rules. Linux does all of it:
```bash
sysctl net.ipv4.ip_forward                 # 1 = forward packets between NICs (router mode)
sudo iptables -t nat -A POSTROUTING -s 192.168.50.0/24 -o eth0 -j MASQUERADE   # SNAT
sudo iptables -t nat -A PREROUTING -i eth0 -p tcp --dport 8080 \
     -j DNAT --to-destination 192.168.50.10:3000                                # DNAT
sudo conntrack -L                           # the NAT table (package: conntrack)
```
Docker turns `ip_forward` on and writes rules **exactly like these** for you.

## 6. The full journey: networking wrap-up
You type `https://example.com/hello` on your laptop at home. Everything we learned, in order:

1. **DHCP** ([042](docker-042-dhcp-discover.md)–[044](docker-044-dhcp-request-acknowledge.md)) already gave the laptop IP `192.168.1.10/24`, gateway `192.168.1.1`, DNS server.
2. **DNS** ([035](docker-035-dns.md)): `example.com` → `93.184.215.14` (UDP 53, itself NATed out like §2).
3. **TCP** ([030](docker-030-tcp-in-details.md)): 3-way handshake to `93.184.215.14:443`, ephemeral source port.
4. **TLS** ([036](docker-036-tls.md)): handshake, session keys. Then **HTTP** ([032](docker-032-http-1.0-in-details.md)–[034](docker-034-http-2-in-details.md)) `GET /hello` is encrypted inside.
5. **Routing** ([049](docker-049-routing-table.md)/[050](docker-050-how-os-choose-nic.md)): `93.184.215.14` matches only `default` → via `192.168.1.1` dev `wlp2s0`.
6. **ARP** ([046](docker-046-networking-inside-a-network.md)): MAC of `192.168.1.1`. Frame: src = my MAC, dst = router MAC.
7. **Switch** ([045](docker-045-hub-switch-router.md)) inside the home router delivers the frame to the real router.
8. **NAT**: src `192.168.1.10:51561` → `203.0.113.7:40001`.
9. **Internet routers**: hop by hop, MAC rewritten each hop, IP unchanged, TTL−1.
10. Server replies → back to `203.0.113.7:40001` → reverse NAT → switch → laptop → TCP → TLS decrypt → browser shows "hello world".

If you can explain these 10 steps without looking, **you know networking better than most developers**. Now Docker networking will feel like "ah, same thing".

## Try it yourself
```bash
ip route | grep default          # your gateway
curl -s ifconfig.me ; echo       # your PUBLIC IP (the router's WAN, or CGNAT)
ip -br addr                      # your PRIVATE IP → different! That's NAT.
traceroute -n 1.1.1.1            # count the hops
```

## Check yourself
<details markdown="1"><summary>1. Between your laptop and Google, which addresses change at every router: MAC or IP?</summary>

MAC changes every hop, because it only addresses the next device on the link. IP stays the same end to end, except where NAT rewrites it.
</details>

<details markdown="1"><summary>2. Why can't someone on the internet open a connection to your laptop by default?</summary>

Your laptop has a private IP that isn't routable on the internet. The router has no NAT table entry for an unsolicited incoming packet, so it drops it unless you set up port forwarding (DNAT).
</details>

<details markdown="1"><summary>3. Which kind of NAT is `docker run -p 8080:80`?</summary>

DNAT (port forwarding): host:8080 → container:80.
</details>

---

## Quick cheat sheet
| Term | One line |
|---|---|
| Private IP | RFC 1918 ranges, not routable on the internet |
| SNAT / masquerade | rewrite **source** on the way out (many → one public IP) |
| DNAT / port forward | rewrite **destination** on the way in |
| conntrack / NAT table | remembers each translation to reverse it |
| Per hop | MAC changes, IP stays, TTL −1 |
| `ip_forward=1` | turns a Linux host into a router |
