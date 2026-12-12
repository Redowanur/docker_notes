# Volumes, Bind Mounts & tmpfs: Keeping Data Alive — [Docker] 059

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Managing Containers](docker-026-managing-containers.md) · [Namespaces (MNT)](docker-053-namespaces-build-a-container-by-hand.md) · [Image Layers & OverlayFS](docker-055-image-layers-overlayfs.md)
- **Previous:** [User-Defined Networks & Docker DNS](docker-058-user-defined-networks-docker-dns.md)

---

The instructor promised "volume mapping" after networking. Let's begin with a disaster so you **feel** why volumes exist.

## 1. The disaster
```bash
docker run -d --name db -e POSTGRES_PASSWORD=secret postgres:16
docker exec -it db psql -U postgres -c "create table users(name text); insert into users values('habib');"
docker rm -f db                                   # upgrade / mistake / server reboot cleanup...
docker run -d --name db -e POSTGRES_PASSWORD=secret postgres:16
docker exec -it db psql -U postgres -c "select * from users;"   # ERROR: relation "users" does not exist
```
All your users are gone. Why? From [055](docker-055-image-layers-overlayfs.md): every write goes into the container's **`upperdir`**, and `docker rm` deletes `upperdir`. **The container layer is temporary by design.** Containers should be disposable. Your data must not be.

So we need a directory that **lives outside the container's overlay** and gets **mounted into** it. The mount namespace ([053](docker-053-namespaces-build-a-container-by-hand.md)) lets us mount anything at any path inside the container. That's the entire idea.

```
container's view:   /                  ← overlay (image layers + upperdir)  → deleted with the container
                    └─ /var/lib/postgresql/data   ← MOUNT of a host directory → survives
```

## 2. Three kinds of mounts
| Type | Where the data really is | Managed by | Typical use |
|---|---|---|---|
| **Named volume** | `/var/lib/docker/volumes/<name>/_data` | Docker | **databases, app data** (production) |
| **Bind mount** | any host path you choose | you | **source code in development**, config files |
| **tmpfs** | host **RAM** only | kernel | secrets, scratch/cache that must never hit disk |

## 3. Named volumes
```bash
docker volume create pgdata
docker run -d --name db -e POSTGRES_PASSWORD=secret \
  -v pgdata:/var/lib/postgresql/data postgres:16
# ... create table, insert ...
docker rm -f db
docker run -d --name db -e POSTGRES_PASSWORD=secret \
  -v pgdata:/var/lib/postgresql/data postgres:16     # data is still there ✔
docker volume inspect pgdata          # "Mountpoint": "/var/lib/docker/volumes/pgdata/_data"
sudo ls /var/lib/docker/volumes/pgdata/_data          # the real Postgres files, on the host
```
Facts:
- `-v pgdata:/path`: if `pgdata` doesn't exist, Docker **creates** it.
- If the volume is **empty**, Docker first **copies the image's files at that path** into it (so a fresh volume gets the image's default content). Bind mounts never do this.
- Volumes survive `docker rm`. They're only removed with `docker volume rm`, `docker rm -v` (anonymous volumes), or `docker volume prune`.
- Many containers can mount the same volume (be careful: two databases writing the same files = corruption).
- An image with `VOLUME /data` in its Dockerfile creates an **anonymous volume** (a random hash name) each run. That's why `docker volume ls` fills with hashes.

## 4. Bind mounts: the developer's best friend
```bash
docker run --rm -it -v "$(pwd)":/app -w /app -p 3000:3000 golang:1.23 go run server.go
```
- The container sees **your actual folder**. Edit `server.go` in VS Code → the container sees the change immediately (restart `go run` or use a live-reload tool). No rebuild!
- It's the **same inode** on the host, not a copy. It's just mounted at another path.
- **The bind mount hides** whatever the image had at that path (the lower files are covered, not merged).
- **Permissions:** files are owned by numeric UIDs. A container running as root creates root-owned files in your project folder → `sudo rm` pain. Use `--user "$(id -u):$(id -g)"`.
- Read-only mounts: `-v ./config.yaml:/etc/app/config.yaml:ro`.

> **On macOS/Windows**, Docker runs in a VM, so bind mounts cross a VM file-sharing layer and can be slow for huge trees (`node_modules`). Named volumes live inside the VM and are fast.

## 5. tmpfs
```bash
docker run --rm --tmpfs /tmp:size=64m alpine df -h /tmp     # RAM-backed, gone when the container stops
```

## 6. `-v` vs `--mount`
`--mount` is longer but explicit, and it errors instead of guessing:
```bash
--mount type=volume,src=pgdata,dst=/var/lib/postgresql/data
--mount type=bind,src="$(pwd)",dst=/app,readonly
--mount type=tmpfs,dst=/tmp,tmpfs-size=64m
```
Gotcha: `-v /typo/path:/app` silently **creates** an empty `/typo/path` directory on the host. `--mount type=bind` with a missing source **fails** with an error. Use `--mount` in scripts.

## 7. Backup and restore a volume (the classic trick)
A volume is just a folder, so use a throwaway container to tar it:
```bash
docker run --rm -v pgdata:/data -v "$(pwd)":/backup alpine \
  tar czf /backup/pgdata.tgz -C /data .
docker run --rm -v pgdata:/data -v "$(pwd)":/backup alpine \
  sh -c 'cd /data && tar xzf /backup/pgdata.tgz'
```
(For a live database, prefer the DB's own dump tool, e.g. `pg_dump`, for a consistent backup.)

## Check yourself
<details markdown="1"><summary>1. Where do writes go if a path is not a mount?</summary>

Into the container's overlay `upperdir`. They're deleted when the container is removed.
</details>

<details markdown="1"><summary>2. You bind-mount an empty host folder on `/usr/share/nginx/html`. What does nginx serve?</summary>

Nothing (404 or 403). The bind mount hides the image's default `index.html`. A new empty named volume would have been pre-filled from the image.
</details>

<details markdown="1"><summary>3. Dev setup or production database: bind mount or volume?</summary>

Bind mounts for source code in development. Named volumes for database and app data.
</details>

---

## Quick cheat sheet
```bash
docker volume create|ls|inspect|rm|prune
-v NAME:/ctr/path            # named volume
-v /host/path:/ctr/path[:ro] # bind mount
--tmpfs /path                # RAM
--mount type=volume|bind|tmpfs,src=..,dst=..[,readonly]
docker inspect -f '{{json .Mounts}}' CONTAINER
```
