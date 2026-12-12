# Dockerfile Mastery: Every Instruction & the Build Cache — [Docker] 060

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Towards the Dockerfile](docker-022-towards-the-dockerfile.md) · [CMD](docker-023-cmd-deep-dive.md) · [WORKDIR](docker-024-workdir-deep-dive.md) · [Build Magic](docker-027-building-magic-behind-dockerfile.md) · [Layers](docker-055-image-layers-overlayfs.md)
- **Previous:** [Volumes, Bind Mounts & tmpfs](docker-059-volumes-bind-mounts.md)

---

We already know `FROM`, `RUN`, `WORKDIR`, `COPY`, `CMD`, and that each step makes a layer that gets cached ([027](docker-027-building-magic-behind-dockerfile.md)). Now let's go deeper: **what exactly invalidates the cache**, the build context, and the instructions we haven't covered (`ENTRYPOINT`, `ENV`, `ARG`, `USER`, `EXPOSE`, `HEALTHCHECK`, `ADD`, `.dockerignore`).

## 1. The build context: what `.` means in `docker build .`
```bash
docker build -t go_server:1.0.0 .
#                                ^ the CONTEXT: this folder gets sent to the builder
```
The Docker client **sends the context directory** to the builder (BuildKit, inside `dockerd` or remote). `COPY` can only see files **inside** the context. That's why `COPY ../secret.txt` fails.

If your folder has `.git`, `node_modules` or a 2 GB `data/` directory, every build ships it. Fix it with **`.dockerignore`** (same syntax as `.gitignore`):
```
.git
node_modules
*.log
.env
data/
Dockerfile
```
Bonus: `.env` doesn't leak into the image, and changes to ignored files don't bust the cache.

## 2. How the cache decides: the exact rules
For each instruction, the builder asks: "do I have a cached layer made from **the same parent layer** with **the same instruction**?"
| Instruction | Cache key |
|---|---|
| `RUN apt-get update` | the **command text** only. Docker does **not** know the internet changed! |
| `COPY`/`ADD` | a **checksum of the file contents** being copied (and metadata) |
| `ENV`, `WORKDIR`, `CMD`... | the instruction text |

