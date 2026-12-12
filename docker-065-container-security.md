# Container Security Fundamentals — [Docker] 065

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Users, Groups & Permissions](docker-020-managing-users-groups-permissions.md) · [Namespaces](docker-053-namespaces-build-a-container-by-hand.md) · [cgroups](docker-054-cgroups-resource-limits.md) · [Port Publishing](docker-057-port-publishing-under-the-hood.md)
- **Previous:** [PID 1, Signals, Restart, Healthchecks & Logs](docker-064-pid1-signals-restart-healthcheck-logs.md)

---

People say "it's in a container, so it's safe". Let's check that claim with fundamentals. A container is **a normal process on a shared kernel** ([053](docker-053-namespaces-build-a-container-by-hand.md)). A VM has its own kernel. So the question is always: **if an attacker gets code execution inside my container, what can they reach?** Each section below removes one thing they could reach.

## 1. Root in the container is (by default) root on the host
```bash
docker run --rm alpine id                 # uid=0(root)
```
Without user namespaces, **UID 0 inside = UID 0 outside**. The kernel sees the same number. Namespaces and the other limits below stop that root from doing much, but if there's a kernel bug or a misconfiguration (a dangerous mount, `--privileged`), a container root becomes a host root.

**Fix 1: don't run as root.**
```dockerfile
RUN adduser -D -u 10001 app      # (alpine)  or: useradd -r -u 10001 app
USER 10001
```
```bash
docker run --user 10001:10001 IMG        # override at runtime
```
A non-root user can't bind ports below 1024 by default, so listen on 3000/8080 and publish `-p 80:3000` ([057](docker-057-port-publishing-under-the-hood.md)).

**Fix 2: user namespaces.** Map container root to an unprivileged host UID:
- `dockerd --userns-remap=default`: root inside = e.g. UID 100000 outside.
- Or run the whole daemon **rootless** (`dockerd-rootless-setuptool.sh install`). Then even the daemon isn't root.

## 2. Capabilities: root's power, cut into pieces
Since Linux 2.2, "root power" is split into ~40 **capabilities**: `CAP_NET_BIND_SERVICE` (bind <1024), `CAP_CHOWN`, `CAP_NET_ADMIN` (change interfaces/routes/iptables), `CAP_SYS_ADMIN` (mount and much more: "the new root"), `CAP_SYS_PTRACE`... Docker gives containers only a **small default set** and drops dangerous ones like `NET_ADMIN` and `SYS_ADMIN`. That's why `ip addr add` fails inside a normal container even as root:
```bash
docker run --rm alpine ip link add dummy0 type dummy        # Operation not permitted
docker run --rm --cap-add NET_ADMIN alpine ip link add dummy0 type dummy   # works
```
**Best practice:** drop everything, add back only what's needed:
```bash
docker run --cap-drop ALL --cap-add NET_BIND_SERVICE nginx
```
Look at a process's capabilities: `grep Cap /proc/1/status` inside, then decode with `capsh --decode=<hex>`.

## 3. `--privileged`: turning all protection off
`--privileged` = **all** capabilities + **all** host devices (`/dev/sda`...) + no seccomp/AppArmor confinement. From a privileged container you can mount the host's disk and own the host. Use it only for special system tools, never for apps. If a tutorial says "just add --privileged", ask which single capability it really needs.

## 4. The Docker socket = root on the host
```bash
docker run -v /var/run/docker.sock:/var/run/docker.sock ...   # ⚠
```
Whoever can talk to `docker.sock` can run `docker run -v /:/host --privileged ...` and own the machine. Likewise, adding a user to the `docker` **group** is effectively giving them root ([020](docker-020-managing-users-groups-permissions.md)). Mount the socket only into containers you trust completely (CI runners, Traefik), ideally read-only through a filtering proxy.

