# CMD — Deep Dive — [Docker] 023

- **Video:** [[Docker] 023 - CMD - Deep Dive](https://www.youtube.com/watch?v=rruzho-1xro)
- **Channel:** Go With Habib · **Length:** 12:37 · **Playlist position:** #23
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. The problem ([0:55](https://www.youtube.com/watch?v=rruzho-1xro&t=55s))
With the Dockerfile from class 022 (`FROM` → `RUN apt update` → `RUN apt install golang` → `WORKDIR /app` → `COPY`):
```bash
docker run new_go_server:1.0.0           # starts and exits right away
docker ps -a                             # → Exited (6 seconds ago)
docker run -it new_go_server:1.0.0 bash  # works, but then you have to type: go run server.go
```
- What we want: `docker run new_go_server` → **the server starts on :8080 on its own**.

## 2. The fix: `CMD` ([3:22](https://www.youtube.com/watch?v=rruzho-1xro&t=202s))
```dockerfile
FROM ubuntu:24.04
RUN apt update
RUN apt install -y golang
WORKDIR /app
COPY ./server.go ./server.go
CMD ["go", "run", "server.go"]     # exec form: each word is its own quoted string
```
- `go run server.go` has three words, so the array gets three quoted, comma-separated strings.

## 3. RUN vs CMD: when they execute ([4:14](https://www.youtube.com/watch?v=rruzho-1xro&t=254s))
| Instruction | Executes during | Effect |
|---|---|---|
| `RUN` | **`docker build`** | its result is saved as an image layer |
| `CMD` | **`docker run`** (container start) | stored in the image's metadata as the **default command** |

- The build log shows steps `[1/5] … [5/5]`. **CMD isn't a build step.** It's saved into the image config while the image is exported ([8:24](https://www.youtube.com/watch?v=rruzho-1xro&t=504s)).

```bash
docker build -t new_go_server:1.0.1 .
docker run new_go_server:1.0.1        # → "Server is running on :8080" (it holds the terminal)
```
Check it from another terminal:
```bash
docker ps                                       # new_go_server:1.0.1 Up 20 seconds
docker exec -it <id> bash
apt update && apt install -y curl
curl localhost:8080                             # → Hello ✅  (no manual "go run" needed)
```

## 4. Overriding CMD ([5:02](https://www.youtube.com/watch?v=rruzho-1xro&t=302s))
```bash
docker run -it new_go_server:1.0.1 bash   # "bash" REPLACES the CMD, so the server does NOT start
```
```
docker run  -it   new_go_server:1.0.1   bash
            flags  image                command → overrides CMD
```
- In practice you rarely override CMD. It's mostly done for **debugging**, to poke around inside the image.

---

## Quick cheat sheet
- `CMD ["exe", "arg1", "arg2"]` = the **default command when the container starts**.
- `RUN` happens at **build** time. `CMD` happens at **run** time.
- Any command after the image name in `docker run IMAGE <cmd>` **overrides** CMD.
- Only the **last** `CMD` in a Dockerfile counts.

> **Notes:**
> - Prefer the **exec form** (`["go","run","server.go"]`). The shell form (`CMD go run server.go`) wraps the command in `/bin/sh -c`, so signals like Ctrl+C or `docker stop` may not reach your app.
> - `ENTRYPOINT` is a related instruction that is **not** replaced by trailing args. Usually you combine the two: `ENTRYPOINT` for the executable and `CMD` for its default args.
