# TLS (and SSL) — [Docker] 036

- **Video:** [[Docker] 036 - TLS](https://www.youtube.com/watch?v=r5vWoW13urQ)
- **Channel:** Go With Habib · **Length:** 1:03:19 · **Playlist position:** #37
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [DNS](docker-035-dns.md)

---

## 0. Disclaimer ([0:12](https://www.youtube.com/watch?v=r5vWoW13urQ&t=12s))
- The instructor **simplifies** on purpose, so the real protocol has more detail. The goal is to *visualize* TLS instead of treating it as "buy a certificate, paste a few commands" ([1:51](https://www.youtube.com/watch?v=r5vWoW13urQ&t=111s)).

## 1. Names ([2:40](https://www.youtube.com/watch?v=r5vWoW13urQ&t=160s))
| Acronym | Expansion |
|---|---|
| **SSL** | Secure Sockets Layer |
| **TLS** | Transport Layer Security |
| **HTTPS** | HTTP **S**ecure = HTTP over TLS |

- **Layer** = one level, like storeys in a building or saris stacked into a *kantha* quilt. "Transport layer" = **L4** of OSI. TLS secures the data that flows over the **TCP** connection between client and server ([4:19](https://www.youtube.com/watch?v=r5vWoW13urQ&t=259s)).

## 2. What "security in transit" means ([5:59](https://www.youtube.com/watch?v=r5vWoW13urQ&t=359s))
🏦 Moving ৳10 crore from the central bank to an ATM:
1. **Escort**: police cars in front and behind.
2. **Disguise**: send someone dressed as a beggar carrying a "garbage sack". Nobody suspects the money.

TLS is the disguise. `hello` becomes `x1toPQ`. A hacker in the middle sees gibberish, but client and server can convert it back ([9:17](https://www.youtube.com/watch?v=r5vWoW13urQ&t=557s)).

🍔 **Why it matters** ([14:59](https://www.youtube.com/watch?v=r5vWoW13urQ&t=899s)): you pay ৳50 for food from your phone → your router → the Foodpanda server. A hacker connected to your router could read the card number if it went in plain text, and empty your ৳10 lakh balance. The browser's 🔒 "Connection is secure" means passwords and card numbers are private.

## 3. Versions ([10:06](https://www.youtube.com/watch?v=r5vWoW13urQ&t=606s))
| Version | Status |
|---|---|
| SSL 1.0 | never released |
| SSL 2.0 | broken, insecure |
| SSL 3.0 | broken (**POODLE** attack) |
| TLS 1.0 (1999) | deprecated (an improved SSL 3.0) |
| TLS 1.1 (2006) | deprecated |
| **TLS 1.2** (2008) | widely used ✅ |
| **TLS 1.3** (2018) | modern ✅ |

> **Never use SSL.** People still *say* "SSL certificate", but every secure connection today is TLS 1.2 or 1.3.

## 4. The full HTTPS flow ([17:25](https://www.youtube.com/watch?v=r5vWoW13urQ&t=1045s))
The browser parses `https://google.com`, sees the **`s`**, and knows it must set up security first.

0. **DNS resolution** → IP (previous class).
1. **TCP 3-way handshake** (SYN, SYN+ACK, ACK). This builds the "road" ([22:30](https://www.youtube.com/watch?v=r5vWoW13urQ&t=1350s)).
2. **TLS handshake** over that road:

| Step | Who | What is sent | Visible to a sniffer? |
|---|---|---|---|
| ① **ClientHello** | client → server | **client random** (e.g. 37), **supported TLS versions**, **cipher suites** (the list of encryption algorithms it knows) | yes |
| ② **ServerHello** | server → client | **server random** (e.g. 47), **chosen TLS version** (e.g. 1.2), **chosen cipher suite**, **certificate** (contains the **public key**) | yes |
| ③ Validate | client (browser) | Is the cert signed by a **trusted CA**? **Not expired**? Does the **domain match**? (A cert issued for google.com can't be used by microsoft.com.) | — |
| ④ Pre-master secret | client | generate a random **pre-master secret** | — |
| ⑤ Send it | client → server | the pre-master secret **encrypted with the server's public key** | ciphertext only |
| ⑥ Decrypt | server | decrypt it with its **private key**. Now only the client and server know the secret | — |
| ⑦ Session keys | both, independently | **client random + server random + pre-master secret → session keys** | — |
| ⑧ Finished | client → server | "Finished" | — |
| ⑨ Finished | server → client | "Finished". **Handshake done** | — |

3. **Encrypted HTTP**: normal HTTP (1.1, 2, ...), but every message is encrypted with the session keys ([50:04](https://www.youtube.com/watch?v=r5vWoW13urQ&t=3004s)).

```
Client                                         Server
  │──────── TCP SYN / SYN-ACK / ACK ─────────────│
  │── ClientHello(rand_c, versions, ciphers) ───▶│
  │◀─ ServerHello(rand_s, ver, cipher, CERT+pub) │
  │   [verify CA / expiry / domain]              │
  │── Enc_pub(pre-master secret) ───────────────▶│  [decrypt with private key]
  │  both: keys = KDF(pre-master, rand_c, rand_s)│
  │── Finished ─────────────────────────────────▶│
  │◀─────────────────────────────────── Finished │
  │══ HTTP data encrypted with session keys ═════│
```

### Public vs private key ([37:34](https://www.youtube.com/watch?v=r5vWoW13urQ&t=2254s))
- Encrypt with the **public** key → only the **private** key can decrypt. The public key **can't** decrypt what it encrypted.
- The server sends the public key to everyone and **never** reveals the private key. Losing the private key = everything is compromised.
- Asymmetric crypto is **slow and costly**, so it's used **only** to share the pre-master secret. Bulk data then uses fast **symmetric** session keys ([40:47](https://www.youtube.com/watch?v=r5vWoW13urQ&t=2447s)).

### Session keys ([44:14](https://www.youtube.com/watch?v=r5vWoW13urQ&t=2654s))
| Client calls it | Server calls it | Used for |
|---|---|---|
| **client write key** | **client read key** | client → server data |
| **server read key** | **server write key** | server → client data |
- Four names, but only **two unique keys**: same values, named from each side's point of view.

## 5. Weak spot and how TLS evolved ([52:33](https://www.youtube.com/watch?v=r5vWoW13urQ&t=3153s))
- If the server's **private key leaks**, an attacker who recorded traffic can decrypt the pre-master secrets and therefore **all** the sessions.
- Better: a method where client and server **derive the same secret without ever sending it**. The instructor forgot the name; it is **(Elliptic-Curve) Diffie–Hellman (ECDHE)**, which gives **forward secrecy**.

> **Corrections and additions:**
> - The **CA does not hand you a private key.** You generate the key pair yourself, send a **CSR** (certificate signing request), and the CA **signs** a certificate that contains your **public key** and domain. The private key never leaves your server. (Let's Encrypt, DigiCert, GlobalSign and GoDaddy are CAs; browsers and OSes ship a trusted root-CA list.)
> - The flow above is the **TLS 1.2 RSA key exchange**. **TLS 1.3 removed RSA key exchange** and always uses ephemeral (EC)DHE, with a **1-RTT** handshake (0-RTT on resumption). The certificate is then used only to **sign** and prove identity.
> - The session-key derivation also produces MAC keys/IVs. In TLS 1.3 it uses HKDF.
> - The instructor says at the end that "DNS and TLS are not protocols". In fact **both are protocols**: DNS is an application-layer protocol (UDP/TCP 53), and TLS is a protocol (RFC 8446) that sits between TCP and HTTP.

## 6. Wrap-up of the series so far ([1:00:48](https://www.youtube.com/watch?v=r5vWoW13urQ&t=3648s))
- Covered: OSI → TCP → UDP → HTTP (1.0/1.1/2) → DNS → TLS/HTTPS.
- A real `https://facebook.com` visit = **DNS (UDP)** → **TCP handshake** → **TLS handshake** → **encrypted HTTP**.
- Next: connecting the dots in networking (IP, data link, ...). Keep writing blogs.

---

## Quick cheat sheet
| Term | Meaning |
|---|---|
| ClientHello | client random + versions + cipher suites |
| ServerHello | server random + chosen version + chosen cipher + certificate |
| Certificate | public key + domain + CA signature + expiry |
| Pre-master secret | client-made, sent encrypted with the server's public key (TLS 1.2 RSA) |
| Session keys | derived from both randoms + pre-master secret; symmetric |
| Forward secrecy | ECDHE: the secret is never transmitted (TLS 1.3 default) |

```bash
openssl s_client -connect google.com:443 -servername google.com   # watch a handshake
curl -vI https://google.com                                       # TLS version & cipher in verbose output
```
