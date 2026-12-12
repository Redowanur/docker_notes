# Managing Packages on Linux — [Docker] 018

- **Video:** [[Docker] 018 - Managing Packages On Linux](https://www.youtube.com/watch?v=W7uuHbEv528)
- **Channel:** Go With Habib · **Length:** 31:49 · **Playlist position:** #18
- **Language:** Bangla (with English terms). These notes are in English.
- This covers item **#3 (package manager)** from the "complete OS" list in class 015.

---

## 1. The big picture ([0:05](https://www.youtube.com/watch?v=W7uuHbEv528&t=5s))
```
 ┌──────────── Repository (remote) ─────────────┐
 │  git · vim · nano · curl · vlc · nginx · ... │
 └──────────────────────▲───────────────────────┘
                        │ fetch (by URL)
        Your machine:  Package manager (apt → dpkg)  →  installed software
```
- **Package** = a piece of software or library you install (git, curl, vim, nano, VLC, a music player...).
- **Repository** = a remote store that holds thousands of packages.
- **Package manager** = installs, uninstalls, updates, upgrades and cleans packages. It's part of every complete OS.
- **Package format** = the file format packages come in (`.deb`, `.rpm`, ...).

## 2. High-level vs low-level package managers ([2:29](https://www.youtube.com/watch?v=W7uuHbEv528&t=149s))
| Distro family | High-level | Low-level | Format |
|---|---|---|---|
| **Debian/Ubuntu** (Mint, Pop!_OS...) | `apt`, `apt-get` | `dpkg` | `.deb` |
| **Red Hat** (RHEL, CentOS, Fedora) | `yum`, `dnf` | `rpm` | `.rpm` |
| **Arch** | `pacman` | — | `.pkg.tar.zst` |
| **openSUSE** | `zypper` | `rpm` | `.rpm` |
| **Alpine** | `apk` | — | `.apk` |

- In practice: about **90% apt/apt-get**, about 10% yum, and pacman rarely. It depends on the distro you work with.

### What each level does ([8:10](https://www.youtube.com/watch?v=W7uuHbEv528&t=490s))
- **Low-level (`dpkg`)**: only **installs, unpacks or removes** the one `.deb` you give it. If a dependency is missing, it just **fails**.
- **High-level (`apt`)** does everything else, then **calls dpkg underneath** to do the actual install:
  - **resolves dependencies.** For example, if git needed vim, nano and curl, apt installs those first and then git
  - pulls packages from the repository and **caches** them
  - handles **upgrades** and keeps versions consistent

> **Note:** git doesn't actually depend on vim or nano. That was only an example to explain dependencies.

## 3. What's inside a package ([13:06](https://www.youtube.com/watch?v=W7uuHbEv528&t=786s))
- **Program**: binaries or scripts
- **Metadata**: version, **dependencies**, maintainer...
- **Install scripts**: `preinst`, `postinst`, `prerm`, `postrm` (before/after install and before/after remove)
- **Config files**

## 4. Repositories and where apt finds them ([16:25](https://www.youtube.com/watch?v=W7uuHbEv528&t=985s))
- Repositories can be **official/public** (per distro), or **private**, like a company's internal repo.
- Similar ideas: **Docker Hub** is Docker's registry, and **npmjs.com** is Node's repository.
- apt keeps the repo URLs in config files:
```bash
cat /etc/apt/sources.list                     # on Ubuntu 24.04 this points to ↓
ls  /etc/apt/sources.list.d/
cat /etc/apt/sources.list.d/ubuntu.sources    # URIs: http://ports.ubuntu.com/... (or archive.ubuntu.com)
```
- Browsing the repo URL shows `dists/` (the **indexes** apt scans quickly) and `pool/` (the actual `.deb` files).

### Ubuntu repository components ([20:34](https://www.youtube.com/watch?v=W7uuHbEv528&t=1234s))
| Component | Meaning |
|---|---|
| **main** | officially supported free software |
| **restricted** | proprietary drivers/software |
| **universe** | community-maintained open source |
| **multiverse** | software with license/legal restrictions; no official support |

- `pool/main/n/nginx/` holds files like `nginx_<version>_<arch>.deb`. They're **`.deb`** because Ubuntu is derived from **Debian**.

> **Note:** `restricted` is officially supported proprietary software (mostly drivers), not "paid" software. `multiverse` is non-free or license-restricted software, not "unmaintained junk".

## 5. Hands-on in a Docker Ubuntu container ([17:13](https://www.youtube.com/watch?v=W7uuHbEv528&t=1033s))
```bash
docker run -it ubuntu:24.04 bash
apt install curl          # ❌ "Unable to locate package curl" (empty package index)
apt update                # sync the local package index with the repo
apt install curl          # ✅ prompts Y/n → download → unpack → set up
curl http://ports.ubuntu.com/   # fetches the HTML: curl works
apt install vim           # same pattern
apt remove curl           # uninstall
apt clean                 # clear the downloaded .deb cache
apt autoremove            # remove dependencies nothing needs anymore
apt upgrade               # upgrade all installed packages
```
- When a container is **deleted**, everything installed in it is gone. In a new container you have to run `apt update` again ([28:49](https://www.youtube.com/watch?v=W7uuHbEv528&t=1729s)).
- The `ubuntu` image ships with an **empty package index** to stay small. That's why the first `apt install` fails until you run `apt update`.
- **`apt autoremove`** (the instructor wasn't sure): removes packages that were installed **automatically as dependencies** and that no installed package needs anymore.

---

## Quick cheat sheet
| Command | Purpose |
|---|---|
| `apt update` | refresh the package index from the repos |
| `apt install <pkg>` | install, with dependencies |
| `apt remove <pkg>` | uninstall |
| `apt upgrade` | upgrade installed packages |
| `apt clean` | clear the cache of downloaded `.deb` files |
| `apt autoremove` | remove dependencies no longer needed |
| `dpkg -i file.deb` | low-level install of a single `.deb` |
