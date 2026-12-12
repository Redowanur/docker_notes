# cgroups: Limiting CPU, Memory & Processes — [Docker] 054

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [Container](docker-011-container.md) · [Namespaces](docker-053-namespaces-build-a-container-by-hand.md)
- **Previous:** [Namespaces: Build a Container by Hand](docker-053-namespaces-build-a-container-by-hand.md)

---

Namespaces answer **"what can a process see?"** They don't answer **"how much can it use?"** A process in its own namespaces can still eat **all** the RAM and **all** the CPU of the host and kill every other container. Think of a hostel: everyone has their own room (namespace), but if one guy uses all the water, nobody else can shower. So we need a **meter and a limit** on each room. That's the **cgroup** (control group).

## 1. What a cgroup is
- A cgroup is a **group of processes** plus **limits and counters** the kernel enforces on that group.
- Controllers: **memory**, **cpu**, **io** (disk), **pids** (number of processes), cpuset (which cores) and others.
- The interface is a **filesystem** (Linux loves files): `/sys/fs/cgroup`. You make a folder = make a group. You write a number to a file = set a limit. You write a PID to `cgroup.procs` = put a process in the group.

Modern systems use **cgroup v2** (one unified tree):
```bash
stat -fc %T /sys/fs/cgroup      # cgroup2fs → v2
cat /proc/self/cgroup           # which group is this shell in?  0::/user.slice/...
```

## 2. Lab: make a cgroup by hand
```bash
sudo mkdir /sys/fs/cgroup/demo                 # a new group
ls /sys/fs/cgroup/demo                          # kernel auto-creates the control files
echo "50M"  | sudo tee /sys/fs/cgroup/demo/memory.max      # max 50 MB RAM
echo "50000 100000" | sudo tee /sys/fs/cgroup/demo/cpu.max # 50ms CPU per 100ms = 0.5 CPU
echo 20 | sudo tee /sys/fs/cgroup/demo/pids.max            # max 20 processes
echo $$ | sudo tee /sys/fs/cgroup/demo/cgroup.procs        # put THIS shell inside
```
Now everything started from this shell is limited:
```bash
python3 -c 'a = bytearray(200*1024*1024)'      # try 200 MB → "Killed" (OOM killer)
cat /sys/fs/cgroup/demo/memory.events          # oom_kill 1
:(){ :|:& };:                                  # fork bomb → stopped at 20 processes (don't try without pids.max!)
```
Leave the group (`echo $$ | sudo tee /sys/fs/cgroup/cgroup.procs`) and then `sudo rmdir /sys/fs/cgroup/demo`.

## 3. How the CPU limit really works
`cpu.max = "50000 100000"` means: in every **period** of 100,000 µs (100 ms), this group may run for a **quota** of 50,000 µs. If it uses its 50 ms early, the kernel **throttles** it (doesn't schedule it) until the next period starts.

```
period:  |----100ms----|----100ms----|
group:   |█████.........|█████.........|   █ = running (50ms), . = throttled
```
- `docker run --cpus=1.5` → `cpu.max = 150000 100000` (1.5 CPUs' worth of time, spread across any cores).
- `--cpu-shares` / `cpu.weight` is different: it's a **relative priority** used only when CPUs are busy, not a hard cap.
- Throttling shows up as **latency**, not errors. Check `cpu.stat` → `nr_throttled`, `throttled_usec`.

## 4. How the memory limit really works
- `memory.max` is a **hard** limit. When the group needs more and the kernel can't reclaim (free page cache etc.), the **OOM killer** kills a process in the group. In Docker: the container exits with **code 137** (128 + 9 = SIGKILL) and `docker inspect` shows `"OOMKilled": true`.
- Page cache (file data the kernel keeps in RAM) is counted too, so a container reading big files looks like it "uses" memory. The kernel will reclaim it before an OOM kill.
- `memory.high` is a soft limit: the kernel throttles and reclaims aggressively but doesn't kill.

> **Gotcha for many runtimes:** old JVMs, Node, and Go before 1.19 don't automatically size their heap to the cgroup limit. They see the **host's** RAM in `/proc/meminfo`, which isn't namespaced, and grow until they get killed. Modern Java honours cgroup limits by default. For Go, set `GOMEMLIMIT`. For Node, `--max-old-space-size`.

## 5. Docker does all of this with flags
```bash
# 256 MB RAM (no extra swap), half a CPU, at most 100 processes
docker run -d --name api \
  --memory=256m --memory-swap=256m \
  --cpus=0.5 \
  --pids-limit=100 \
  nginx

CID=$(docker inspect -f '{{.Id}}' api)
cat /sys/fs/cgroup/system.slice/docker-$CID.scope/memory.max   # 268435456  (path for systemd cgroup driver)
cat /sys/fs/cgroup/system.slice/docker-$CID.scope/cpu.max      # 50000 100000
docker stats api                       # live usage vs limit (reads these same files)
docker update --memory=512m --memory-swap=512m api   # change limits of a running container
```
**No limit = no limit.** By default a container can use all host RAM and CPU. In production, always set limits. Kubernetes "requests/limits" are cgroups underneath too.

## 6. The complete picture of a container
```
             ┌──────── one Linux kernel ─────────┐
             │                                    │
 container = │  namespaces → what it can SEE      │  (053)
             │  cgroups    → how much it can USE  │  (054)
             │  rootfs     → which files it has   │  (055)
             │  + capabilities/seccomp → what it may DO (065)
             └────────────────────────────────────┘
```

## Check yourself
<details markdown="1"><summary>1. A container exits with code 137. What probably happened?</summary>

It got SIGKILL (128 + 9), most often from the OOM killer because it hit its memory limit. Check `docker inspect -f '{{.State.OOMKilled}}'`.
</details>

<details markdown="1"><summary>2. `--cpus=1` on an 8-core host: can the container use 8 cores at once?</summary>

Yes, briefly. The quota is 100 ms of CPU time per 100 ms period, and it can be spent on several cores in parallel. The total is still capped, so it gets throttled for the rest of the period.
</details>

<details markdown="1"><summary>3. Namespaces vs cgroups in one sentence each?</summary>

Namespaces limit what a process can see. Cgroups limit how much it can use.
</details>

---

## Quick cheat sheet
| Docker flag | cgroup v2 file | Meaning |
|---|---|---|
| `--memory=256m` | `memory.max` | hard RAM cap → OOM kill (exit 137) |
| `--memory-reservation` | `memory.low` | soft guarantee |
| `--cpus=1.5` | `cpu.max` = `150000 100000` | CPU time quota |
| `--cpu-shares` | `cpu.weight` | relative priority under contention |
| `--pids-limit=100` | `pids.max` | max processes/threads |
| `--cpuset-cpus=0,1` | `cpuset.cpus` | pin to cores |
