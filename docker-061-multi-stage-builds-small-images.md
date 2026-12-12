# Multi-Stage Builds & Small Images — [Docker] 061

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Layers & OverlayFS](docker-055-image-layers-overlayfs.md) · [Dockerfile Mastery](docker-060-dockerfile-mastery.md)
- **Previous:** [Dockerfile Mastery](docker-060-dockerfile-mastery.md)

---

## 1. The problem: you ship the factory with the product
Our Go image from [060](docker-060-dockerfile-mastery.md):
```bash
docker images go_server
# go_server  1.0.0  ...  320MB
```
What does the server need to **run**? One static binary, ~10 MB. What's in the image? The Go compiler, the standard library sources, `apk`, a shell, git... Think of buying a car and getting the **whole car factory** delivered to your house. It's bad because:
- **Size:** slow pulls, slow deploys, slow scaling, more registry cost.
- **Security:** every extra binary is attack surface and more CVEs in scanners. A shell and `wget` in the image help an attacker.

## 2. The idea: build in one image, run in another
A Dockerfile can have **many `FROM`s**. Each `FROM` starts a new **stage**. The final image is **only the last stage**. Earlier stages are thrown away, except for the files you **copy out** of them with `COPY --from`.

```dockerfile
# syntax=docker/dockerfile:1

# ── Stage 1: the factory ──────────────────────────────
FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/server .

# ── Stage 2: the product ──────────────────────────────
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/server /server
EXPOSE 3000
USER nonroot:nonroot
ENTRYPOINT ["/server"]
```
```bash
docker build -t go_server:2.0.0 .
docker images go_server     # 2.0.0 ≈ 10–12 MB   vs   1.0.0 ≈ 320 MB
```
Line by line:
- `AS build` names the stage.
- `CGO_ENABLED=0` → a **fully static** binary (no libc needed), so it can run on an image with **nothing** in it.
- `-ldflags="-s -w"` strips debug symbols (smaller). `-trimpath` removes your local paths.
- `COPY --from=build` copies only the binary from stage 1. The compiler never reaches the final image.

## 3. Choosing the base for the final stage
| Base | Size | Has shell? | Notes |
|---|---|---|---|
| `ubuntu` / `debian` | 75–120 MB | yes | familiar, big |
| `*-slim` | ~30–80 MB | yes | Debian minus docs/extras |
| `alpine` | ~7 MB | yes (busybox) | **musl** libc (not glibc): some binaries behave differently |
| `gcr.io/distroless/static` | ~2 MB | **no** | CA certs, tzdata, `/etc/passwd` with `nonroot`. Ideal for static Go/Rust |
| `distroless/base`, `/cc` | ~20 MB | no | adds glibc (for CGO / dynamic binaries) |
| `scratch` | **0 B** | no | literally empty. You must add CA certs yourself if you make HTTPS calls |

Using `scratch`, remember what a program needs from the filesystem (fundamentals!):
```dockerfile
FROM scratch
# for TLS (036!)
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=build /out/server /server
USER 10001
ENTRYPOINT ["/server"]
```
Without CA certificates, your Go program's `https://` calls fail with "x509: certificate signed by unknown authority". The TLS chain of trust from [036](docker-036-tls.md) needs those root certs on disk.

> **No shell = harder debugging.** `docker exec -it app sh` fails. Use an ephemeral debug container that joins the app's namespaces instead ([066](docker-066-debugging-containers.md)). Or ship a `:debug` variant (distroless provides `:debug` tags with busybox).

## 4. Multi-stage for other languages (same idea)
```dockerfile
# Node: build the frontend, serve static files with nginx
FROM node:22 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
```
```dockerfile
# Python: build wheels in a full image, install into a slim one
FROM python:3.12 AS build
COPY requirements.txt .
RUN pip wheel --wheel-dir /wheels -r requirements.txt
FROM python:3.12-slim
COPY --from=build /wheels /wheels
RUN pip install --no-cache-dir /wheels/* && rm -rf /wheels
```

## 5. More stage tricks
```dockerfile
# a stage that runs tests
FROM build AS test
RUN go test ./...
```
```bash
docker build --target test .       # CI: run tests (stops at the 'test' stage)
docker build .                     # normal build skips the unused 'test' stage (BuildKit is smart)
```
- `COPY --from=nginx:1.27 /etc/nginx/nginx.conf .` copies from **any image**, not only stages.
- BuildKit builds **independent stages in parallel**.

## 6. Image size checklist
1. Multi-stage: compile in one stage, run in a minimal one.
2. Smallest base that works (distroless/static for static binaries).
3. Install + clean up in **one** `RUN` (`--no-install-recommends`, `rm -rf /var/lib/apt/lists/*`) → [055](docker-055-image-layers-overlayfs.md).
4. `.dockerignore`.
5. Inspect: `docker history --no-trunc IMAGE`, or the `dive` tool to explore each layer.

## Check yourself
<details markdown="1"><summary>1. Does the Go compiler from stage `build` end up in the final image?</summary>

No. Only the last stage becomes the image, and only the files copied with `COPY --from` cross over.
</details>

<details markdown="1"><summary>2. On `FROM scratch`, your app fails to call `https://api.github.com`. Why?</summary>

There are no CA root certificates in the image, so TLS certificate verification fails. Copy `ca-certificates.crt` in, or use distroless/static, which includes them.
</details>

<details markdown="1"><summary>3. Why must the Go binary be built with CGO_ENABLED=0 for scratch/distroless-static?</summary>

With CGO the binary links dynamically to libc, which doesn't exist in those images. You'd get "no such file or directory" when trying to run it.
</details>

---

## Quick cheat sheet
```dockerfile
FROM golang:1.23-alpine AS build
...  RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o /out/app .
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/app /app
ENTRYPOINT ["/app"]
```
```bash
docker build --target <stage> .
docker history IMAGE ; dive IMAGE
```
