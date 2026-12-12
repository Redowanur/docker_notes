# Capstone: Build, Ship & Run a Production-Ready Go Service — [Docker] 068

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** the whole course
- **Previous:** [Beyond One Host](docker-067-beyond-one-host-orchestration.md)

---

The course started with a shipping story ([005](docker-005-what-is-docker.md)): the container solved "it works on my machine". Let's finish by shipping a real service end to end and **naming the fundamental under every line**. If you can explain each annotation, you've completed the course.

## 1. The app
A Go API that counts visits in Redis and stores notes in Postgres.
```
notes-app/
├── main.go
├── go.mod / go.sum
├── Dockerfile
├── .dockerignore
├── compose.yaml
├── compose.override.yaml
└── .env               (not in git)
```
```go
// main.go (core parts)
func main() {
	port := getenv("PORT", "3000")
	db := mustConnectWithRetry(os.Getenv("DATABASE_URL"))      // retry: dependencies may start late (063)
	rdb := redis.NewClient(&redis.Options{Addr: os.Getenv("REDIS_ADDR")})

	mux := http.NewServeMux()
	mux.HandleFunc("/healthz", func(w http.ResponseWriter, r *http.Request) {
		if err := db.PingContext(r.Context()); err != nil { http.Error(w, "db down", 503); return }
		w.Write([]byte("ok"))
	})
	mux.HandleFunc("/hello", func(w http.ResponseWriter, r *http.Request) {
		n, _ := rdb.Incr(r.Context(), "visits").Result()
		fmt.Fprintf(w, "hello world, visit #%d\n", n)
	})

	srv := &http.Server{Addr: ":" + port, Handler: mux}       // ":3000" = 0.0.0.0 → reachable via eth0 (051)
	go func() { log.Println("listening on", srv.Addr); srv.ListenAndServe() }()   // logs → stdout (064)

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGTERM, os.Interrupt)        // PID 1 must handle SIGTERM itself (064)
	<-stop
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	srv.Shutdown(ctx)                                         // graceful: finish in-flight TCP conns (030)
}
```
Add a `-health` flag that does an HTTP GET to `127.0.0.1:$PORT/healthz` and exits 0/1. Then the distroless image can run its own healthcheck without `wget`.

## 2. The Dockerfile
```dockerfile
# syntax=docker/dockerfile:1
ARG GO_VERSION=1.23
# multi-arch build stage (062)
FROM --platform=$BUILDPLATFORM golang:${GO_VERSION}-alpine AS build
WORKDIR /src
# deps first → cache hit on code changes (060)
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY . .
ARG TARGETOS TARGETARCH
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH \
    go build -trimpath -ldflags="-s -w" -o /out/server .   # static binary (061)

FROM build AS test
RUN go test ./...                                         # `docker build --target test .` in CI

# ~2 MB, CA certs for TLS (036), no shell (065)
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/server /server
# not root (065)
USER nonroot:nonroot
# documentation only (057)
EXPOSE 3000
# running ≠ working (064)
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD ["/server", "-health"]
# exec form → app is PID 1 (064)
ENTRYPOINT ["/server"]
```
`.dockerignore`: `.git`, `.env`, `*.md`, `tmp/` (smaller context, no leaked secrets: [060](docker-060-dockerfile-mastery.md)).

## 3. compose.yaml (production-shaped)
```yaml
services:
  proxy:
    image: caddy:2-alpine
    ports: ["80:80", "443:443"]                 # the only published ports: DNAT on the host (057)
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro    # bind mount, read-only (059)
      - caddy_data:/data                        # TLS certificates persist (036)
    networks: [front]
    depends_on: [api]

  api:
    image: ghcr.io/habib/notes-api:${TAG:-dev}  # pinned version, never latest (062)
    build: .
    environment:
      DATABASE_URL: postgres://app:${DB_PASSWORD}@db:5432/app?sslmode=disable   # "db" via Docker DNS (058)
      REDIS_ADDR: cache:6379
    networks: [front, back]                     # two NICs → routing table picks by LPM (047–050)
    read_only: true                             # (065)
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    deploy:
      resources: { limits: { cpus: "0.50", memory: 256M } }   # cgroups (054)
    restart: unless-stopped                     # (064)
    depends_on:
      db: { condition: service_healthy }
    logging:
      driver: json-file
      options: { max-size: "10m", max-file: "3" }             # don't fill the disk (064)

  db:
    image: postgres:16-alpine
    environment: { POSTGRES_USER: app, POSTGRES_PASSWORD: "${DB_PASSWORD}", POSTGRES_DB: app }
    volumes: [pgdata:/var/lib/postgresql/data]  # survives container removal (055, 059)
    networks: [back]                            # not reachable from proxy or outside (058)
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      retries: 10
    restart: unless-stopped

  cache:
    image: redis:7-alpine
    networks: [back]
    restart: unless-stopped

networks:
  front: {}
  back: { internal: true }                      # no internet, no NAT for the data tier (058)

volumes:
  pgdata: {}
  caddy_data: {}
```
`Caddyfile`:
```
notes.example.com {
    reverse_proxy api:3000
}
```
Caddy gets a free TLS certificate automatically. The request path is: browser → DNS ([035](docker-035-dns.md)) → server public IP → host DNAT :443 → proxy container → TLS terminated ([036](docker-036-tls.md)) → HTTP to `api:3000` over the `front` bridge ([056](docker-056-docker-bridge-network-under-the-hood.md)) → api → `db:5432` over `back`.

