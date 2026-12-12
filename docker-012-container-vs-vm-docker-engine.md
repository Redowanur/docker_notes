# Container vs Virtual Machine | Docker Engine — [Docker] 012

- **Video:** [[Docker] 012 - Container Vs Virtual Machine | Docker Engine](https://www.youtube.com/watch?v=HWt2IXk59aw)
- **Channel:** Go With Habib · **Length:** 21:29 · **Playlist position:** #12
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. VM vs Container ([0:51](https://www.youtube.com/watch?v=HWt2IXk59aw&t=51s))

**Virtual machine** (recap from 010)
- The hypervisor (a process on the host) virtualizes CPU, RAM and disk → one or more VMs.
- Each VM has a **separate guest OS** (Windows, macOS, Linux...).
- Each VM has a **separate kernel**. It does **not** reuse the host kernel.

**Container** (recap from 011)
- **No guest OS and no kernel of its own.**
- Every container **shares the host OS's kernel**.

| | Virtual Machine | Container |
|---|---|---|
| Guest OS | ✅ its own | ❌ none |
| Kernel | ✅ its own | ❌ **shares the host kernel** |
| Isolation via | hypervisor + virtual hardware | **namespaces + cgroups** |
| Weight | heavy (a full OS install) | light |

## 2. Docker Engine: how Docker relates to all this ([3:18](https://www.youtube.com/watch?v=HWt2IXk59aw&t=198s))
- The **most important part of Docker is the Docker Engine**.
- The Docker Engine **creates containers** using **namespaces + cgroups**: a new namespace for each container, with cgroup limits on disk, RAM and CPU.
- It can create 10, 100 or 500 containers. **Many containers, one kernel.**
- Its job: **create, start, run, stop and delete containers** ([11:44](https://www.youtube.com/watch?v=HWt2IXk59aw&t=704s)).

### Terms
- **Host machine:** your physical computer.
- **Host OS:** the OS installed on it.

## 3. Case 1: the host OS is Linux ([7:35](https://www.youtube.com/watch?v=HWt2IXk59aw&t=455s))
- All Linux distros (Ubuntu, Fedora, Arch, Mageia, Kubuntu...) share the same **Linux kernel**, which has **namespaces and cgroups**.
- The Docker Engine uses the **host kernel directly** to make containers. No extra layer is needed.

```
Hardware → Linux kernel (host OS) → Docker Engine → [C1] [C2] [C3]
```

## 4. Case 2: the host OS is Windows or macOS ([13:21](https://www.youtube.com/watch?v=HWt2IXk59aw&t=801s))
- The Windows and macOS kernels are different and **don't have Linux namespaces or cgroups**, so the Docker Engine **can't use them directly**.
- Solution: **Docker Desktop**, which is installed along with Docker on Windows and Mac.
  1. Docker Desktop creates a **lightweight virtual machine**.
  2. Inside it, it installs a **minimal Linux**: just enough to get a Linux kernel.
  3. The **Docker Engine runs on that Linux kernel** and creates containers with namespaces + cgroups.
- The Docker Engine **doesn't know** that the real host is Windows or Mac. It thinks it's on Linux.
- The VM adds a layer and is slightly slower, but it's so light you don't notice.

```
Hardware → Windows/macOS → Docker Desktop VM (tiny Linux kernel) → Docker Engine → [C1] [C2] [C3]
```

> This is why the earlier classes covered the **kernel**, **VMs** and **containers** first. Docker on Windows and Mac uses all three.

## 5. Docker Desktop notes ([19:07](https://www.youtube.com/watch?v=HWt2IXk59aw&t=1147s))
- Docker Desktop is mainly for **Windows and Mac**. A Linux version exists, but the instructor says it often doesn't work well.
- It provides a **GUI**, but this course will mostly use the **command line**.

## 6. Study tip from the instructor ([12:33](https://www.youtube.com/watch?v=HWt2IXk59aw&t=753s))
- **Write about what you learn** (blogs, LinkedIn posts). Writing for others makes you more careful and helps you understand it much better. You remember what you write far longer than what you only read.

---

## Quick cheat sheet
- **VM** = its own OS + its own kernel. **Container** = shares the host kernel.
- **Docker Engine** = creates and manages containers via namespaces + cgroups.
- **Linux host** → the engine uses the host kernel directly.
- **Windows/Mac host** → Docker Desktop starts a tiny Linux VM, and the engine runs inside it.
