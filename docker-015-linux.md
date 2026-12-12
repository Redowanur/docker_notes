# Linux — [Docker] 015

- **Video:** [[Docker] 015 - Linux](https://www.youtube.com/watch?v=4cKJ7f6YCjQ)
- **Channel:** Go With Habib · **Length:** 21:33 · **Playlist position:** #15
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Why study Linux in a Docker course ([0:05](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=5s))
- The Docker Engine always runs **directly on a Linux kernel**: the host kernel on Linux, or the Docker Desktop VM's kernel on Windows/Mac.
- To really understand Docker, you have to understand what's underneath it: **Linux**.

## 2. Linux is a kernel, not an OS ([1:45](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=105s))
- **"Linux" is just a kernel.** It was never a complete operating system.
- Created by **Linus Torvalds** (Finnish-American software engineer) in **1991**, and released **free and open source**. He is still its lead developer.

## 3. Linux distributions = complete OSes ([3:24](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=204s))
- **Linux distribution ("distro")** = a **complete operating system** built **on the Linux kernel**.
- Examples: Ubuntu, Kali, Kubuntu, Fedora, Arch, Manjaro, NixOS, Linux Mint, elementary OS, Linux Lite...
- To count as a Linux distro, it **must use the Linux kernel**. That's the one thing they all share.

### What's in a complete OS ([5:01](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=301s))
1. **Linux kernel** (the core, required)
2. **GNU utilities** (coreutils)
3. **Package manager**
4. **Init system**
5. **Desktop environment**
6. **Other tools and configuration** (default file-system layout, configs...)

> Items 2–6 each get their own detailed classes next. After that, the course goes back to Docker.

- 🏢 **Foundation analogy:** a building is only as strong as its foundation (pillars under the ground). We often struggle with CS because our foundation is weak. We keep adding floors until it collapses ([5:50](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=350s)).
- The kernel is open source, so **you can build your own distro** with your own choice of utilities, package manager and so on. You can open-source it or even sell it.

## 4. Base system vs derived system ([9:05](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=545s))
- Example: Habib builds **"Habib distro"** (Linux kernel + utilities + package manager + init + desktop + configs).
- His younger brother **Oli** takes Habib's utilities, package manager, init system and configs, but writes a **new desktop environment**, themes and custom apps. That's the **"Oli distro"**.
- Both are Linux distros. **Habib is the *base* of Oli**, and Oli is **derived** from Habib ([14:06](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=846s)).
- When choosing a base, pick a **stable**, low-bug distro.

### Real example ([15:43](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=943s))
```
Debian (base)
 └── Ubuntu (derived: "Debian-based")
      ├── Linux Mint
      ├── Pop!_OS
      ├── elementary OS
      └── Zorin OS
```
- That's why **`apt`** works on Ubuntu, Mint, Pop!_OS and the rest: they all come from Debian.

### Package managers by family ([16:32](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=992s))
| Family (base) | Examples | Package manager |
|---|---|---|
| **Debian** | Ubuntu, Mint, Pop!_OS | `apt`, `apt-get`, `dpkg` |
| **Red Hat** | Fedora, CentOS, RHEL | `yum` / `dnf`, `rpm` |
| **Arch** | Arch, Manjaro | `pacman` |
| **Alpine** | Alpine Linux | `apk` |

(Package managers are explained in detail in class 018.)

## 5. What's next ([20:47](https://www.youtube.com/watch?v=4cKJ7f6YCjQ&t=1247s))
- The next classes cover items 2–6: GNU coreutils, package managers, init system, desktop environment, tools and configs.
- After that, Dockerfiles, images and Compose will feel "as easy as water".

---

## Quick cheat sheet
- **Linux** = the kernel (Linus Torvalds, 1991, open source).
- **Distro** = kernel + GNU utils + package manager + init + desktop + configs = a full OS.
- **Base → derived**: Debian → Ubuntu → Mint/Pop!_OS/elementary/Zorin.
- **Families**: Debian (apt), Red Hat (yum/dnf), Arch (pacman), Alpine (apk).
