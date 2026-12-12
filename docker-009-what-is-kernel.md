# What Is Kernel — [Docker] 009

- **Video:** [[Docker] 009 - What Is Kernel](https://www.youtube.com/watch?v=qhQ_4-o2kJQ)
- **Channel:** Go With Habib · **Length:** 20:50 · **Playlist position:** #9
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [Install Docker on Mac](docker-008-install-docker-on-mac.md)

---

> **⚠ No transcript available.** This video has no captions, and its audio couldn't be downloaded for speech-to-text (YouTube returned HTTP 403). The notes below are **general background on the topic, not a summary of the video**. Rewatch the video for the instructor's own explanation and examples.

## 1. What a kernel is
- The **core of the operating system**: the one program that runs with full hardware privileges (**kernel mode / ring 0**).
- Everything else (shells, browsers, Docker CLI, your Go server) runs in **user mode** and must ask the kernel for anything that touches hardware.

```
 ┌───────────── user space ─────────────┐
 │  apps · shell · libc · dockerd       │
 └──────────────┬───────────────────────┘
                │  system calls (open, read, write, fork, socket, ...)
 ┌──────────────▼───────────────────────┐
 │  KERNEL: processes · memory · fs ·   │
 │          network stack · drivers     │
 └──────────────┬───────────────────────┘
                ▼
           CPU · RAM · disk · NIC
```

## 2. Main jobs
| Job | What it means |
|---|---|
| Process management | create/schedule/kill processes, share the CPU |
| Memory management | virtual memory, give each process its own address space |
| File systems | turn disk blocks into files and directories |
| Device drivers | talk to disks, NICs, GPUs, USB |
| Networking | the TCP/IP stack (L3/L4) lives in the kernel |
| Security / isolation | users, permissions, and the features **containers** use |

## 3. Why it matters for Docker
- **Containers share the host's kernel.** A container is just a set of isolated processes; a VM brings its own kernel (see [010 Virtual Machine](docker-010-virtual-machine.md) and [012 Container vs VM](docker-012-container-vs-vm-docker-engine.md)).
- The isolation comes from Linux kernel features: **namespaces** (pid, net, mnt, uts, ipc, user) and **cgroups** (CPU/memory limits).
- That's why Linux containers need a Linux kernel. Docker Desktop on Windows and macOS runs a small Linux VM to provide one.

---

## Quick cheat sheet
```bash
uname -r                          # running kernel version
docker run --rm alpine uname -r   # same version: containers share the host kernel
strace -c ls                      # count the system calls a program makes
ls /proc/self/ns                  # the namespaces your shell is in
```