**Once one step misses, every step after it rebuilds** (each layer's parent changed). So:

```dockerfile
# ❌ Bad: any code change re-downloads all dependencies
COPY . .
RUN go mod download
RUN go build -o /app/server

# ✅ Good: deps only re-download when go.mod/go.sum change
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN go build -o /app/server
```
That's the instructor's rule from [027](docker-027-building-magic-behind-dockerfile.md), "what changes often goes at the bottom", applied precisely.

Two classic traps from the "command text only" rule:
```dockerfile
# ❌ cached forever: "apt-get update" layer from 6 months ago + a new install = 404 errors
RUN apt-get update
RUN apt-get install -y curl
# ✅ same RUN, and clean up in the SAME layer (deleting later doesn't shrink: 055)
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
```
Force a clean build with `docker build --no-cache .`.

## 3. CMD vs ENTRYPOINT: finally clear
- **`CMD`** = the default command. It's **replaced** by whatever you type after the image name.
- **`ENTRYPOINT`** = the fixed executable. Arguments after the image name are **appended** to it.
- Used together: `ENTRYPOINT` is the program and `CMD` is its **default arguments**.

```dockerfile
ENTRYPOINT ["/app/server"]
CMD ["--port", "3000"]
```
| You run | Process started |
|---|---|
| `docker run img` | `/app/server --port 3000` |
| `docker run img --port 9000` | `/app/server --port 9000` (CMD replaced) |
| `docker run --entrypoint sh img` | `sh` (override the entrypoint) |

### Exec form vs shell form: this matters a lot (see [064](docker-064-pid1-signals-restart-healthcheck-logs.md))
```dockerfile
# exec form: runs /app/server directly as PID 1
CMD ["/app/server"]
# shell form: runs /bin/sh -c "/app/server" → sh is PID 1
CMD /app/server
```
With the shell form, `docker stop` sends SIGTERM to **sh**, which doesn't forward it, so your app never shuts down gracefully and gets SIGKILLed after 10 s. **Always use the exec form (JSON array)** for `CMD` and `ENTRYPOINT`.

## 4. ARG vs ENV
| | `ARG` | `ENV` |
|---|---|---|
| Exists during | **build only** | build **and** runtime (in the container) |
| Set with | `docker build --build-arg GO_VERSION=1.23` | `docker run -e KEY=val` overrides |
| Visible in the image | yes, in `docker history` metadata! | yes, `docker inspect` |
```dockerfile
# ARG before FROM can parametrize the base image
ARG GO_VERSION=1.23
FROM golang:${GO_VERSION}
ENV PORT=3000 GIN_MODE=release
```
> **Never put secrets in `ARG` or `ENV`.** Both are readable in the image. Use BuildKit secrets (`RUN --mount=type=secret,id=npmrc ...`, see [065](docker-065-container-security.md)) for build-time secrets, and runtime env/secret files for runtime secrets.

## 5. The other instructions
| Instruction | What it really does |
|---|---|
| `COPY src dst` | copy from the context (or `--from=stage`, [061](docker-061-multi-stage-builds-small-images.md)). `--chown=app:app` sets the owner. |
| `ADD` | like COPY, **plus** auto-extracts local tar archives and can fetch URLs. Prefer `COPY` unless you need that. |
| `WORKDIR /app` | `cd` + `mkdir -p` for all later instructions ([024](docker-024-workdir-deep-dive.md)) |
| `USER app` | later `RUN`/`CMD` run as this user (create the user first). Don't run as root ([065](docker-065-container-security.md)). |
| `EXPOSE 3000` | **documentation only**. Doesn't publish ([057](docker-057-port-publishing-under-the-hood.md)). |
| `VOLUME /data` | declares a mount point → anonymous volume at runtime ([059](docker-059-volumes-bind-mounts.md)) |
| `HEALTHCHECK CMD ...` | command Docker runs periodically to mark the container healthy or unhealthy ([064](docker-064-pid1-signals-restart-healthcheck-logs.md)) |
| `LABEL k=v` | metadata (`org.opencontainers.image.source=...`) |
| `STOPSIGNAL SIGINT` | the signal `docker stop` sends (default SIGTERM) |
| `SHELL ["bash","-c"]` | shell used by shell-form `RUN` |

## 6. Putting it together: a good single-stage Dockerfile for our Go server
```dockerfile
# syntax=docker/dockerfile:1
FROM golang:1.23-alpine
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download                      # cached until deps change
COPY . .
RUN go build -o /usr/local/bin/server .
RUN adduser -D -u 10001 app
USER app
ENV PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/hello || exit 1
ENTRYPOINT ["server"]
```
It works, but the image contains the whole Go compiler (~300 MB) just to run a ~10 MB binary. Next chapter: **multi-stage builds**.

## 7. BuildKit extras worth knowing
```dockerfile
RUN --mount=type=cache,target=/root/.cache/go-build \
    --mount=type=cache,target=/go/pkg/mod \
    go build -o /server .          # compiler cache persists between builds, not stored in the image
```
```bash
docker build --progress=plain .    # see full RUN output
docker build --target build .      # stop at a named stage
docker buildx du                   # build cache usage
```

## Check yourself
<details markdown="1"><summary>1. You changed one line in main.go. With the "good" Dockerfile, which steps re-run?</summary>

`COPY . .` and everything after it. `go mod download` comes from the cache because `go.mod` and `go.sum` didn't change.
</details>

<details markdown="1"><summary>2. `ENTRYPOINT ["ping"]` and `CMD ["localhost"]`. What does `docker run img 8.8.8.8` run?</summary>

`ping 8.8.8.8`. The arguments replace CMD and are appended to ENTRYPOINT.
</details>

<details markdown="1"><summary>3. Why is `CMD npm start` bad for graceful shutdown?</summary>

The shell form makes `/bin/sh -c` PID 1. sh doesn't forward SIGTERM to npm or node, so the app is killed after the timeout.
</details>

---

## Quick cheat sheet
```
order: FROM → deps manifest COPY → deps install → source COPY → build → USER → CMD/ENTRYPOINT
.dockerignore: .git node_modules .env
exec form always: CMD ["bin","arg"]
ARG = build-time, ENV = runtime, neither for secrets
```
