# Install Docker on Windows — [Docker] 006

- **Video:** [[Docker] 006 - Install Docker on Windows](https://www.youtube.com/watch?v=_uSQUUuYjhE)
- **Channel:** Go With Habib · **Length:** 2:59 · **Playlist position:** #6
- **Language:** Bangla (with English terms). These notes are in English.

---

## Steps ([0:00](https://www.youtube.com/watch?v=_uSQUUuYjhE&t=0s))
1. Search "Docker" and open **docker.com**.
2. Skip the big "Download Docker Desktop" button on the home page, which asks you to choose AMD64 or ARM64. Go to **Developers → Documentation → Get Docker** instead.
3. Choose **Windows**, then the first option: **Docker Desktop for Windows (x86_64)**. Not the Microsoft Store one.
4. Save the installer and run it from *Downloads*.
5. In the configuration step, "Add shortcut to desktop" is optional. Wait for *Unpacking files…* → **Installation succeeded** → **Close and restart** (the PC restarts).
6. Start **Docker Desktop** from the desktop icon or the Start menu ([1:45](https://www.youtube.com/watch?v=_uSQUUuYjhE&t=105s)).
7. **Accept** the terms. **Sign in** with a Docker account, or **Skip**.
8. Wait for *Starting the Docker Engine…*. The Docker Desktop window means you're ready ([2:34](https://www.youtube.com/watch?v=_uSQUUuYjhE&t=154s)).

## Verify
```powershell
docker --version
docker run hello-world
```

> **Note:** Docker Desktop on Windows runs Linux containers inside a lightweight VM (WSL 2 backend). If the installer asks, let it enable **WSL 2**.
