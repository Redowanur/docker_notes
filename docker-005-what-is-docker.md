# What Is Docker — [Docker] 005

- **Video:** [[Docker] 005 - What Is Docker](https://www.youtube.com/watch?v=I62nYMQyz48)
- **Channel:** Go With Habib · **Length:** 41:05 · **Playlist position:** #5
- **Language:** Bangla (with English terms). These notes are in English.

---

## 1. Why learn Docker ([0:00](https://www.youtube.com/watch?v=I62nYMQyz48&t=0s))
- If you want to be a **DevOps engineer** (even as a fresher), Docker is **mandatory**.
- For software engineers, **advanced engineering starts with Docker**.

## 2. The shipping story: before containers ([0:47](https://www.youtube.com/watch?v=I62nYMQyz48&t=47s))
- Ships used to be loaded **by hand**: barrels, boxes, sacks and nets were carried or dragged on board by large crews of workers, then unloaded the same way.
- Problems:
  - **Slow**: loading and unloading took a long time.
  - **Expensive**: you needed many workers.
  - **Damage / loss**: goods often broke or went missing.
  - **Bad packing**: odd-shaped items can't be stacked or tied down well. How much fits depends on how skilled the packer is.
  - Every **truck** was different too, so moving goods from the port was another manual job.

## 3. The container revolution (1950s) ([4:55](https://www.youtube.com/watch?v=I62nYMQyz48&t=295s))
- **Malcom McLean**, an American entrepreneur, invented the modern **shipping container** (first used in **1956**).
- A container is a **standard-sized steel box** (e.g. 20 ft / 40 ft). Put *anything* inside: sacks, barrels, whatever.
- Benefits:
  - **Cranes** load and unload whole containers, so it's **fast**.
  - **Cheap**: one machine replaces many workers.
  - Containers **stack neatly**, so more fits on a ship.
  - **Safe**: too heavy to steal and hard to damage.
  - **Trucks and freight trains are built to fit the standard size.** A container goes from ship → port → truck (e.g. Chattogram port → a Dhaka warehouse) without being unpacked.

## 4. Where the name "Docker" comes from ([12:27](https://www.youtube.com/watch?v=I62nYMQyz48&t=747s))
- **Dock** = a port or wharf (জাহাজঘাট).
- **Docker** = *a person who loads and unloads goods (containers) from ships at a dock.*
- "Docker" is the **British** word. Americans say **longshoreman** or **stevedore**. Tech chose "Docker" because it's short and easy to say.

## 5. The problem Docker solves: "it works on my machine" ([17:29](https://www.youtube.com/watch?v=I62nYMQyz48&t=1049s))
- You build an app with **Python 1.2**, but your friend has **Python 3.1**, so the app breaks (different syntax).
- Same Python version but **Windows vs Ubuntu**, and some function or API behaves differently.
- It works on your laptop and your manager's laptop, but **on the server it breaks or "behaves like a ghost"** and nobody knows why.
- This used to happen **at every company, to every engineer**.

## 6. History of Docker ([21:42](https://www.youtube.com/watch?v=I62nYMQyz48&t=1302s))
- **Solomon Hykes** founded **dotCloud** (around 2010).
- His team built an **internal tool** for their own use.
- **2013:** at a conference he got just a **5-minute talk slot** to demo it. The demo **blew everyone's mind**.
- That same month it was **open-sourced** as **Docker**.
- Docker became so popular that dotCloud **renamed itself Docker, Inc.**

## 7. What Docker actually is ([15:49](https://www.youtube.com/watch?v=I62nYMQyz48&t=949s))
- **Docker is not a single tool. It's a platform.** It provides many tools and technologies.
- Like a dock worker, **Docker loads and unloads containers**.
- **What's inside a container** ([26:44](https://www.youtube.com/watch?v=I62nYMQyz48&t=1604s)):
  - the **OS environment**
  - your **software**
  - **all its dependencies**

  Everything is packaged together.
- **The "ship" = your computer or server.** Docker loads many containers onto it.
- Containers are **isolated**. An app that needs Python 1.2 and another that needs Python 3.1 can run **side by side** in separate containers without clashing ([28:24](https://www.youtube.com/watch?v=I62nYMQyz48&t=1704s)).

### Images ([29:12](https://www.youtube.com/watch?v=I62nYMQyz48&t=1752s))
- Take a **"snapshot"** of a working container and you get an **image**.
- Give the image to a friend. They run it with Docker and get **exactly the same container**, whether they're on Windows, Linux or Mac.
- → Nobody can say "works on my machine" anymore. **If it works in the container, it works everywhere.**

| Shipping world | Tech world |
|---|---|
| Dock worker (docker) | **Docker** (the platform) |
| Shipping container | **Container** (app + deps + OS environment) |
| Ship | Your computer / server |
| Trucks distributing containers anywhere | Images shared and run on **any server** |

## 8. Fun facts & why it matters ([36:43](https://www.youtube.com/watch?v=I62nYMQyz48&t=2203s))
- **The logo** is a **whale carrying containers**. It's the "docker" that carries containers. (Joke: like a whale, Docker is huge and can eat your RAM and CPU.)
- Big tech (Google, Apple, Microsoft) and practically every company uses Docker.
- Without Docker, **Kubernetes (2014, from Google)** might never have happened. Without Kubernetes, today's large-scale services (ChatGPT, YouTube uploads and streaming) wouldn't be possible.
- **Course roadmap:** containers → images → Docker internals → virtual machines. After Docker: microservices and Kubernetes.
- Motivation from the instructor: learning Docker gives your career (and salary) a big push.

> **Notes:**
> - Strictly speaking, a container **shares the host's kernel**. It packages the OS *userland/filesystem*, not a full OS. Later classes (009–012) explain this.
> - Today, Kubernetes runs containers through runtimes like containerd. It no longer needs Docker itself, but it grew out of the Docker ecosystem.
> - The 2013 talk was a 5-minute lightning talk at **PyCon 2013**.

---

## Quick cheat sheet
- **Docker** = a platform that packages apps into **containers** and runs them anywhere.
- **Container** = app + dependencies + OS environment, isolated from other containers.
- **Image** = a snapshot/template of a container, shared to recreate the exact same container.
- **Origin** = dock worker → loads and unloads shipping containers. Whale logo.
- **Creator** = Solomon Hykes (dotCloud → Docker, Inc.), open-sourced in 2013.
