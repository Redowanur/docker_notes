# Detach Mode — [Docker] 025

- **Video:** [[Docker] 025 - Detach Mode](https://www.youtube.com/watch?v=_8-9EE1a1Eo)
- **Channel:** Go With Habib · **Length:** 3:09 · **Playlist position:** #25
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. The problem ([0:05](https://www.youtube.com/watch?v=_8-9EE1a1Eo&t=5s))
- `docker run new_go_server:1.0.3` runs in the **foreground**. The terminal stays **stuck** showing `Server is running on :8080` until you press Ctrl+C.

## 2. Detached mode: `-d` ([0:56](https://www.youtube.com/watch?v=_8-9EE1a1Eo&t=56s))
```bash
docker run -d new_go_server:1.0.3     # prints the new container ID and gives the terminal back
docker ps                             # the container is Up
docker exec -it <id> bash
apt update && apt install -y curl
curl localhost:8080                   # → Hello ✅
```
| Mode | Flag | Behaviour |
|---|---|---|
| **Detached** | `-d` | "go away, don't stay attached to my terminal". Runs in the **background** |
| **Interactive** | `-it` | "stay with me and let me interact". STDIN plus a TTY attached to your terminal |
| (default) | — | attached to stdout/stderr in the foreground, with no input |

---

## Quick cheat sheet
```bash
docker run -d IMAGE                 # background
docker run -it IMAGE [cmd]          # interactive
docker logs -f <id|name>            # (extra) follow a detached container's output
docker attach <id|name>             # (extra) re-attach to its main process
```
