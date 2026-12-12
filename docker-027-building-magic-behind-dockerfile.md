# Building Magic Behind the Dockerfile (Layers & Cache) — [Docker] 027

- **Video:** [[Docker] 027 - Building Magic Behind The Dockerfile](https://www.youtube.com/watch?v=XGw9yYb-glI)
- **Channel:** Go With Habib · **Length:** 24:46 · **Playlist position:** #27
- **Language:** Bangla (with English terms). These notes are in English.
- The start of the "advanced Docker" classes. Knowing this depth is what lets you debug problems and stand out in DevOps interviews.

---

## 1. What `docker build -t go_server:1.0.0 .` does internally ([1:46](https://www.youtube.com/watch?v=XGw9yYb-glI&t=106s))
The Dockerfile:
```dockerfile
FROM ubuntu:24.04                 # step 1
RUN apt update                    # step 2
RUN apt install -y golang         # step 3
WORKDIR /app                      # step 4
COPY ./server.go ./server.go      # step 5
CMD ["go", "run", "server.go"]    # metadata
```

### Step 1 — `FROM` → **Layer 0** ([2:37](https://www.youtube.com/watch?v=XGw9yYb-glI&t=157s))
1. Check the local cache for `ubuntu:24.04`.
2. If it's missing, **pull** it from Docker Hub.
3. Load it. That's **layer 0**, the base image.

### Each later step repeats a 4-step loop ([3:29](https://www.youtube.com/watch?v=XGw9yYb-glI&t=209s))
1. Create a **temporary container** from the **previous layer's image**.
2. **Run** the instruction inside it (`apt update`, install Go, `mkdir /app`, copy the file...).
3. **Commit** the changes (as in `docker commit`) → a new **intermediate image** (layer N).
4. **Remove** the temporary container.

```
L0  ubuntu:24.04
 └─ tmp ctr → RUN apt update          → commit → L1 (updated package lists)
     └─ tmp ctr → RUN apt install go  → commit → L2 (Go installed)
         └─ tmp ctr → WORKDIR /app    → commit → L3 (/app exists, workdir=/app)
             └─ tmp ctr → COPY server.go → commit → L4 (/app/server.go)
                 └─ attach CMD ["go","run","server.go"] → FINAL IMAGE "go_server:1.0.0"
```
- The `-t` name goes on the **final image**. L0–L4 are **intermediate images**. Docker creates and deletes the temporary containers itself, so you never see them ([15:02](https://www.youtube.com/watch?v=XGw9yYb-glI&t=902s)).

> **Note:** this "temp container + commit" picture is exactly how the **classic builder** worked. Modern **BuildKit** (the default since Docker 23) builds the layers more efficiently and doesn't keep `<none>` intermediate images around. That's probably why `docker images -a` showed nothing for the instructor ([17:03](https://www.youtube.com/watch?v=XGw9yYb-glI&t=1023s)). The layering and caching ideas are still the same. Also, strictly speaking, only filesystem-changing steps (`RUN`, `COPY`, `ADD`) create real filesystem layers. `WORKDIR`, `CMD`, `ENV` etc. mostly change image *metadata*.

## 2. Why keep intermediate layers? **The build cache** ([17:58](https://www.youtube.com/watch?v=XGw9yYb-glI&t=1078s))
- On a rebuild, Docker checks each instruction from top to bottom:
  - **unchanged** (and parent unchanged) → **reuse the cached layer**: no temp container, no run, no commit
  - **changed** → rebuild that layer **and every layer below it**
- Example: change `WORKDIR /app` to `WORKDIR /habib`:
```
FROM           ✅ cache
RUN apt update ✅ cache
RUN install go ✅ cache
WORKDIR        ❌ rebuild  ← change here
COPY           ❌ rebuild  (its parent changed)
```

## 3. Best practice: put what changes often at the bottom ([22:04](https://www.youtube.com/watch?v=XGw9yYb-glI&t=1324s))
- A change near the **top** invalidates **everything below it**.
- Real Dockerfiles can be 100–500 lines. The instructor had one that took **~40 minutes** to build. A change near the top meant waiting all over again (time for a smoke break 🙂).
- Order instructions from **least to most frequently changed**: base image → system packages → dependencies → **your source code (`COPY`) last**.
- More best practices come in later classes.

---

## Quick cheat sheet
- `FROM` = layer 0, the base image (cached or pulled).
- Each instruction: temp container from the previous layer → run → commit as a new layer → remove the temp container.
- Final image = last layer + `CMD` metadata, tagged with your `-t name:tag`.
- Cache: unchanged steps are reused. The **first changed step and everything after it** is rebuilt.
- **Put frequently changing steps (like `COPY` of your code) as low as possible.**
