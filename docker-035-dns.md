# DNS (Domain Name System) — [Docker] 035

- **Video:** [[Docker] 035 - DNS](https://www.youtube.com/watch?v=_Zi55Gf9xxw)
- **Channel:** Go With Habib · **Length:** 1:02:19 · **Playlist position:** #36
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [HTTP/2](docker-034-http-2-in-details.md)

---

## 0. Why DNS before TLS? ([0:12](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=12s))
- The plan was TLS/SSL, but TLS doesn't make sense until you understand DNS, so DNS comes first.

## 1. Anatomy of a URL ([1:02](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=62s))
**URL** = **Uniform Resource Locator** (the instructor forgot the expansion on camera).

```
https://  blog . gowithhabib . com
└─┬──┘    └┬─┘   └────┬────┘   └┬┘
scheme/   sub-     domain       TLD (top-level domain)
protocol  domain   (second-level)
```
| Part | Example | Meaning |
|---|---|---|
| Scheme / protocol | `http`, `https` | how to talk to the server |
| TLD | `.com`, `.org`, `.gov`, `.bd`, `.uk`, `.shop` ... | the top of the name hierarchy |
| Domain | `google`, `linkedin`, `gowithhabib` | the name you buy |
| Subdomain | `blog.`, `engineering.` | a *child* of your domain. Like district → sub-district, one domain can carry many subdomains (and many sites) |

- Browsers add `https://` automatically if you leave it out.
- You buy domains from registrars (GoDaddy, AWS **Route 53**, ...). Only names nobody has taken can be bought ([15:11](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=911s)).

## 2. What a domain really is ([5:58](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=358s))
- **Humans remember text; machines work with numbers.** A street address ("House 32, Pragati Sarani, Gulshan, Dhaka-1212") is for humans.
- Every computer on a network has a numeric address, its **IP address** (e.g. `142.250.183.206`).
- Scenario ([8:27](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=507s)): your code runs on `localhost:3000`. Deploy it to an AWS machine, and others reach it at `http://142.250.183.206:3000`.
- **Server** = whichever computer runs the server code and answers requests. Run Facebook's code on your laptop and your laptop is the server ([11:52](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=712s)).
- Nobody can remember IPs, so we map a **name → IP**. **That name is the domain.** The browser looks up the IP for `facebook.com` and connects to that IP.

## 3. "Domain Name System": why "system" and what "resolution" means ([22:33](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=1353s))
- A **system** = many components that take input and together produce an output (open vs closed systems were covered in the TCP class).
- Turning a name into an IP needs conversations with **several components** (servers), hence "system".
- **Resolve** (verb) = to sort out or settle. **Resolution** (noun) = the process. So we talk about "DNS **resolution**": domain → IP ([24:12](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=1452s)).

## 4. Full DNS resolution flow ([26:40](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=1600s))
You type `facebook.com` and press Enter:

1. **Browser cache**: does the browser already have the IP (cached for some TTL, e.g. an hour)? If yes, connect directly.
2. **OS cache**: otherwise, ask the operating system. (The instructor corrects himself at [49:18](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=2958s): it's the **OS**, not the browser, that queries the resolver next.)
3. **DNS resolver**: the OS asks the **recursive resolver**, usually your **ISP's** server (in Bangladesh: Link3, Dot Internet, Amber IT...). It checks **its own cache**.
4. On a miss, the resolver asks a **root name server**: "who handles **`.com`**?" → the root returns the IP of the **TLD name server** for `.com`.
5. The resolver asks the **`.com` TLD name server**: "who handles **`facebook.com`**?" → it returns the IP of Facebook's **authoritative name server**.
6. The resolver asks the **authoritative name server**: "what is the IP of `facebook.com`?" → it returns the **actual IP**.
7. The resolver **caches** the answer → returns it to the OS → the OS **caches** it → the browser **caches** it.
8. The browser now opens a **TCP connection** to that IP and sends the HTTP request. **This is where the 7-layer journey we studied actually begins.**

```
Browser ─(cache?)─▶ OS ─(cache?)─▶ Recursive resolver (ISP) ─(cache?)
                                          │
              ┌───────────────────────────┼───────────────────────────┐
              ▼                           ▼                           ▼
       Root name server  ──▶   .com TLD name server   ──▶   Authoritative NS (facebook.com)
       "ask .com TLD at X"     "ask facebook NS at Y"        "facebook.com = 157.240.x.x"
                                          │
     IP ◀── browser cache ◀── OS cache ◀── resolver cache
     then: TCP handshake → HTTP request → server
```

- **Why the hierarchy?** Billions of domains, with new ones every day. No single machine could store or sync them all, so the work is **split by level** ([38:24](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=2304s)).

## 5. Why DNS feels instant ([56:15](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=3375s))
1. **Caching everywhere**: browser, OS, resolver. One ISP resolver serves maybe 200,000 users; once one of them looks up `facebook.com`, everyone else gets the cached answer. Clearing the browser cache (Settings → Delete browsing data) still leaves the OS and resolver caches.
2. **DNS uses UDP**: no handshake and no connection, just a request and a reply. If a packet is lost, the client simply asks again after a timeout.

> **Corrections:**
> - The **UDP header is 8 bytes** (source port, dest port, length, checksum, 2 bytes each). The instructor first says 8 and then "corrects" to 16, but **8 is right**. The TCP header is 20–60 bytes.
> - DNS uses **port 53**. It falls back to **TCP** for large responses (and zone transfers), and modern variants exist: DoT (DNS over TLS) and DoH (DNS over HTTPS).
> - The resolver doesn't have to be your ISP's. You can use public ones: `8.8.8.8` (Google), `1.1.1.1` (Cloudflare).
> - There are **13 root server identities** (`a`–`m.root-servers.net`), served by hundreds of anycast instances worldwide.

## 6. Rant: why the core matters ([1:00:23](https://www.youtube.com/watch?v=_Zi55Gf9xxw&t=3623s))
- If you don't know DNS, how would you debug "my request is slow"? (DNS can be the culprit.)
- Official Docker and Kubernetes docs feel hard not because of English, but because you're missing the CS foundations. A 10-storey building collapses without the lower floors.
- Revise repeatedly; everyone forgets. You get paid for what's hard and what few people know.

---

## Quick cheat sheet
| Term | Meaning |
|---|---|
| URL | scheme + subdomain + domain + TLD (+ path) |
| Domain | human-readable name mapped to an IP |
| DNS resolution | name → IP |
| Recursive resolver | does the legwork (ISP / 8.8.8.8 / 1.1.1.1); caches |
| Root NS | points to the TLD NS |
| TLD NS (`.com`) | points to the domain's authoritative NS |
| Authoritative NS | holds the real records (A/AAAA...) |
| Transport | UDP/53 (TCP for big replies) |

```bash
dig facebook.com           # query via your resolver
dig +trace facebook.com    # walk root → TLD → authoritative yourself
nslookup facebook.com
cat /etc/resolv.conf       # which resolver your OS uses
```
