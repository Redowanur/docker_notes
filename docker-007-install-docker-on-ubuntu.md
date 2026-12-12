# Install Docker on Ubuntu — [Docker] 007

- **Video:** [[Docker] 007 - Install Docker on Ubuntu](https://www.youtube.com/watch?v=YFwGu-Mf8qU)
- **Channel:** Go With Habib · **Length:** 6:29 · **Playlist position:** #7
- **Language:** Bangla (with English terms). These notes are in English.

---

Demo machine: **Ubuntu 24.04** (the video says "24.05"), installed from the terminal. The exact commands are in the video description. The ones below follow Docker's official apt instructions.

## 1. Update & install dependencies ([0:48](https://www.youtube.com/watch?v=YFwGu-Mf8qU&t=48s))
```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl
```

## 2. Add Docker's official GPG key ([1:36](https://www.youtube.com/watch?v=YFwGu-Mf8qU&t=96s))
```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

## 3. Add the Docker repository ([2:30](https://www.youtube.com/watch?v=YFwGu-Mf8qU&t=150s))
```bash
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
  https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

## 4. Install Docker Engine + CLI + plugins
```bash
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```
This installs the engine, the **CLI**, **containerd**, **buildx** (builder) and **compose**.

## 5. Run Docker without `sudo` (optional but recommended) ([3:35](https://www.youtube.com/watch?v=YFwGu-Mf8qU&t=215s))
```bash
sudo groupadd docker          # may already exist
sudo usermod -aG docker $USER
newgrp docker                 # or log out and back in
```

## 6. Test it ([4:25](https://www.youtube.com/watch?v=YFwGu-Mf8qU&t=265s))
```bash
docker run hello-world        # image not found locally → pulled → "Hello from Docker!"
docker run -d -p 8080:80 nginx
```
- Open **http://localhost:8080** → *Welcome to nginx!* ([5:15](https://www.youtube.com/watch?v=YFwGu-Mf8qU&t=315s))

## 7. Manage the container
```bash
docker ps                     # list running containers (ID, created, status "Up 30 seconds")
docker stop <container-id>    # stop it
docker ps                     # now empty
```

| Command | What it does |
|---|---|
| `docker run hello-world` | checks the install works |
| `docker run -d -p 8080:80 nginx` | runs nginx in the background, host port 8080 → container port 80 |
| `docker ps` | lists running containers |
| `docker stop <id>` | stops a container |