## 5. Seccomp, AppArmor/SELinux, no-new-privileges
- **seccomp**: a syscall filter. Docker's default profile blocks ~40+ dangerous system calls (like `kexec_load`, `mount` without the right capability, kernel keyring calls). Remember from [009](docker-009-what-is-kernel.md): **syscalls are the only door into the kernel**, so filtering them shrinks the attack surface directly.
- **AppArmor/SELinux**: mandatory access control profiles (`docker-default`) limit file paths and operations.
- `--security-opt no-new-privileges`: setuid binaries (like `sudo`, `passwd`) can't gain privileges inside.

## 6. Make the filesystem read-only
An attacker who can't write can't drop tools or modify your app:
```bash
docker run --read-only --tmpfs /tmp:size=16m go_server:2.0.0
```
Combined with a distroless image ([061](docker-061-multi-stage-builds-small-images.md)): no shell, no package manager, no writable disk. There's very little for an attacker to work with.

## 7. Secrets: never in the image
| ❌ Wrong | Why |
|---|---|
| `COPY .env .` / `COPY id_rsa .` | baked into a layer forever (even if deleted later: [055](docker-055-image-layers-overlayfs.md)) |
| `ARG TOKEN` / `ENV PASSWORD=` | visible in `docker history` / `docker inspect` |
| secret in a public registry image | anyone can pull and extract the layers |

✅ Build-time secrets with BuildKit, mounted only during that `RUN` and never stored in a layer:
```dockerfile
RUN --mount=type=secret,id=netrc,target=/root/.netrc go mod download
```
```bash
docker build --secret id=netrc,src=$HOME/.netrc .
```
✅ Runtime: env vars from a file not in git (`--env-file`), mounted secret files (Compose `secrets:` → `/run/secrets/name`), or a secret manager (Vault, AWS Secrets Manager).

## 8. Supply chain: trust what you run
- Use **official / verified** base images, pinned by version or digest ([062](docker-062-registries-tags-digests.md)).
- **Scan** images for known CVEs: `docker scout cves IMG`, `trivy image IMG`, `grype IMG`.
- Rebuild regularly so base-image security patches land.
- Sign and verify images (`cosign`, Docker Content Trust) in serious pipelines.

## 9. Network exposure
Recap from [057](docker-057-port-publishing-under-the-hood.md) and [058](docker-058-user-defined-networks-docker-dns.md): publish only what must be public, bind internal services to `127.0.0.1`, put databases on `--internal` networks, and remember Docker's iptables rules can bypass `ufw`.

## The hardened `docker run`
```bash
docker run -d --name api \
  --user 10001:10001 \
  --read-only --tmpfs /tmp:size=16m \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --memory 256m --cpus 0.5 --pids-limit 100 \
  --network backnet \
  -p 127.0.0.1:8080:3000 \
  ghcr.io/habib/go_server:2.0.0
```

## Check yourself
<details markdown="1"><summary>1. Why is adding a developer to the `docker` group a security decision?</summary>

Access to the docker socket lets them start a privileged container that mounts the host's root filesystem. That's effectively root.
</details>

<details markdown="1"><summary>2. You `RUN rm /app/.env` after `COPY . .`. Is the secret gone from the image?</summary>

No. It's still in the COPY layer, and the later layer only adds a whiteout. Exclude it with `.dockerignore` and rotate the secret.
</details>

<details markdown="1"><summary>3. Container root can't run `ip link add`. Why not, if it's root?</summary>

Docker's default capability set doesn't include CAP_NET_ADMIN. Capabilities, not UID 0, decide what's allowed.
</details>

---

## Quick cheat sheet
```
USER non-root · --cap-drop ALL (+ what's needed) · --read-only + tmpfs
--security-opt no-new-privileges · no --privileged · no docker.sock mounts
secrets via BuildKit --mount=type=secret / runtime files, never ARG/ENV/COPY
scan: docker scout cves | trivy image · pin base images · rootless / userns-remap
```
