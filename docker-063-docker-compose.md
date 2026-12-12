# Docker Compose: Multi-Container Apps as Code — [Docker] 063

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [User-Defined Networks & DNS](docker-058-user-defined-networks-docker-dns.md) · [Volumes](docker-059-volumes-bind-mounts.md) · [Multi-Stage Builds](docker-061-multi-stage-builds-small-images.md)
- **Previous:** [Registries, Tags & Digests](docker-062-registries-tags-digests.md)

---

## 1. The problem: too many long commands
To run our app (Go API + Postgres + Redis) properly, we've been typing:
```bash
docker network create appnet
docker volume create pgdata
docker run -d --name db --network appnet -v pgdata:/var/lib/postgresql/data \
  -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=app postgres:16
docker run -d --name cache --network appnet redis:7
docker build -t go_server:2.0.0 .
docker run -d --name api --network appnet -p 8080:3000 \
  -e DATABASE_URL=postgres://postgres:secret@db:5432/app?sslmode=disable \
  -e REDIS_ADDR=cache:6379 go_server:2.0.0
```
Six commands, in the right order, remembered by humans, typed correctly every time, by every teammate. That doesn't scale. **Compose** = write the same thing **once** in a YAML file, and run it with one command. Nothing new underneath: Compose just calls the same Docker API (networks, volumes, containers) we already understand.

## 2. The same app as `compose.yaml`
```yaml
services:
  api:
    build: .                      # docker build . (uses our multi-stage Dockerfile)
    image: go_server:dev
    ports:
      - "8080:3000"               # -p 8080:3000  (DNAT, 057)
    environment:
      DATABASE_URL: postgres://postgres:${DB_PASSWORD}@db:5432/app?sslmode=disable
      REDIS_ADDR: cache:6379      # "cache" resolves via Docker DNS (058)
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_started
    restart: unless-stopped

  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: app
    volumes:
      - pgdata:/var/lib/postgresql/data      # named volume (059)
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d app"]
      interval: 5s
      timeout: 3s
      retries: 10

  cache:
    image: redis:7-alpine

volumes:
  pgdata:
```
And a `.env` file next to it (Compose reads it automatically for `${...}`; **don't commit it**):
```
DB_PASSWORD=supersecret
```
```bash
docker compose up -d --build       # build + create network + volume + 3 containers
docker compose ps                  # status + health
docker compose logs -f api         # follow logs of one service
docker compose exec db psql -U postgres app
docker compose down                # stop & remove containers + network (volumes kept)
docker compose down -v             # ...and delete volumes (data gone!)
```

## 3. What Compose actually created (no magic)
```bash
docker network ls      # myproject_default   ← a user-defined bridge (058)
docker volume ls       # myproject_pgdata
docker ps              # myproject-api-1, myproject-db-1, myproject-cache-1
```
- **Project name** = the folder name (or `-p name`). It prefixes everything, so two projects don't collide.
- One **default network** per project. Every service joins it, and the **service name is the DNS name** (`db`, `cache`). That's why `DATABASE_URL` says `@db:5432`. Not `localhost` (that's the api container itself: [051](docker-051-loopback-interface-localhost.md))!
- `db` has **no `ports:`**, so it's reachable only inside the network. Safer ([057](docker-057-port-publishing-under-the-hood.md)).

## 4. `depends_on` and the startup race
Without a condition, `depends_on` only controls **start order**: the db *container* starts first, but Postgres needs a few seconds before it accepts connections. Your API starts, connects immediately, fails, crashes. With `condition: service_healthy`, Compose waits until the db's **healthcheck** passes.

Still, write your app to **retry** connections. In production, dependencies restart and networks blip. Compose ordering helps at startup only.

## 5. Dev vs prod with override files
`compose.override.yaml` is merged automatically for local development:
```yaml
services:
  api:
    build:
      target: build                # use the build stage that has the Go toolchain
    command: ["go", "run", "."]
    volumes:
      - .:/src                     # bind mount source code (059) → edit & rerun without rebuild
    environment:
      LOG_LEVEL: debug
```
```bash
docker compose up                                   # base + override (dev)
docker compose -f compose.yaml -f compose.prod.yaml up -d   # explicit prod set, no override
```
Also useful:
- `docker compose watch`, with a `develop.watch` section that syncs or rebuilds on file changes.
- `profiles: ["debug"]` for optional services (like `adminer`), started with `--profile debug`.

## 6. Scaling and limits
```bash
docker compose up -d --scale api=3      # 3 api containers (remove fixed host port mapping first!)
```
With 3 replicas, `api` resolves to 3 IPs (DNS round robin). Put a reverse proxy (nginx/traefik/caddy) in front that publishes port 80 and forwards to `api:3000`.

```yaml
    deploy:
      resources:
        limits: { cpus: "0.50", memory: 256M }   # cgroups (054)
```

## 7. When Compose isn't enough
Compose runs everything on **one host**. If that host dies, the app is down. For many hosts, self-healing and rolling updates, see [067](docker-067-beyond-one-host-orchestration.md) (Swarm / Kubernetes). For small projects, one server running `docker compose up -d` with `restart: unless-stopped` gets you surprisingly far.

## Check yourself
<details markdown="1"><summary>1. Inside the api container, why is the DB host `db` and not `localhost`?</summary>

Each container has its own network namespace and its own loopback. `db` is resolved by Docker's DNS to the db container's IP on the project network.
</details>

<details markdown="1"><summary>2. You ran `docker compose down`. Is the database data gone?</summary>

No. Named volumes are kept. Only `down -v` removes them.
</details>

<details markdown="1"><summary>3. Why might the API crash at startup even with `depends_on: [db]`?</summary>

Plain depends_on only orders container starts. Postgres may not be ready yet. Use a healthcheck plus `condition: service_healthy`, and add retries in the app.
</details>

---

## Quick cheat sheet
```bash
docker compose up -d [--build] [--scale svc=N]
docker compose ps | logs -f SVC | exec SVC CMD | restart SVC
docker compose down [-v]
docker compose config        # print the fully merged/resolved YAML: great for debugging
```
