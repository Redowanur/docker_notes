# Linux Basic Commands — [Docker] 019

- **Video:** [[Docker] 019 - Linux Basic Commands](https://www.youtube.com/watch?v=6WL7VOX55kg)
- **Channel:** Go With Habib · **Length:** 41:14 · **Playlist position:** #19
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Reading the shell prompt ([0:54](https://www.youtube.com/watch?v=6WL7VOX55kg&t=54s))
```
habiburrahman@habiburs-MacBook-Pro ~ %
└── username ─┘│└──── machine name ───┘ │ └─ prompt symbol
               @ separator              current dir (~ = home)
```
| Symbol | Meaning |
|---|---|
| `~` (tilde) | your **home directory** |
| `%` | normal user in **zsh** |
| `$` | normal user in **bash** (or sh) |
| `#` | **root** (superuser) |

- `sudo su` → become root after entering the password. The prompt changes to `#`. Type `exit` to go back.
- `sudo` = "**s**uper**u**ser **do**".

> **Note:** strictly speaking, the symbol depends on **who** you are (`#` for root) and on the shell's default prompt (`%` for zsh, `$` for bash/sh). It's a convention, not a rule; prompts can be customized.

## 2. The Linux root filesystem ([3:23](https://www.youtube.com/watch?v=6WL7VOX55kg&t=203s))
Everything starts at **`/`** (root). All Linux distros share this layout:

| Dir | Contains |
|---|---|
| `/bin` | **binaries**: basic commands (`ls`, `cat`, `mkdir`, `pwd`, `head`...) |
| `/boot` | kernel and **bootloader** |
| `/dev` | **device** files (disks, network adapters...) |
| `/etc` | system **configuration** (e.g. `/etc/apt/`) |
| `/home` | **users' home directories** (`/home/<user>`) |
| `/lib` | shared **libraries** |
| `/media`, `/mnt` | mount points for external drives |
| `/opt` | optional/third-party software |
| `/proc` | kernel and **process** info (virtual) |
| `/root` | the **root user's** home |
| `/sbin` | **system** binaries (admin tools) |
| `/tmp` | **temporary** files (cleared on reboot) |
| `/usr` | **user programs**, apps, their libraries |
| `/var` | variable data: **logs**, **cache** |

- When you type `ls`, the shell looks the program up (in `/bin`, through `$PATH`), runs it, and `ls` asks the kernel to read the directory ([20:42](https://www.youtube.com/watch?v=6WL7VOX55kg&t=1242s)).
- On macOS the user homes are in `/Users/<name>`, not `/home`.

## 3. Practice in Docker ([18:15](https://www.youtube.com/watch?v=6WL7VOX55kg&t=1095s))
```bash
docker run -it ubuntu:22.04 bash   # bash gives Tab completion; plain sh doesn't
```
- The prompt `root@<container-id>:/#` means: the root user, the container's hostname, and the `/` directory.

## 4. Navigation ([9:14](https://www.youtube.com/watch?v=6WL7VOX55kg&t=554s))
```bash
pwd          # print working directory
ls           # list
ls -l        # long listing (permissions, owner, size, date)
ls -a        # include hidden (dot) files
ls -la       # both
cd /bin      # absolute path
cd ..        # parent directory
cd .         # current directory (stays put)
cd           # → home directory
cd ~         # → home directory
cd -         # → previous directory
```
- **Absolute path** starts from `/`, e.g. `/app/habib/rahim`.
- **Relative path** starts from where you are, e.g. `../rahim` ([37:07](https://www.youtube.com/watch?v=6WL7VOX55kg&t=2227s)).
- Press **Tab** for suggestions (in bash).

## 5. Files and directories ([24:48](https://www.youtube.com/watch?v=6WL7VOX55kg&t=1488s))
```bash
mkdir app                 # new directory
mkdir -p habib/rahim      # create nested dirs (parents too)
touch a.txt               # create an empty file
cat a.txt                 # show the contents
rm a.txt                  # delete a file
rm -r habib               # delete a directory recursively
rm -rf habib              # force; no prompts (careful!)
cp file1.txt file2.txt    # copy a file
cp -r rahim ataur         # copy a directory recursively
cp file2.txt ../rahim/file3.txt   # copy using a relative path
mv file3.txt file4.txt    # move / rename
```
- `touch a.txt hello world` creates **three** files. Spaces separate arguments ([27:16](https://www.youtube.com/watch?v=6WL7VOX55kg&t=1636s)).

## 6. Writing to and viewing files ([28:04](https://www.youtube.com/watch?v=6WL7VOX55kg&t=1684s))
```bash
echo "hello world" >  a.txt   # overwrite (replaces the contents)
echo "hello world" >> a.txt   # append (adds to the end)
head -n 5 a.txt               # first 5 lines (default 10)
tail -n 2 a.txt               # last 2 lines
```
- `Ctrl+L` clears the screen.

---

## Quick cheat sheet
| # | Command | Purpose |
|---|---|---|
| 1 | `pwd` | where am I |
| 2 | `ls`, `ls -l`, `ls -a`, `ls -la` | list |
| 3 | `cd path` / `..` / `~` / `-` | move around |
| 4 | `mkdir [-p]` | make directories |
| 5 | `touch f` | create an empty file |
| 6 | `rm f`, `rm -r d`, `rm -rf d` | delete |
| 7 | `cat f` | show the file |
| 8 | `head -n N f` / `tail -n N f` | first or last N lines |
| 9 | `echo x > f` / `echo x >> f` | overwrite / append |
| 10 | `cp a b`, `cp -r d1 d2` | copy |
| 11 | `mv a b` | move / rename |

Next up: editors, redirection, searching text, users and permissions.