## 4. Build, test, ship
```bash
docker build --target test .                                  # tests in a container
docker buildx build --platform linux/amd64,linux/arm64 \
  -t ghcr.io/habib/notes-api:1.0.0 --push .                   # multi-arch push (062)
docker scout cves ghcr.io/habib/notes-api:1.0.0               # or trivy image ... (065)
```
A minimal CI (GitHub Actions) does the same on every push: checkout → `docker/setup-buildx-action` → `docker/login-action` → `docker/build-push-action` with `platforms` and `tags: ghcr.io/...:${{ github.sha }}`.

## 5. Deploy and operate
```bash
# on the server
export TAG=1.0.0
docker compose pull && docker compose up -d                    # recreate only changed services
docker compose ps                                              # all healthy?
curl -s https://notes.example.com/hello                        # hello world, visit #1
docker compose logs -f api
docker stats
# upgrade
TAG=1.1.0 docker compose up -d api                             # SIGTERM → graceful shutdown → new container
# rollback
TAG=1.0.0 docker compose up -d api
# backup
docker compose exec db pg_dump -U app app | gzip > backup-$(date +%F).sql.gz
```

## 6. Final exam: explain each line
Explain these without looking. Each one maps to a chapter:
1. Why does `api` listen on `:3000` and not `127.0.0.1:3000`? → [051](docker-051-loopback-interface-localhost.md)
2. How does a packet from the internet reach the proxy container? (DNAT, conntrack) → [052](docker-052-external-networking-nat.md), [057](docker-057-port-publishing-under-the-hood.md)
3. How does the proxy find `api`? (127.0.0.11, embedded DNS) → [058](docker-058-user-defined-networks-docker-dns.md)
4. What is the destination MAC when `api` sends to `db`? To the internet? → [046](docker-046-networking-inside-a-network.md), [056](docker-056-docker-bridge-network-under-the-hood.md)
5. `api` has two interfaces. How does it choose one for `db`? → [050](docker-050-how-os-choose-nic.md)
6. Why is the database data safe after `docker compose down`? → [055](docker-055-image-layers-overlayfs.md), [059](docker-059-volumes-bind-mounts.md)
7. What does the kernel do when `api` exceeds 256 MB? → [054](docker-054-cgroups-resource-limits.md)
8. Why does the upgrade not drop requests? → [064](docker-064-pid1-signals-restart-healthcheck-logs.md)
9. Why is the final image ~12 MB, and why can't you `exec sh` into it? → [061](docker-061-multi-stage-builds-small-images.md)
10. What exactly is a container? → **namespaces + cgroups + a layered rootfs + security limits, as one process on a shared kernel** ([053](docker-053-namespaces-build-a-container-by-hand.md)).

If you can answer all ten, you understand Docker at the level of the kernel and the packet, not just the commands. As the instructor would say: **there's no magic, only reasons. Now you know the reasons.** 🎉

## Where to go next
- **Kubernetes** properly: Pods, Deployments, Services, Ingress, probes, CNI ([067](docker-067-beyond-one-host-orchestration.md)).
- **Observability**: Prometheus metrics, OpenTelemetry tracing, centralized logs.
- **eBPF** (Cilium, bpftrace): watch the kernel networking you now understand, live.
- Read the **OCI specs** (image, runtime, distribution). They'll read like a summary of this course.
