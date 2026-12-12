# Running Ubuntu on Docker — [Docker] 017

- **Video:** [[Docker] 017 - Running Ubuntu On Docker](https://www.youtube.com/watch?v=7pyynz-PTxU)
- **Channel:** Go With Habib · **Length:** 10:27 · **Playlist position:** #17
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Recap and goal ([0:00](https://www.youtube.com/watch?v=7pyynz-PTxU&t=0s))
- The instructor is back after about a year away.
- Recap: commands typed in the **terminal** go to the **shell** (zsh/bash), which runs the right **coreutils** program, which talks to the kernel.
- Goal: get a **Linux (Ubuntu) environment inside Docker**, so everyone (Mac, Windows or Linux) can follow the Linux classes in the same environment.

## 2. Find the image on Docker Hub ([2:26](https://www.youtube.com/watch?v=7pyynz-PTxU&t=146s))
- Search **Docker Hub** for `ubuntu`. No login is needed.
- Pick a **tag** (version): 18.04, 20.04, 22.04, **24.04** (latest LTS).

## 3. Pull the image ([3:16](https://www.youtube.com/watch?v=7pyynz-PTxU&t=196s))
```bash
docker pull ubuntu:24.04
```
- What happens (see class 014):
  1. CLI → REST → **dockerd** → **containerd**.
  2. containerd checks its cache. Not found, so it pulls from Docker Hub (`library/ubuntu`).
  3. The image is stored locally.
- `pull` only **downloads** the image. It does **not** create a container.
- The output shows `Pull complete`, a **digest (sha256 hash)**, and `Downloaded newer image for ubuntu:24.04`.

```bash
docker images            # lists local images → ubuntu   24.04
```

## 4. Run it and get a shell ([6:33](https://www.youtube.com/watch?v=7pyynz-PTxU&t=393s))
```bash
docker run ubuntu:24.04          # starts and exits right away (nothing to do)
docker ps                        # → empty
docker run -it ubuntu:24.04 sh   # creates a container AND drops you into its shell
```
- `docker run ubuntu:24.04` with no command: the container runs its default command and **exits immediately**, so `docker ps` shows nothing.
- `-it` gives an interactive terminal, and `sh` runs the Bourne shell. Now you're **inside Ubuntu**:
```sh
ls          # bin boot dev etc home lib ... (Linux filesystem; covered in the next classes)
cd bin
ls
cd ..
```
- `-i` / `-t` are explained in detail later. For now just follow along.

> **Note:** `-i` keeps STDIN open and `-t` allocates a pseudo-TTY. Together they give you an interactive shell. Without them, `sh` reads an empty STDIN and exits right away. Ubuntu's default command is `bash`, so `docker run -it ubuntu:24.04` alone also gives you a shell.

## 5. Why learn Linux before Docker ([8:11](https://www.youtube.com/watch?v=7pyynz-PTxU&t=491s))
- 🌳 **Tree analogy:** Docker is the fruit at the top. To get it you first have to learn to climb the tree, and that's Linux.
- Without Linux, many Docker/Kubernetes commands feel like "ghost behaviour" or magic.
- Plan: Docker → Kubernetes → AWS → system design → microservices. Finish Linux now so it doesn't have to be taught in the middle of the Kubernetes classes.

---

## Quick cheat sheet
```bash
docker pull ubuntu:24.04          # download the image only
docker images                     # list local images
docker run -it ubuntu:24.04 sh    # new container + interactive shell
docker ps                         # running containers
exit                              # leave the shell (the container stops)
```
