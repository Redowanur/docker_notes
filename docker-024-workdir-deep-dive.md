# WORKDIR — Deep Dive — [Docker] 024

- **Video:** [[Docker] 024 - Workdir - Deep Dive](https://www.youtube.com/watch?v=-qtcWdbRj6g)
- **Channel:** Go With Habib · **Length:** 14:18 · **Playlist position:** #24
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Without WORKDIR ([0:55](https://www.youtube.com/watch?v=-qtcWdbRj6g&t=55s))
- The **default working directory** in an Ubuntu container is **`/`** (root).
- If you swap `WORKDIR /app` for `RUN mkdir /app`, every path has to be spelled out in full:
```dockerfile
FROM ubuntu:24.04
RUN apt update
RUN apt install -y golang
RUN mkdir /app                        # creates the dir, but you're still in /
COPY ./server.go ./app/server.go      # must say app/... (relative to /)
CMD ["go", "run", "/app/server.go"]   # must use the full path, or "file not found"
```
```bash
docker build -t new_go_server:1.0.2 .
docker run new_go_server:1.0.2        # works...
docker exec -it <id> bash
pwd                                   # → /   (not /app)
```
- ❌ Repeating `/app/...` everywhere is painful, and much worse with deeper paths like `/app/src/cmd/server.go` ([8:24](https://www.youtube.com/watch?v=-qtcWdbRj6g&t=504s)).

## 2. With WORKDIR ([9:15](https://www.youtube.com/watch?v=-qtcWdbRj6g&t=555s))
```dockerfile
FROM ubuntu:24.04
RUN apt update
RUN apt install -y golang
WORKDIR /app                          # creates /app AND makes it the current dir
COPY ./server.go ./server.go          # "." on the right = /app
CMD ["go", "run", "server.go"]        # relative to /app
```
- `WORKDIR` does two things:
  1. creates the directory if it's missing
  2. sets the **current directory** for every later `RUN`, `COPY`, `CMD` (and `ENTRYPOINT`), **and** for `docker exec` sessions
- `docker exec -it <id> bash` → `pwd` prints `/app`.

## 3. Mistakes made during the demo ([10:11](https://www.youtube.com/watch?v=-qtcWdbRj6g&t=611s))
| Mistake | Symptom | Fix |
|---|---|---|
| `WORKDIR app` (no leading `/`) | build **warning** about a relative WORKDIR, which depends on the base image | always use an **absolute** path: `WORKDIR /app` |
| `CMD ["go","run","/server.go"]` after setting WORKDIR | `no such file /server.go` | a leading `/` means an absolute path from root; use `server.go` |

```bash
docker build -t new_go_server:1.0.3 .
docker run new_go_server:1.0.3        # → :8080
docker exec -it <id> bash             # pwd → /app; ls → server.go
curl localhost:8080                   # → Hello ✅ (after apt install curl)
```

---

## Quick cheat sheet
- `WORKDIR /abs/path` = `mkdir -p` + `cd`, and it sticks for every later instruction.
- Always use an **absolute** path for WORKDIR.
- After WORKDIR, use **relative** paths in `COPY` and `CMD`. A leading `/` jumps back to the filesystem root.
- Prefer `WORKDIR` to `RUN mkdir … && cd …`, because a `cd` inside `RUN` does **not** carry over to the next instruction.
