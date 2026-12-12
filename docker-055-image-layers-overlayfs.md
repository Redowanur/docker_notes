# Image Layers & OverlayFS: Where Do the Files Live? — [Docker] 055

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Building Magic Behind the Dockerfile](docker-027-building-magic-behind-dockerfile.md) · [Namespaces](docker-053-namespaces-build-a-container-by-hand.md)
- **Previous:** [cgroups](docker-054-cgroups-resource-limits.md)

---

In [027](docker-027-building-magic-behind-dockerfile.md) we saw that every Dockerfile step makes a **layer** and that layers are cached. Today: **what physically is a layer?** And how do 10 containers from the same 500 MB image only use 500 MB of disk, not 5 GB? And when a container writes a file, where does it go? Fundamentals.

## 1. A layer is just a folder of changes
Each layer is a **tar of filesystem differences** compared to the layer below it: files added, files changed, files deleted.

```
L3  COPY server.go /app/        → adds /app/server.go
L2  RUN apt install -y golang   → adds /usr/lib/go/..., /usr/bin/go
L1  RUN apt update              → adds /var/lib/apt/lists/...
L0  FROM ubuntu:24.04           → a whole Ubuntu root filesystem
```
```bash
docker history go_server:1.0.0          # each layer, its size, the instruction that made it
docker inspect -f '{{json .RootFS.Layers}}' go_server:1.0.0   # layer digests (sha256)
```
Layers are **read-only** and identified by a **content hash** (sha256). Same content → same hash → **stored once** and shared by every image that uses it. Ten images `FROM ubuntu:24.04` = Ubuntu stored one time.

## 2. The problem: how do you show many folders as ONE `/`?
The container's process needs a single normal `/` (we gave it one with `chroot` in [053](docker-053-namespaces-build-a-container-by-hand.md)). But the files are spread over 4 read-only folders, and the container also wants to **write**. The answer is a **union filesystem**. Docker's default is **OverlayFS** (`overlay2` driver), built into the Linux kernel.

```
          what the container sees:  merged/   (one normal "/")
                                       ▲
        ┌──────────────────────────────┼─────────────────────┐
        │ upperdir   (read-WRITE, this container only)        │ ← container layer
        ├──────────────────────────────────────────────────────┤
        │ lowerdir   L3 : L2 : L1 : L0  (read-only, shared)     │ ← image layers
        └──────────────────────────────────────────────────────┘
```
Rules OverlayFS follows when a file is accessed in `merged/`:
1. **Read**: look from top to bottom. The first layer that has the file wins.
2. **Write to a new file**: create it in `upperdir`.
3. **Modify an existing image file**: **copy-up**. Copy the whole file from the lower layer into `upperdir`, then modify the copy. The image layer is never touched. This is **copy-on-write (CoW)**.
4. **Delete an image file**: create a **whiteout** marker in `upperdir` that hides the lower file. The bytes are still in the lower layer! (That's why deleting in a later layer doesn't shrink an image: see [060](docker-060-dockerfile-mastery.md).)

## 3. Lab: OverlayFS by hand, no Docker
```bash
mkdir -p /tmp/ov/{lower1,lower2,upper,work,merged}
echo "from L0" > /tmp/ov/lower1/a.txt
echo "from L1" > /tmp/ov/lower2/b.txt
echo "L0 version" > /tmp/ov/lower1/b.txt          # same name, lower layer
sudo mount -t overlay overlay \
  -o lowerdir=/tmp/ov/lower2:/tmp/ov/lower1,upperdir=/tmp/ov/upper,workdir=/tmp/ov/work \
  /tmp/ov/merged
cat /tmp/ov/merged/b.txt          # "from L1": the upper of the two lowers wins
echo hi > /tmp/ov/merged/new.txt  # → appears in upper/
echo changed >> /tmp/ov/merged/a.txt
ls /tmp/ov/upper                  # a.txt (copied up!) and new.txt
cat /tmp/ov/lower1/a.txt          # still "from L0": the lower layer is untouched
rm /tmp/ov/merged/b.txt ; ls -l /tmp/ov/upper   # c--------- b.txt  ← whiteout (char device 0,0)
sudo umount /tmp/ov/merged
```
(`lowerdir` is listed **top first**: `lower2:lower1`.) That's all a container's filesystem is.

## 4. Now look at Docker's real folders
```bash
docker run -d --name web nginx
docker inspect -f '{{json .GraphDriver.Data}}' web | python3 -m json.tool
# "LowerDir": "/var/lib/docker/overlay2/<id>-init/diff:/var/lib/docker/overlay2/<l1>/diff:...",
# "UpperDir": "/var/lib/docker/overlay2/<id>/diff",
# "MergedDir": "/var/lib/docker/overlay2/<id>/merged",
# "WorkDir":  "/var/lib/docker/overlay2/<id>/work"
docker exec web sh -c 'echo hello > /tmp/x'
sudo ls /var/lib/docker/overlay2/<id>/diff/tmp     # x  ← the container's writes, on the host
docker diff web                                     # A /tmp/x   C /etc/nginx ... (Added/Changed/Deleted)
mount | grep overlay                                # the real overlay mount
```
(Newer Docker versions can use the **containerd image store** with "snapshotters". The paths differ, but it's the same overlay idea.)

## 5. Consequences you must know
| Fact | Consequence |
|---|---|
| Container writes go to `upperdir` | `docker rm` deletes `upperdir` → **data is gone**. Use **volumes** for data ([059](docker-059-volumes-bind-mounts.md)). |
| `docker commit` | packs `upperdir` into a **new layer** ([021](docker-021-docker-hands-on.md)). |
| Copy-up copies the **whole file** | modifying one byte of a 2 GB file inside a container copies 2 GB. Databases belong on volumes. |
| Lower layers are shared | 10 containers of one image start instantly and use almost no extra disk. |
| Deleting a file in a later layer | the image does **not** get smaller (whiteout only). Delete in the **same** `RUN`. |
| Layers are content-addressed | push/pull only transfers layers the other side doesn't have. |

```bash
docker system df          # images / containers / volumes / build cache sizes
docker ps -s              # SIZE = upperdir size (virtual = + image)
```

## Check yourself
<details markdown="1"><summary>1. A Dockerfile does `RUN wget big.tar` then `RUN rm big.tar`. Is the image smaller?</summary>

No. The file stays in the first layer, and the second layer only adds a whiteout. Download, use and delete it in one `RUN`, or use a multi-stage build.
</details>

<details markdown="1"><summary>2. You edit `/etc/nginx/nginx.conf` inside a running container. What happens on disk?</summary>

The file is copied up from the image layer into the container's `upperdir`, and the copy is edited. The image is unchanged, and the edit disappears when you run `docker rm`.
</details>

---

## Quick cheat sheet
```bash
docker history IMAGE                 # layers + sizes
docker inspect -f '{{json .GraphDriver.Data}}' CONTAINER
docker diff CONTAINER                # A/C/D changes in the container layer
docker system df -v                  # disk usage breakdown
mount -t overlay overlay -o lowerdir=..,upperdir=..,workdir=.. merged
```
