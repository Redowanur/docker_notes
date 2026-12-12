# Registries, Tags, Digests & Multi-Arch Images — [Docker] 062

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Docker Ecosystem](docker-014-docker-ecosystem.md) · [Managing Containers (pull)](docker-026-managing-containers.md) · [Layers](docker-055-image-layers-overlayfs.md)
- **Previous:** [Multi-Stage Builds & Small Images](docker-061-multi-stage-builds-small-images.md)

---

You built `go_server:2.0.0` on your laptop. Your server in the cloud doesn't have it. How does an image **travel**? Through a **registry**. Let's understand what a registry really stores and what that long name `docker.io/library/nginx:1.27@sha256:…` means.

## 1. Anatomy of an image reference
```
  ghcr.io / habib / go_server : 2.0.0 @ sha256:9f86d08...
  └──┬──┘  └──┬──┘  └───┬───┘   └─┬─┘   └──────┬──────┘
  registry  namespace repository  tag        digest
```
| Part | Default if omitted | Example |
|---|---|---|
| registry | `docker.io` (Docker Hub) | `ghcr.io`, `123456.dkr.ecr.us-east-1.amazonaws.com` |
| namespace | `library` (official images) | your username or org |
| tag | **`latest`** | `2.0.0`, `1.27-alpine` |
| digest | — | `sha256:…` (content hash) |

So `docker pull nginx` really means `docker pull docker.io/library/nginx:latest`.

## 2. Tag vs digest: a name tag vs a fingerprint
- A **tag** is a **movable pointer**, like a Git branch. `nginx:latest` today ≠ `nginx:latest` next month. Even `1.27` moves when 1.27.3 ships.
- A **digest** is the **sha256 hash of the image manifest**. It's **immutable**: if one byte changes, the hash changes. Same digest = exactly the same image, forever.
- **`latest` isn't "newest".** It's just the default tag name. If someone pushed `latest` a year ago, that's what you get.

```bash
docker images --digests
docker buildx imagetools inspect nginx:1.27     # see the digest(s) without pulling
docker pull nginx@sha256:<digest>               # pin exactly
```
**Production rule:** deploy by **specific version tags** (`go_server:2.0.0`, or a git SHA tag) and ideally **pin digests** for base images. Never deploy `latest`.

## 3. What is physically stored? (manifest + config + layers)
An image (OCI format) has 3 kinds of objects, all addressed by sha256:
```
 manifest  (JSON) ──► config (JSON: env, cmd, entrypoint, user, history, rootfs diff_ids)
     │
     └──► layer 1 (tar.gz, sha256:aaa)   ← shared with other images!
     └──► layer 2 (tar.gz, sha256:bbb)
     └──► layer 3 (tar.gz, sha256:ccc)
```
`docker push` = upload the layers the registry **doesn't already have** + config + manifest. `docker pull` = fetch the manifest, then **only the missing layers**. You see "Layer already exists" / "Already exists". That's content addressing ([055](docker-055-image-layers-overlayfs.md)) saving bandwidth.

It's all plain **HTTPS + JSON** (the OCI Distribution API): `GET /v2/<name>/manifests/<tag>`, `GET /v2/<name>/blobs/<digest>`. HTTP ([032](docker-032-http-1.0-in-details.md)), TLS ([036](docker-036-tls.md)), DNS ([035](docker-035-dns.md)): everything you learned is underneath `docker pull`.

## 4. Push your image
```bash
docker login ghcr.io                           # or: docker login  (Docker Hub)
docker tag go_server:2.0.0 ghcr.io/habib/go_server:2.0.0   # a new NAME for the same image (no copy)
docker push ghcr.io/habib/go_server:2.0.0
# on the server:
docker pull ghcr.io/habib/go_server:2.0.0
docker run -d -p 80:3000 ghcr.io/habib/go_server:2.0.0
```
`docker tag` doesn't duplicate anything. It adds another name pointing to the same image ID.

Run your own registry in one line (lab or air-gapped networks):
```bash
docker run -d -p 5000:5000 --name registry registry:2
docker tag go_server:2.0.0 localhost:5000/go_server:2.0.0
docker push localhost:5000/go_server:2.0.0
```

## 5. Multi-architecture images
Your laptop is an Apple **M-series (arm64)**, but the cloud server is **amd64** (x86-64). A binary compiled for one CPU can't run on the other ("exec format error"). Docker solves it with a **manifest list / image index**: one tag → several manifests, one per platform.
```
nginx:1.27  ──► index
                 ├── linux/amd64   → manifest → layers
                 ├── linux/arm64   → manifest → layers
                 └── linux/arm/v7  → ...
```
`docker pull` automatically picks the manifest matching your machine. Build one yourself with **buildx**:
```bash
docker buildx create --use                    # a builder that supports multi-platform
docker buildx build --platform linux/amd64,linux/arm64 \
  -t ghcr.io/habib/go_server:2.0.0 --push .
docker buildx imagetools inspect ghcr.io/habib/go_server:2.0.0   # shows both platforms
```
For Go, cross-compiling is cheap and fast. Use `--platform=$BUILDPLATFORM` on the build stage and `GOARCH=$TARGETARCH` instead of emulating with QEMU:
```dockerfile
FROM --platform=$BUILDPLATFORM golang:1.23-alpine AS build
ARG TARGETOS TARGETARCH
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -o /out/server .
```

## 6. Save/load without a registry
```bash
docker save go_server:2.0.0 | gzip > go_server.tgz      # image → tar (all layers + manifest)
scp go_server.tgz server: && ssh server 'docker load < go_server.tgz'
```
(`docker export` is different: it exports a **container's flattened filesystem**, which we used in [053](docker-053-namespaces-build-a-container-by-hand.md).)

## Check yourself
<details markdown="1"><summary>1. Two people pull `myapp:1.0` a week apart and get different images. How is that possible, and how do you prevent it?</summary>

Tags are mutable, and someone re-pushed `1.0`. Pin by digest (`myapp@sha256:...`) or use immutable tag policies in the registry.
</details>

<details markdown="1"><summary>2. Your 300 MB image changes only in its last 5 MB layer. How much does the next push upload?</summary>

About 5 MB plus the small manifest and config. The registry already has the other layers.
</details>

<details markdown="1"><summary>3. "exec format error" when running an image on a server. Likely cause?</summary>

A CPU architecture mismatch, such as an arm64 image on an amd64 host. Build multi-arch with `buildx --platform`.
</details>

---

## Quick cheat sheet
```bash
docker login REGISTRY ; docker tag SRC DST ; docker push DST ; docker pull REF
docker images --digests ; docker buildx imagetools inspect REF
docker buildx build --platform linux/amd64,linux/arm64 -t REF --push .
docker save IMG | gzip > f.tgz ; docker load < f.tgz
```
