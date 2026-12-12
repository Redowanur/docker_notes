# Towards the Dockerfile — [Docker] 022

- **Video:** [[Docker] 022 - Towards The Dockerfile](https://www.youtube.com/watch?v=kE5EF6zVmEc)
- **Channel:** Go With Habib · **Length:** 34:23 · **Playlist position:** #22
- **Language:** Bangla (with English terms). These notes are in English.
- Goal: run a **Go HTTP server** inside a container. First by hand, then with `docker commit`, then with a **Dockerfile**, to show why Dockerfiles exist.

---

## Part A — The manual way ([0:53](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=53s))
```bash
# 1. pull the image
docker pull ubuntu:24.04
# 2-3. run a container and go inside
docker run -it ubuntu:24.04 bash
# 4. install Go (inside the container)
apt update
apt install -y golang          # -y = answer "yes" to the prompt
go version                     # go1.22
# 5. create a directory
mkdir /app
```
On the **host** (in the folder that has `server.go`):
```bash
# 6. copy the file host → container
docker ps                                   # get the container ID
docker cp server.go <container-id>:/app/server.go
```
Back **inside** the container:
```bash
# 7. run the app
cd /app && go run server.go                 # listening on :8080
```
Check it from a second shell in the **same** container:
```bash
docker exec -it <container-id> bash
apt update && apt install -y curl
curl localhost:8080                         # → Hello World ✅
```
- **Host machine** = the computer that Docker runs on ([9:11](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=551s)).
- 💡 Running software inside containers is at the heart of what **DevOps** engineers do ([12:37](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=757s)).

## Part B — Save the work with `docker commit` ([14:16](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=856s))
```bash
docker commit <container-id> go_server      # container → new image (tag: latest)
docker images                               # go_server  latest  ...
docker run -it go_server bash               # Go, /app, server.go and curl are already there
cd /app && go run server.go
```
- 📸 **An image = a photo of the container.** Give the image to someone and they get Go, `/app` and `server.go` without setting anything up ([17:40](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=1060s)).
- ❌ **Problem:** every time `server.go` changes, you'd redo everything by hand: run the container, install Go, mkdir, copy, commit, share. Too much work, and that's why the **Dockerfile** exists ([21:53](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=1313s)).

> **Note:** `docker commit` is fine for experiments. In real work, images are built from Dockerfiles so they're **reproducible** and the build steps are recorded.

## Part C — The same steps as a Dockerfile ([22:41](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=1361s))
```dockerfile
FROM ubuntu:24.04                 # step 1: base image (≈ pull ubuntu)
RUN apt update                    # step 4a: runs inside a build container
RUN apt install -y golang         # step 4b: install Go
WORKDIR /app                      # step 5: creates /app AND cd's into it
COPY ./server.go ./server.go      # step 6: host (build context) → container (/app)
```
- `FROM`, `RUN`, `WORKDIR` and `COPY` are **built-in Dockerfile instructions**.
- **`WORKDIR /app`** creates the directory if needed, and every instruction after it runs in `/app`. That's cleaner than `RUN mkdir /app && cd ...` ([25:08](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=1508s)).
- In `COPY ./server.go ./server.go`:
  - the **left side** is relative to the **build context on the host** (`.` = the current folder)
  - the **right side** is relative to the **container's WORKDIR** (`/app`) ([26:45](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=1605s))

### Build and run ([28:26](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=1706s))
```bash
docker build -t new_go_server:1.0.0 .   # "-t name:tag"; the trailing "." (context) is REQUIRED
docker images                           # new_go_server  1.0.0
docker run -it new_go_server:1.0.0 bash # you land in /app (WORKDIR)
go run server.go                        # :8080
```
- The build log shows each step, `[1/5] FROM`, `[2/5] RUN apt update`, …, and then **exports the image**. There's no manual commit.
- Leave out the trailing `.` and you get: `docker buildx build requires 1 argument`.
- Use **version tags** (`1.0.0`, `1.0.1`, …) for each new build. With no tag you get `latest`.

## Takeaway ([33:30](https://www.youtube.com/watch?v=kE5EF6zVmEc&t=2010s))
- Manual steps are a pain. With a Dockerfile: change the code → `docker build` again → share the image → anyone can run it in seconds.
- "Learn Docker so well you'd forget your girlfriend's name before you forget Docker."

---

## Quick cheat sheet
| Command / instruction | Purpose |
|---|---|
| `docker cp SRC CONTAINER:DEST` | copy host → container (it works the other way too) |
| `docker commit CONTAINER name[:tag]` | snapshot a container into an image |
| `docker build -t name:tag .` | build an image from a Dockerfile |
| `FROM` | base image |
| `RUN` | run a command at **build** time |
| `WORKDIR` | set (and create) the working directory |
| `COPY host_path container_path` | copy files into the image |
