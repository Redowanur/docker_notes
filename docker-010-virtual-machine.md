# Virtual Machine — [Docker] 010

- **Video:** [[Docker] 010 - Virtual Machine](https://www.youtube.com/watch?v=5YNAGk6zSag)
- **Channel:** Go With Habib · **Length:** 33:22 · **Playlist position:** #10
- **Language:** Bangla (with English terms). These notes are in English.
- **Prerequisite:** the instructor's prerequisite (CS fundamentals / Go) classes on processes, memory segments, kernel and system calls.

---

## 1. The physical machine ([0:47](https://www.youtube.com/watch?v=5YNAGk6zSag&t=47s))
- Hardware: **CPU** (cores/threads), **RAM**, **storage** (hard disk), **NIC**.
- Example: a CPU with 3 physical cores × 2 threads each = **6 logical ("virtual") CPUs**, so we call it a "6-core machine". Six things can run at the same time, and each can also context-switch.
- When you install an OS, its binary code is stored on disk. At boot it's loaded into **RAM**. The kernel part becomes **kernel space**, and the rest is **user space** ([4:03](https://www.youtube.com/watch?v=5YNAGk6zSag&t=243s)).

## 2. What "virtual" means ([5:46](https://www.youtube.com/watch?v=5YNAGk6zSag&t=346s))
- A drawing of you, or your Facebook profile, is "you" **logically**, but not physically.
- **Virtual = something that exists logically but has no real physical existence.**

## 3. The hypervisor ([4:52](https://www.youtube.com/watch?v=5YNAGk6zSag&t=292s))
- A **hypervisor** is software you install on the host. When it runs, it's just a **normal process** with its own code, data, stack and heap segments, scheduled by the host kernel.
- Its job: **virtualize the physical hardware**. Inside its process it creates:
  - **virtual CPU(s)**
  - **virtual RAM**
  - **virtual hard disk**
  - **virtual NIC** (network / internet bandwidth)
- It also **maps** the virtual resources onto the real ones (similar to how the Go runtime maps its logical processors onto OS threads).
- **Nobody knows the full picture:** the host kernel thinks it's just running one process, the CPU thinks it's just running the kernel's instructions, and the RAM thinks the OS is storing data in it ([9:52](https://www.youtube.com/watch?v=5YNAGk6zSag&t=592s)).

## 4. Virtual machines: computers inside a process ([12:31](https://www.youtube.com/watch?v=5YNAGk6zSag&t=751s))
- The virtual hardware the hypervisor creates is a **virtual computer = a Virtual Machine (VM)**.
- You can **install an OS on it** (e.g. Linux inside a Windows machine). That OS **has no idea it isn't running on real hardware**. Like the "maybe we're living in a simulation" idea.
- **Host OS:** the OS on the real physical machine (like the *host* body that a virus lives in) ([13:21](https://www.youtube.com/watch?v=5YNAGk6zSag&t=801s)).
- **Guest OS:** the OS installed inside a VM.
- A hypervisor can manage **many VMs** (VM1, VM2, VM3...) up to the hardware's limits. **Every VM is a full computer**: its own vCPU, vRAM, virtual disk, **its own kernel**, and its own user-space apps (Go, Python, Google Chrome...).

```
┌──────────────────────── Physical hardware (CPU · RAM · Disk · NIC) ─────────────────────┐
│  Host OS kernel  (only the kernel talks to the hardware)                                 │
│  ───────────────────────────────────────────────────────────────────────────────────── │
│  User space:  [Go app]  [Chrome]  [ Hypervisor process                              ]   │
│                                   │  ┌─VM1──────────┐ ┌─VM2──────────┐ ┌─VM3────────┐ │   │
│                                   │  │vCPU vRAM vDisk│ │vCPU vRAM vDisk│ │   ...      │ │   │
│                                   │  │Guest kernel   │ │Guest kernel   │ │            │ │   │
│                                   │  │(Linux)        │ │(Windows)      │ │ (macOS)    │ │   │
│                                   │  │apps (user sp.)│ │apps           │ │            │ │   │
│                                   │  └──────────────┘ └──────────────┘ └────────────┘ │   │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

- Apps talk to their kernel through **system calls**. The kernel is the middle layer between apps and hardware ([18:20](https://www.youtube.com/watch?v=5YNAGk6zSag&t=1100s)).
- Each guest app makes syscalls to its **guest kernel**. The guest kernel's work runs inside the hypervisor process, which the host kernel schedules on the real CPU.

## 5. Real-life example ([23:12](https://www.youtube.com/watch?v=5YNAGk6zSag&t=1392s))
- Hypervisor software: e.g. **VMware**. The instructor created 3 VMs on Ubuntu and installed Linux in each one by hand. Installing an OS in a VM takes **as long as on a real machine**, and once inside it feels like a separate computer.

## 6. Allocating resources & overcommit ([27:39](https://www.youtube.com/watch?v=5YNAGk6zSag&t=1659s))
- Host: 6 cores, 10 GB RAM, 100 GB disk.
- VM1: 4 vCPU / 4 GB / 50 GB. VM2: 4 vCPU / 8 GB / 50 GB.
- Total *virtual* = 8 cores and 12 GB, which is **more than physically exists**.
  - CPU: the 6 real cores are time-shared. The host keeps some share for itself and other apps, and the rest is split between the VMs.
  - RAM: overcommitting memory uses techniques like **memory ballooning** (the guest gives unused RAM back to the hypervisor).

## 7. Isolation ([30:54](https://www.youtube.com/watch?v=5YNAGk6zSag&t=1854s))
- **VM1 doesn't know VM2 exists**, and neither can see the other's files. Only the hypervisor knows about both.
- Use case: you're on Windows but need Linux. Install a hypervisor, create a VM, give it cores/RAM/disk, and install Linux.

## 8. Why this is in a Docker course ([32:33](https://www.youtube.com/watch?v=5YNAGk6zSag&t=1953s))
- If you "know Docker" but don't understand VMs, you only know how to use it. You don't understand what happens underneath. VMs are the base for understanding containers (next classes: 011 Container, 012 Container vs VM).

---

## Quick cheat sheet
| Term | Meaning |
|---|---|
| **Virtual** | exists logically, not physically |
| **Hypervisor** | a process that virtualizes hardware and creates/manages VMs (e.g. VMware, VirtualBox, KVM) |
| **VM** | a virtual computer: vCPU + vRAM + vDisk + vNIC + **its own kernel/OS** |
| **Host OS** | the OS on the physical machine |
| **Guest OS** | the OS inside a VM |
| **Ballooning** | a technique that lets VMs together be promised more RAM than physically exists |

> **Note:** what's shown here is a **Type-2 (hosted) hypervisor**, which runs as an app on a host OS (VMware Workstation, VirtualBox). **Type-1 (bare-metal)** hypervisors (ESXi, Hyper-V, KVM, Xen) run directly on the hardware and are what cloud providers use.
