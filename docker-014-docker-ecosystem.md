# Docker Ecosystem — [Docker] 014

- **Video:** [[Docker] 014 - Docker Eco System](https://www.youtube.com/watch?v=lDklV7p3h8U)
- **Channel:** Go With Habib · **Length:** 19:54 · **Playlist position:** #14
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Docker is a platform / ecosystem, not a tool ([0:05](https://www.youtube.com/watch?v=lDklV7p3h8U&t=5s))
- Many people call Docker "a tool", "an app" or "software". **That's wrong.** Docker is a **platform**, or an **ecosystem**.
- **Ecosystem = a chain** of parts that depend on each other. In a jungle: earthworm → eaten by a duck → snake → mongoose → eagle → ...
- In tech we call the whole chain a **platform**.

## 2. The parts of the Docker platform ([2:33](https://www.youtube.com/watch?v=lDklV7p3h8U&t=153s))
| Component | What it does |
|---|---|
| **Docker Client (CLI)** | the `docker` command. Sends REST requests to the engine |
| **Docker Engine** | dockerd + containerd + runc. Creates and runs containers |
| **Docker Desktop** | on Windows/Mac, creates the **Linux VM** that the engine runs in |
| **Docker Images** | snapshots/templates of containers. Image ⇄ container |
| **Docker Hub** | an online **registry** (a website plus a database) that **stores images** |
| **Docker Compose** | covered in detail later in the course |

### Docker Hub ([4:16](https://www.youtube.com/watch?v=lDklV7p3h8U&t=256s))
- It stores images for almost everything: `hello-world`, **Redis**, **PostgreSQL**, **Ubuntu**, **Golang**, **Python**...
- When you `docker run` an image you don't have, it's **pulled** from Docker Hub to your machine.

## 3. The chain in action: `docker run hello-world` ([5:53](https://www.youtube.com/watch?v=lDklV7p3h8U&t=353s))

**First run** (image not on your machine):
1. **Docker CLI** receives the command and sends a **REST** request to the Docker Engine.
2. **dockerd** (the background daemon) receives it and passes it to **containerd**.
3. **containerd** checks its **local cache**: is the `hello-world` image already stored?
   - ❌ *"Unable to find image 'hello-world:latest' locally"*
4. It **pulls** `library/hello-world` from **Docker Hub** and **caches** it locally ([12:32](https://www.youtube.com/watch?v=lDklV7p3h8U&t=752s)).
5. containerd tells **runc**: "run this image as a container".
6. **runc** asks the **kernel** for a namespace plus cgroup limits (disk, CPU, RAM) → the container is created.
7. A **hello-world process** starts inside the container and prints its message.
8. The output goes back **dockerd → CLI** → printed in your terminal.

**Second run** ([14:09](https://www.youtube.com/watch?v=lDklV7p3h8U&t=849s)):
- containerd finds the image **in its cache**, so it **doesn't go to Docker Hub**.
- runc creates a **new** container right away. There's no "Unable to find image" message this time.

```
CLI ─REST─▶ dockerd ─▶ containerd ──(cache miss?)──▶ Docker Hub
                            │  ◀── image ───────────────┘ (cache it)
                            ▼
                          runc ─▶ Kernel (namespace + cgroups) ─▶ container ─▶ output ─▶ CLI
```

- On **Windows/Mac**, that "kernel" is the **Linux kernel inside the Docker Desktop VM** ([15:46](https://www.youtube.com/watch?v=lDklV7p3h8U&t=946s)).

> **Nuance:** in the classic Docker setup, **dockerd** pulls and stores images. In newer setups with the *containerd image store*, containerd does it. Either way, the cache-then-pull flow is the same.

## 4. Advice from the instructor ([16:37](https://www.youtube.com/watch?v=lDklV7p3h8U&t=997s))
- Many engineers with 5–10 years of experience only know how to *use* Docker. They never go in depth.
- **Connect the dots.** Organized knowledge is like a sorted library: you can find any book right away.
- **Write it down**: notebook, blog or LinkedIn, in Bangla or English. Rewrite your notes after two days. Keep doing it for a year and you won't forget.

---

## Quick cheat sheet
- **Docker = a platform/ecosystem**: CLI → Engine → (Desktop VM) → Images ⇄ Hub, plus Compose.
- **Docker Hub** = the public image registry. Images are pulled once, cached, and reused.
- `docker run X` → no local image? Pull it from Hub → cache → runc → kernel → container.
