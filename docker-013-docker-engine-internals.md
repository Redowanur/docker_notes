# Docker Engine Internals — [Docker] 013

- **Video:** [[Docker] 013 - Docker Engine Internals](https://www.youtube.com/watch?v=BjwoCFwooJU)
- **Channel:** Go With Habib · **Length:** 22:55 · **Playlist position:** #13
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. What the Docker Engine does ([0:49](https://www.youtube.com/watch?v=BjwoCFwooJU&t=49s))
1. **Creates** containers
2. **Deletes** containers
3. **Stops** containers
4. **Cleans up** containers
5. **Builds** images

## 2. The 3 components ([1:38](https://www.youtube.com/watch?v=BjwoCFwooJU&t=98s))
| # | Component | Role |
|---|---|---|
| 1 | **dockerd** (Docker **daemon**) | background server that accepts requests |
| 2 | **containerd** | **high-level** container runtime |
| 3 | **runc** | **low-level** container runtime |

containerd + runc together make up the **container runtime**.

## 3. What is a daemon? ([2:28](https://www.youtube.com/watch?v=BjwoCFwooJU&t=148s))
- Pronounced "dee-mon", from the old idea of a **guardian spirit**: someone like a parent who does good work for you **silently and invisibly**, without showing off.
- **Technically, a daemon:**
  1. Is a **background process**. It isn't attached to any terminal session.
     - Compare: a Go server started in a terminal prints "listening on port 3000", stays attached to that terminal, and dies on `Ctrl+C`. That is *not* a background process ([5:50](https://www.youtube.com/watch?v=BjwoCFwooJU&t=350s)).
  2. **Listens for requests**, like a server.
  3. **Serves other processes.**
- **dockerd** starts when the computer boots, runs silently, and waits for requests ([8:16](https://www.youtube.com/watch?v=BjwoCFwooJU&t=496s)).

## 4. Container runtime: containerd vs runc ([9:05](https://www.youtube.com/watch?v=BjwoCFwooJU&t=545s))
**containerd** (high-level runtime)
- **Manages the container lifecycle** (when it started, when it ended...).
- **Manages container storage.**
- **Manages images.**
- Gives dockerd an **API** to talk to it.

**runc** (low-level runtime)
- Actually **creates, deletes, stops and cleans up** containers ([11:40](https://www.youtube.com/watch?v=BjwoCFwooJU&t=700s)).
- Talks to the **kernel**:
  - create a container → a new **namespace** + **cgroup** limits
  - delete it → remove the namespace

```
┌──────────── Docker Engine ────────────┐
│  dockerd  ──API──▶  containerd  ──▶ runc │──▶ Kernel (namespaces + cgroups)
└───────────────────────────────────────┘
```

**The chain of orders** ([13:18](https://www.youtube.com/watch?v=BjwoCFwooJU&t=798s)):
1. You say "please create a container". dockerd accepts the request.
2. dockerd **orders** containerd.
3. containerd says "I handle storage and images, not creation" and hands the job to **runc**.
4. runc asks the **kernel**: "make a namespace, and set cgroup limits for CPU, RAM, network and storage".
5. The kernel creates it, and the container is running.

## 5. Docker CLI: the other half of the install ([14:57](https://www.youtube.com/watch?v=BjwoCFwooJU&t=897s))
- Installing Docker installs **two separate programs** in one bundle:
  1. **Docker Engine** (the server: dockerd + containerd + runc)
  2. **Docker CLI** (the client: the `docker` command)
- `docker version` shows both a **Client** section and a **Server** section.
- The CLI talks to dockerd with **REST API requests**. (REST is covered in the instructor's backend course, class 43.)

## 6. Journey of `docker run hello-world` ([18:22](https://www.youtube.com/watch?v=BjwoCFwooJU&t=1102s))
(On a Mac, Docker Desktop first started a Linux VM, and the engine runs inside it.)

1. **CLI** → sends a REST request to **dockerd**.
2. **dockerd** → **pulls** the `hello-world` image from **Docker Hub** (if it isn't on the machine yet).
3. **dockerd → containerd → runc**.
4. **runc → kernel**: namespace + cgroups → the container is created.
5. The **container runs** and prints its output.
6. **dockerd** streams that output back to the **CLI**.
7. The **CLI** prints *"Hello from Docker! This message shows that your installation appears to be working correctly."*

The hello-world message itself lists these steps: *"The Docker client contacted the Docker daemon… pulled the image… created a new container… streamed the output to the Docker client."*

> **Note:** in real Docker, there's a small **containerd-shim** process between containerd and runc for each container. runc creates the container and exits, and the shim keeps the container's I/O and lifecycle attached to containerd.

---

## Quick cheat sheet
| Piece | What it is | Job |
|---|---|---|
| `docker` CLI | client | sends REST calls to dockerd |
| **dockerd** | daemon (background server) | accepts requests, pulls images, coordinates |
| **containerd** | high-level runtime | lifecycle, storage, images, API |
| **runc** | low-level runtime | asks the kernel for namespace + cgroups → container |
