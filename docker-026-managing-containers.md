# Managing Containers — [Docker] 026

- **Video:** [[Docker] 026 - Managing Containers](https://www.youtube.com/watch?v=ANpUUiLrr7o)
- **Channel:** Go With Habib · **Length:** 7:04 · **Playlist position:** #26
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Listing ([0:05](https://www.youtube.com/watch?v=ANpUUiLrr7o&t=5s))
```bash
docker ps        # only running containers
docker ps -a     # all, including Exited ones (their lifecycle has ended)
```
- Containers started without `--name` get random, "anonymous" names.

## 2. Create one with a name, in the background ([0:53](https://www.youtube.com/watch?v=ANpUUiLrr7o&t=53s))
```bash
docker run --name my_go -d new_go_server:1.0.3
```
- Anywhere you can use the container ID, you can use the name `my_go` instead.

## 3. Lifecycle commands ([1:44](https://www.youtube.com/watch?v=ANpUUiLrr7o&t=104s))
```bash
docker stop my_go        # stop (by name or ID) → it moves to "Exited" in ps -a
docker start my_go       # start a stopped container again
docker restart my_go     # stop + start; the usual fix when a container hangs
```

## 4. Removing ([3:26](https://www.youtube.com/watch?v=ANpUUiLrr7o&t=206s))
```bash
docker rm my_go          # ❌ "cannot remove container: container is running.
                         #     Stop the container before removing or force remove"
docker stop my_go && docker rm my_go   # ✅
docker rm -f my_go                     # ✅ force: stop + remove in one step
```

## 5. Recap so far ([5:04](https://www.youtube.com/watch?v=ANpUUiLrr7o&t=304s))
- Dockerfile: `FROM`, `RUN`, `COPY`, `WORKDIR`, `CMD`
- Flags: `-it` (interactive) vs `-d` (detached), `--name`
- Containers: `ps`, `ps -a`, `start`, `stop`, `restart`, `rm`, `rm -f`
- Next: advanced and theory topics, the kind asked in **interviews**.

---

## Quick cheat sheet
| Command | Purpose |
|---|---|
| `docker ps [-a]` | list running / all |
| `docker run --name N -d IMG` | create a named container in the background |
| `docker stop N` | stop |
| `docker start N` | start a stopped container |
| `docker restart N` | restart |
| `docker rm N` | remove (must be stopped) |
| `docker rm -f N` | force remove |
| `docker container prune` | (extra) remove all stopped containers |
