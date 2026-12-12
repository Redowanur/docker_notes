# Managing Users, Groups & Permissions — [Docker] 020

- **Video:** [[Docker] 020 - Managing User Group & Permission](https://www.youtube.com/watch?v=6wqYiB3Cobk)
- **Channel:** Go With Habib · **Length:** 36:01 · **Playlist position:** #20
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Users ([0:05](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=5s))
- There are two kinds:
  - **root**: all powers, can do anything.
  - **normal users**: limited permissions.
- Day-to-day work is done as a **normal user**, so you can't accidentally break security-critical files.
- Practice environment: `docker run -it ubuntu:24.04 bash` (you start as root, and the prompt ends in `#`).

### Create and inspect ([2:32](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=152s))
```bash
useradd -m habib        # -m also creates /home/habib (without it: no home dir)
id habib                # uid=1001(habib) gid=1001(habib) groups=1001(habib)
cat /etc/passwd         # every user: name:x:UID:GID:...:home:shell
```
- Creating a user **automatically creates a group with the same name** (its primary group).
- `cd ~` goes to the current user's home: `/root` for root, `/home/habib` for habib.

### Switch, password, delete, lock ([6:36](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=396s))
```bash
su - habib             # switch user; the prompt changes from # to $
passwd habib           # set a password (root can do this for anyone)
userdel habib          # delete the user (the home dir stays)
userdel -r habib       # delete the user AND their home dir
usermod -L habib       # lock: the user can't log in
usermod -U habib       # unlock
```
- **root → any user: no password needed.**
- **normal → another user: needs that user's password** ([9:05](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=545s)).
- A normal user can't set another user's password without knowing the current one.

## 2. Groups ([13:15](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=795s))
```bash
groupadd admin             # create a group (root only)
cat /etc/group             # list groups → admin:x:1003:
usermod -aG admin habib    # add habib to admin (-a append, -G supplementary groups)
groups                     # groups of the current user → habib admin
id habib                   # ... groups=1001(habib),1003(admin)
groupdel faltu             # delete a group
gpasswd -d habib faltu     # remove a user from a group
```
- **Two kinds of groups:**
  - **Primary group**: the `gid=`. There's exactly one per user, and it's listed first.
  - **Secondary (supplementary) groups**: the rest of the `groups=` list.

> **Careful:** `usermod -G admin habib` **without `-a`** *replaces* all of habib's supplementary groups. Always use `-aG` to add.

## 3. Permissions ([19:54](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=1194s))
- One user can't open another user's home: `cd /home/habibur` gives **Permission denied**.

```
$ ls -l
drwxrwxr-x 2 habib habib 4096 Jan 10 10:00 files
-rw-rw-r-- 1 habib habib   12 Jan 10 10:01 a.txt
│└┬┘└┬┘└┬┘ │  └┬─┘  └┬─┘  └┬┘ └────┬─────┘ └─name
│ │  │  │  │ owner group size  modified date
│ u  g  o  link count
└ type: d = directory, - = file
```
| Letter | File | Directory |
|---|---|---|
| **r** (read) | read the contents | list the entries |
| **w** (write) | modify | create/delete entries inside |
| **x** (execute) | run as a program | enter it (`cd`) |

- The nine bits in three sets: **user (owner)** · **group** · **others**.
- In the example `-rw-rw-r--`: the owner habib can read/write, members of group habib can read/write, and everyone else can only read.

### chmod: change permissions ([26:49](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=1609s))
```bash
chmod u+x a.txt     # give the owner execute
chmod u-w a.txt     # take away the owner's write
chmod g-w a.txt     # group: remove write
chmod g-r a.txt     # group: remove read
chmod o+x a.txt     # others: add execute
```
`u` = user, `g` = group, `o` = others (`a` = all) · `+` add · `-` remove · `r w x`

### chown: change the owner ([29:14](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=1754s))
```bash
chown habibur a.txt   # ❌ "Operation not permitted" as a normal user
                      # ✅ only root can give files away
```
- That's a security rule: you can't hand someone a file (say, a virus) under their name.

### Other columns explained ([30:58](https://www.youtube.com/watch?v=6wqYiB3Cobk&t=1858s))
- **Link count**:
  - A **file** is usually `1`.
  - A **directory** is `2 + number of subdirectories`, because `.` and `..` count. An empty dir shows 2, and one subdirectory makes it 3.
- **Size**:
  - A directory entry is typically **4096 bytes** (one block), however much it contains.
  - A file shows its contents in bytes: `echo "hello world" > a.txt` gives **12 bytes** (11 characters + a newline).

---

## Quick cheat sheet
| Task | Command |
|---|---|
| add a user with a home dir | `useradd -m NAME` |
| user info | `id NAME` · `cat /etc/passwd` |
| switch user | `su - NAME` |
| set a password | `passwd NAME` |
| delete a user (+home) | `userdel [-r] NAME` |
| lock / unlock | `usermod -L` / `usermod -U` |
| create / delete a group | `groupadd G` / `groupdel G` |
| add a user to a group | `usermod -aG G NAME` |
| remove a user from a group | `gpasswd -d NAME G` |
| my groups | `groups` |
| permissions | `chmod u+x,g-w,o-r FILE` (also numeric: `chmod 754 FILE`) |
| ownership (root) | `chown USER[:GROUP] FILE` |

Linux topics still open after this class: processes, environment variables, chaining commands. The instructor asks whether to cover those or move on to Docker.
