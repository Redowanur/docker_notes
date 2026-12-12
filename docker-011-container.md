# Container — [Docker] 011

- **Video:** [[Docker] 011 - Container](https://www.youtube.com/watch?v=Ch_1jkj5uTY)
- **Channel:** Go With Habib · **Length:** 45:55 · **Playlist position:** #11
- **Language:** Bangla (with English terms). These notes are in English.
- **Builds on:** 009 Kernel, 010 Virtual Machine.

---

## 1. Recap: user space vs kernel space ([1:49](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=109s))
- **User space:** your app processes (Go program, Chrome...).
- **Kernel space:** the kernel, which owns the CPU, RAM and disk.
- An installed app is a **binary on disk**. Double-click it and it's loaded into RAM as a **process**.
- Whenever a process needs hardware (input, files, network), it asks the kernel through a **system call**.

## 2. The problem: conflicting dependencies ([5:06](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=306s))
A made-up scenario to explain the idea:
- **Spotify** needs **Go 1.16** installed.
- **Node.js** needs **Go 1.25** installed.
- Assume one machine can only have one Go version. Install 1.25 for Node and it replaces 1.16, so **Spotify breaks** ([10:13](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=613s)).
- How can both run on one computer?

## 3. Linux Namespaces: *what* a process can see ([11:01](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=661s))
- When Linux boots, everything runs inside **one initial namespace**. Every app you install and run lives there.
- You can create a **new namespace**. Each namespace is a separate **"world"**. Processes inside it can't see what's in other namespaces.
- A namespace **isolates what a process can see**:
  - file system
  - network
  - process IDs / process tree
  - hostname
- Install Python inside namespace **B**, and the initial namespace doesn't have it.

## 4. cgroups (Control Groups): *how much* a process can use ([16:42](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=1002s))
- The initial namespace can use everything, e.g. 50 GB disk, 10 GB RAM, 4 vCPU, all network bandwidth.
- With **cgroups** you set limits for namespace B, e.g. **5 GB disk, 500 MB RAM, 1 core, 1 Mbps network, a disk I/O speed limit** ([20:00](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=1200s)).

| Linux feature | Controls | Question it answers |
|---|---|---|
| **Namespace** | isolation | **WHAT** can I see? |
| **cgroup** | resource limits | **HOW MUCH** can I use? |

## 5. Solving the Go version problem ([24:25](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=1465s))
- Namespace **A**: install Go 1.16, then Spotify.
- Namespace **B**: install Go 1.25, then Node.js.
- It's the **same physical disk**, but each namespace has its own view.
- When Spotify (in A) asks the kernel for Go, the **kernel checks which namespace the request came from** and looks only in A's part of the disk, where it finds Go 1.16 ✅. The same happens for Node in B, which finds 1.25 ✅ ([27:47](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=1667s)).
- **The kernel** keeps track of which namespace a process is in, where that namespace's files are, and what its limits are.

## 6. So what is a container? ([33:29](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=2009s))
> **Container = Namespace + cgroup → an isolated, limited "world" on a shared kernel.**

- 🐸 **"Frog in a well" (কুয়ার ব্যাং):** the frog thinks the well is the whole world. Processes in a container think the container is the **entire computer**. They can't reach outside, and outside processes can't reach in.
- Like goods inside a shipping container, or a child raised inside one, who would think nothing exists outside.
- Inside a container:
  - **one or many processes** in user space
  - its **own** (limited) disk, network, RAM and CPU share
  - a **share of the kernel**, which it *feels* is its own
- **All containers share the same host kernel.** 100 containers = 100 isolated worlds, but **one kernel** ([35:57](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=2157s)).
- Like a local thug who thinks the neighborhood is his, without knowing there's a bigger boss above him.
- A container behaves like a **virtual computer**. Unlike a VM, though, it has **no kernel of its own**.

## 7. Images ([40:15](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=2415s))
- Spotify inside the container creates a file `ami-tomake-valobashi.mp3`.
- Take a **"photo"** of the running container and you get an **image**.
- An image is **frozen**: a photo of you mid-jump keeps you in the air forever. The running container moves on (new songs get added 10 years later), but the image stays as it was.
- **From one image you can create many containers** (1, 1000...), each starting with the same content and settings.
- Give the image to a friend and they can create the same containers ([45:11](https://www.youtube.com/watch?v=Ch_1jkj5uTY&t=2711s)).

| | Container | Image |
|---|---|---|
| State | **running**, alive, changing | **stopped**, frozen snapshot |
| Analogy | real life in motion | a photograph |
| Relationship | made *from* an image | template for many containers |

> **Corrections:**
> - A Docker image captures the **filesystem** (app + dependencies + config). It does **not** capture RAM or CPU state. A new container from an image starts the app **fresh**. It doesn't resume a song from the middle, as the analogy suggests.
> - In real life you *can* keep several Go versions side by side (in different paths). The Spotify/Node example is a made-up rule just to explain the idea, as the instructor says himself.

## 8. Next class
- What Docker is in relation to images, containers, VMs and the kernel (012).

---

## Quick cheat sheet
- **Namespace** → isolation (files, network, PIDs, hostname): *what you see*.
- **cgroup** → limits (CPU, RAM, disk, I/O, bandwidth): *how much you get*.
- **Container** = namespace + cgroup, sharing the host kernel. A "frog in a well".
- **Image** = a frozen template/snapshot used to create containers anywhere.
