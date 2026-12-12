# Docker Hands-On — [Docker] 021

- **Video:** [[Docker] 021 - Docker Hands On](https://www.youtube.com/watch?v=JQbaqSFzTvs)
- **Channel:** Go With Habib · **Length:** 40:56 · **Playlist position:** #21
- **Language:** Bangla (with English terms). These notes are in English.
- Linux is done; this is where real Docker work starts.

---

## 1. Listing and removing images ([0:54](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=54s))
```bash
docker images                  # REPOSITORY  TAG    IMAGE ID  CREATED  SIZE
                               # ubuntu      24.04  ...       6 weeks  101MB
docker rmi ubuntu:24.04        # ❌ "unable to remove... must force": containers still use it
docker ps                      # running containers only
docker ps -a                   # ALL containers, including exited ones
docker rmi -f ubuntu:24.04     # force-remove the image
```
- Refer to an image as `repository:tag`, or by its **IMAGE ID**.
- An image can't be removed while any container, **even a stopped one**, still refers to it. Either delete those containers or use `-f`.

## 2. Pull = download and cache ([6:49](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=409s))
```bash
docker pull ubuntu:24.04       # "Pulling from library/ubuntu"... some layers "already exist"
```
- **Cache** = keep a copy locally so the next run doesn't go to Docker Hub again.
- "Layer already exists" means images are made of **layers**, and layers that are already on disk are reused. Covered in detail later.

## 3. Running containers ([8:25](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=505s))
```bash
docker run -it ubuntu:24.04 bash
docker run -it ubuntu:24.04 sh
docker run -it ubuntu:24.04 bash
docker ps
```
`docker ps` columns: **CONTAINER ID · IMAGE · COMMAND · CREATED · STATUS · PORTS · NAMES**
- **One image → many containers.** Each `run` creates a new container with its own ID ([10:05](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=605s)).
- If you don't name a container, Docker gives it a **random name**, like `hardcore_goldstine`.

### Naming containers ([12:36](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=756s))
```bash
docker run --name my_ubuntu -it ubuntu:24.04 bash
```
- With a name you don't need to remember or copy the long ID. Names must be **unique**.

### Getting into a running container ([15:52](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=952s))
```bash
docker exec -it my_ubuntu bash       # or: docker exec -it <container-id> bash
```
- Make `/app/my_file.txt` in one terminal and it shows up in the other. **Both terminals are attached to the same container.**

## 4. What `-i` and `-t` mean ([18:25](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=1105s))
| Flag | Meaning | Without it |
|---|---|---|
| `-i` | keep **STDIN** open (interactive input) | the shell sees no input → the container **exits immediately** |
| `-t` | allocate a **pseudo-TTY** (a "fake" terminal) | input works, but there's no proper prompt or formatting |
| `-it` | both: a real interactive terminal | — |

- `docker run --name my_ubuntu1 ubuntu:24.04 bash` (no `-it`) → the container exits right away. `docker ps -a` shows `Exited`.
- `-t` without `-i` → you get a prompt but can't type into it. Stop it with Ctrl+C.
- Containers are normally **not interactive**: they don't take input or give you a terminal. `-it` asks for both.

### Anatomy of `docker run` ([22:41](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=1361s))
```
docker run   [flags]          ubuntu:24.04   bash
└ command ┘  └ -it, --name ┘  └─ image ──┘   └ program to run inside the container
                                               once it has been created
```

## 5. Your first Dockerfile ([28:31](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=1711s))
```bash
mkdir docker-tutorial && cd docker-tutorial
```
`Dockerfile` (capital **D**, one word, no extension):
```dockerfile
FROM ubuntu:24.04
RUN echo "hello world" > /hello.txt
CMD ["bash"]
```
- **`FROM`**: the base image to start from.
- **`RUN`**: runs a command **at build time**. Here it creates `/hello.txt` inside the image.
- **`CMD`**: the default command that runs **when a container starts**.

### Build ([33:39](https://www.youtube.com/watch?v=JQbaqSFzTvs&t=2019s))
```bash
docker build .                       # "." = the build context (the current dir with the Dockerfile)
docker images                        # <none>  <none>  7e6a91...  101MB  ← no name, no tag
docker build -t custom_ubuntu .      # name it; the tag defaults to "latest"
docker run -it custom_ubuntu bash
ls /                                 # hello.txt is already there!
```
- Build output: it loads the Dockerfile → transfers the context → runs step 1/2 (`FROM`) and step 2/2 (`RUN`) → **exports the layers** → writes the image.
- `docker images` shows only the first **12 characters** of the image ID.

---

## Quick cheat sheet
| Command | Purpose |
|---|---|
| `docker images` | list local images |
| `docker pull img:tag` | download and cache |
| `docker rmi [-f] img:tag` | remove an image |
| `docker ps` / `docker ps -a` | running / all containers |
| `docker run -it [--name N] img cmd` | new interactive container |
| `docker exec -it N bash` | a shell inside a running container |
| `docker build [-t name[:tag]] .` | build an image from a Dockerfile |

Next: production-style Dockerfiles for real Go/Node/Java servers.
