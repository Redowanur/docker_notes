# Linux — GNU Coreutils, Desktop Environment & Shells — [Docker] 016

- **Video:** [[Docker] 016 - Linux - GNU Coreutils](https://www.youtube.com/watch?v=mWdRPr9V-pw)
- **Channel:** Go With Habib · **Length:** 44:53 · **Playlist position:** #16
- **Language:** Bangla (with English terms). These notes are in English.
- Covers items **#2 (GNU utilities)** and **#5 (desktop environment)** from the "complete OS" list in class 015.

---

## 1. GNU and Richard Stallman ([1:00](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=60s))
- **Unix** was an early OS, but it was **proprietary**: universities and companies had to pay for it.
- **Richard Stallman** wanted free software for everyone. He started the **GNU project in 1983**, launched the **Free Software Movement**, and founded the **Free Software Foundation (FSF)** to back it.
- **GNU = "GNU's Not Unix"** (a recursive acronym). The goal: build every OS component as **free software**, so anyone (students, companies, universities) can build a free OS.

### Major GNU components ([5:58](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=358s))
| Component | Purpose |
|---|---|
| **GCC** (GNU Compiler Collection) | compiles C programs into machine code |
| **glibc** (GNU C Library) | `printf`, `scanf`, `fopen`, `read`/`write`, `malloc`/`free`, `strlen`, `strcmp`, `fork`, `exec`, `exit`, `socket`, `time`... |
| **GNU coreutils** | basic commands (`ls`, `cp`, `rm`, `cat`...) |
| **GNU Bash** | the shell |
| **GDB** (GNU Debugger) | debugging |

- **Key insight** ([7:49](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=469s)): `printf` is **not part of the C language**. The C language itself is `if/else`, variables, loops, functions, structs and unions. `printf` comes from **glibc**, which makes system calls to the kernel for you. Without glibc, even "Hello World" in C won't work.
- Without GNU we wouldn't have free compilers or free operating systems.

## 2. GNU coreutils ([12:53](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=773s))
- The kernel controls the hardware, but **how does a user give it commands?**
- **Coreutils** = a set of small, separate **programs** that run in **user space** and talk to the kernel: `ls`, `cp`, `rm`, `cat`, `mv`, `mkdir`...
- Every Linux distro must ship them. That's why `ls` works the moment you install Ubuntu.

## 3. The terminal comes from the desktop environment ([17:57](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=1077s))
- To run a command you need somewhere to **type** it: the **terminal**.
- The terminal is part of the **desktop environment (DE)**.

### Desktop environment ([19:49](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=1189s))
A DE provides **everything graphical** (the GUI):
- **Terminal**
- **Window manager** (windows on the screen)
- **File explorer**
- **Taskbar / dock**, menus, profiles...

| DE | Used by | Terminal app |
|---|---|---|
| **GNOME** | Ubuntu, Fedora, Debian, RHEL, openSUSE (default) | GNOME Terminal |
| **KDE Plasma** | Kubuntu, KDE neon, Manjaro KDE, Fedora KDE | **Konsole** |
| **Aqua** (macOS, proprietary) | Mac | Terminal (Finder = file explorer, Dock, menu bar) |

- GNOME is beginner-friendly and modern, with less customization. KDE is highly customizable.
- Swap the DE on an existing distro and you've effectively made **a new distro** ([24:47](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=1487s)).

## 4. Shells: the bridge between you and the kernel ([30:22](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=1822s))
- **Shell** = a program that takes commands from the terminal, **interprets** them, and passes them to the kernel. Then it sends the output back to the terminal.
- **Terminal ≠ shell.** The terminal is the window you type in. The shell is the interpreter running inside it.

### Shell history ([34:28](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=2068s))
| Order | Shell | Year | Notes |
|---|---|---|---|
| 1 | **sh** (Bourne shell) | 1977 | Stephen Bourne, Bell Labs |
| 2 | **ksh** (Korn shell) | 1983 | David Korn, Bell Labs |
| 3 | **bash** (Bourne Again SHell) | 1989 | GNU. Bourne-compatible, with features borrowed from ksh/csh |
| 4 | **zsh** (Z shell) | 1990 | the default on macOS today |

- The two used most: **sh/bash** and **zsh**. You can switch on the fly: run `bash`, `zsh` or `sh` in a terminal, and each one interprets `ls` fine ([38:44](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=2324s)).

## 5. Full flow of `ls` ([40:30](https://www.youtube.com/watch?v=mWdRPr9V-pw&t=2430s))
```
You type "ls" in the Terminal (part of the DE)
      ↓
Shell (bash/zsh) interprets it and finds the "ls" program (coreutils)
      ↓
ls runs, makes system calls to the kernel
      ↓
Kernel uses the hardware (disk) and returns the result
      ↓
ls → shell → terminal → you see the file list
```

---

## Quick cheat sheet
- **GNU** (Stallman, 1983, "GNU's Not Unix") → GCC, glibc, coreutils, bash, GDB, all free.
- **Coreutils** = basic command programs in user space.
- **DE** = the GUI (terminal, window manager, file explorer, taskbar). GNOME / KDE / Aqua.
- **Terminal** = where you type. **Shell** = interprets the command and talks to the kernel.
- **Shell order**: sh (1977) → ksh (1983) → bash (1989) → zsh (1990).

> **Notes:**
> - `cd` is actually a **shell builtin**, not a coreutils program. `grep` is a separate GNU package. The instructor lists both as coreutils for simplicity.
> - Stallman announced GNU in 1983 and founded the FSF in 1985.
