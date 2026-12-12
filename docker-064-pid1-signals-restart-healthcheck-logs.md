# PID 1, Signals, Restart Policies, Healthchecks & Logs — [Docker] 064

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [CMD](docker-023-cmd-deep-dive.md) · [Detach Mode](docker-025-detach-mode.md) · [Namespaces (PID)](docker-053-namespaces-build-a-container-by-hand.md) · [Dockerfile Mastery](docker-060-dockerfile-mastery.md)
- **Previous:** [Docker Compose](docker-063-docker-compose.md)

---

Your app runs. Now: what happens when you **stop** it, when it **crashes**, when it **hangs**, and where do its **logs** go? Production problems live here. And the root of most of them is one small fact: **inside a container, your app is PID 1**.

## 1. What's special about PID 1?
On a normal Linux machine, PID 1 is `systemd`/`init`. The kernel gives PID 1 two special jobs:
1. **Signals:** the kernel does **not** apply default actions to PID 1. A normal process that gets `SIGTERM` with no handler **dies**. PID 1 with no handler **ignores it**. (This protects init from being killed accidentally.)
2. **Orphan reaping:** when any process's parent dies, the orphan is re-parented to PID 1, and PID 1 must `wait()` for it when it exits, or it stays a **zombie** (`<defunct>`) forever.

In a container, PID 1 is **your app** (PID namespace, [053](docker-053-namespaces-build-a-container-by-hand.md)), and your app was never written to be init.

## 2. How `docker stop` works
```
docker stop api
  1. send SIGTERM to the container's PID 1         ("please finish and exit")
  2. wait up to 10 seconds (-t / --stop-timeout / stop_grace_period)
  3. still alive? send SIGKILL                     (kernel kills it, no cleanup possible)
```
Exit code tells you which happened: **143** = 128 + 15 (exited on SIGTERM), **137** = 128 + 9 (SIGKILLed: either the timeout or the OOM killer, see [054](docker-054-cgroups-resource-limits.md)).

### The 10-second-stop bug
```dockerfile
# shell form → PID 1 = /bin/sh -c "node server.js"
CMD node server.js
```
`docker stop` → SIGTERM to **sh** → sh doesn't forward it to node → wait 10 s → SIGKILL. Every deploy takes 10 extra seconds, in-flight requests are cut, DB transactions get killed half-way. Fix:
```dockerfile
# exec form → node IS PID 1 and receives SIGTERM
CMD ["node", "server.js"]
```
And make the app **handle** SIGTERM (remember: as PID 1 there's no default action!). In our Go server:
```go
srv := &http.Server{Addr: ":3000"}
go srv.ListenAndServe()

stop := make(chan os.Signal, 1)
signal.Notify(stop, syscall.SIGTERM, os.Interrupt)
<-stop                                             // wait for docker stop
ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
defer cancel()
srv.Shutdown(ctx)                                  // stop accepting, finish in-flight requests
```

### Use a tiny init when you can't control the app
```bash
docker run --init myimage          # Docker injects tini (docker-init) as PID 1
```
`tini` forwards signals to your app and reaps zombies. Use it for shell-script entrypoints and for apps that spawn child processes. If your entrypoint is a shell script, end it with **`exec "$@"`** (or `exec myapp`) so the app *replaces* the shell as PID 1.

## 3. Restart policies: self-healing on one host
| Policy | Restarts when... |
|---|---|
| `no` (default) | never |
| `on-failure[:5]` | exit code ≠ 0 (optionally max 5 tries) |
| `always` | always. Also starts the container when the Docker daemon starts, even if you stopped it manually before |
| `unless-stopped` | like `always`, but not if *you* stopped it |
```bash
docker run -d --restart unless-stopped go_server:2.0.0
docker inspect -f '{{.RestartCount}}' api
```
Docker backs off (delay doubles: 100 ms, 200 ms...) to avoid a crash loop burning CPU.

## 4. Healthchecks: "running" ≠ "working"
A process can be alive but useless: deadlocked, DB connection lost, out of threads. Docker only knows "process exists" unless you tell it how to **test** the app:
```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
```
- Docker runs the command **inside** the container (so `127.0.0.1` = the container's own `lo`, [051](docker-051-loopback-interface-localhost.md)). Exit 0 = healthy, 1 = unhealthy.
- Status: `starting` → `healthy` / `unhealthy` (after `retries` consecutive failures). Shown in `docker ps`.
- **Plain Docker doesn't restart unhealthy containers.** It just marks them. Compose `depends_on: condition: service_healthy` ([063](docker-063-docker-compose.md)), Swarm and orchestrators act on it.
- Distroless has no `wget`. Build a tiny `healthcheck` mode into your binary (`/server -health`) instead.

```bash
docker inspect -f '{{json .State.Health}}' api | python3 -m json.tool
```

## 5. Logs: write to stdout/stderr, let Docker collect
The container rule: **don't write log files inside the container**. Print to **stdout/stderr**. The runtime captures both streams through the pipes attached to PID 1.
```bash
docker logs -f --since 10m --tail 100 api
```
- Default **json-file** driver stores them at `/var/lib/docker/containers/<id>/<id>-json.log` on the host. **It grows forever by default!** A chatty container can fill the disk. Set rotation:
In `/etc/docker/daemon.json` (then `sudo systemctl restart docker`; applies to new containers):
```json
{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" } }
```
- Or per container: `--log-opt max-size=10m --log-opt max-file=3`. Other drivers: `local` (compressed, rotated by default), `journald`, `syslog`, `fluentd`, `awslogs`, `gelf`.
- Apps that insist on a file (like nginx): the official image symlinks `/var/log/nginx/access.log → /dev/stdout`. Nice trick.

## 6. Exit codes: a cheat sheet for debugging
| Code | Meaning |
|---|---|
| 0 | clean exit |
| 1 | app error |
| 125 | `docker run` itself failed (bad flag) |
| 126 | command not executable (permissions) |
| 127 | command not found (typo, missing binary; wrong libc on scratch → "no such file") |
| 137 | SIGKILL: OOM or stop timeout |
| 139 | SIGSEGV: segfault |
| 143 | SIGTERM: graceful stop |

## Check yourself
<details markdown="1"><summary>1. `docker stop` always takes exactly 10 seconds for your container. Why, and two fixes?</summary>

PID 1 isn't handling SIGTERM. Usually that's a shell-form CMD, or an app with no handler, which PID 1 doesn't get by default. Fix: use exec form, handle SIGTERM in the app, or run with `--init`.
</details>

<details markdown="1"><summary>2. A container is "unhealthy". Will Docker restart it with `--restart always`?</summary>

No. Restart policies react to the process exiting, not to health status. An orchestrator, or your own tooling, has to act on unhealthy.
</details>

<details markdown="1"><summary>3. The host disk is full and `/var/lib/docker/containers` is huge. Cause and fix?</summary>

The json-file logs aren't rotated. Set `max-size` and `max-file` in daemon.json (it applies to new containers), or use the `local` driver.
</details>

---

## Quick cheat sheet
```bash
docker stop -t 30 C ; docker kill -s SIGHUP C
docker run --init --restart unless-stopped --log-opt max-size=10m IMG
docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}} {{json .State.Health}}' C
docker logs -f --tail 100 C
```
