# Namespaces: Build a Container by Hand — [Docker] 053

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [What Is Kernel](docker-009-what-is-kernel.md) · [Container](docker-011-container.md) · [Docker Engine Internals](docker-013-docker-engine-internals.md) · [Loopback](docker-051-loopback-interface-localhost.md)
- **Previous:** [External Networking & NAT](docker-052-external-networking-nat.md)

---

In [011](docker-011-container.md) we said **container = namespace + cgroup**, an isolated, limited process. Most people memorise this line and never feel it. Today we'll **make a container ourselves, without Docker**, using plain Linux commands. After this, `docker run` will never be magic again.

> Run these labs on a Linux machine or VM (as root / with sudo). On macOS or Windows, Docker Desktop runs a Linux VM. Use `docker run -it --privileged ubuntu` as a playground.

## 1. First, feel the problem
On a normal Linux system, every process sees **everything**:
```bash
ps aux | wc -l        # all processes of all users
hostname              # one hostname for the whole machine
ip -br link           # all NICs
ls /                  # one filesystem tree
```
If I run your app and my app on the same machine, they see each other's processes, share port 3000 (only one can bind it!), share `/etc`, share the hostname. A container fixes this: each app gets **its own view** of the system. The kernel feature that gives "own view" is the **namespace**.

## 2. What a namespace is
A namespace wraps one kind of global resource so that processes inside it see **their own private copy**. The kernel is still **one** kernel ([009](docker-009-what-is-kernel.md)). It just shows different processes different "worlds".

| Namespace | Isolates | Inside the container you see... |
|---|---|---|
| **PID** | process IDs | your app is **PID 1**; you can't see host processes |
| **NET** | NICs, IPs, routing table, ports, iptables | own `lo`, own `eth0`, own port 3000 |
| **MNT** | mount points (filesystem view) | own `/` (the image's files) |
| **UTS** | hostname | own hostname (the container ID) |
| **IPC** | shared memory, message queues | own IPC objects |
| **USER** | user/group IDs | root inside can be a normal user outside |
| **CGROUP** | view of `/sys/fs/cgroup` | own cgroup root |

Every process belongs to one namespace of each type. Look:
```bash
ls -l /proc/$$/ns        # $$ = this shell. Each link = one namespace (with an inode number)
# net -> 'net:[4026531840]'  pid -> 'pid:[4026531836]' ...
```
Two processes with the same number for `net` share a network stack. Different numbers mean different worlds.

## 3. Lab: PID + UTS + MNT with `unshare`
`unshare` = "run a program in **new** namespaces".
```bash
sudo unshare --pid --fork --mount-proc --uts --mount bash
# now inside:
hostname my-container && hostname      # changed only here
ps aux                                 # only 2 processes! bash is PID 1
echo $$                                # 1
```
Open a second terminal on the host: `hostname` is unchanged, and `ps aux | grep bash` shows your "container" bash with a **normal big PID** like 48213. **Same process, two PIDs**: 1 inside, 48213 outside. That's the PID namespace.

`--mount-proc` remounts `/proc` so `ps` (which reads `/proc`) shows only the new PID namespace.

## 4. Lab: give it its own filesystem (MNT + chroot)
A container image is basically **a folder with a Linux filesystem inside** (we'll see layers in [055](docker-055-image-layers-overlayfs.md)). Let's borrow one from Docker:
```bash
mkdir -p ~/rootfs
docker export $(docker create alpine) | tar -C ~/rootfs -xf -
ls ~/rootfs            # bin etc home lib ... a whole Alpine Linux!

sudo unshare --pid --fork --mount --uts \
     chroot ~/rootfs /bin/sh -c 'mount -t proc proc /proc && hostname box && exec /bin/sh'
cat /etc/os-release    # Alpine! even if your host is Ubuntu
ps                     # PID 1 = sh
```
Same **host kernel** (`uname -r` prints the host's version, remember [012](docker-012-container-vs-vm-docker-engine.md)), different **userland**. That's why an Ubuntu host can run an Alpine container, but a Linux host can't run a Windows container: there's only one kernel.

> Docker uses `pivot_root` rather than `chroot` (harder to escape), but the idea is the same: change what `/` means for this process.

## 5. Lab: give it its own network (NET namespace + veth)
Now the networking we learned pays off. A new network namespace starts **completely empty**: only a `lo` that is down. No NIC, no routes.

```bash
sudo ip netns add box1
sudo ip netns exec box1 ip addr        # only "lo", state DOWN
sudo ip netns exec box1 ping -c1 8.8.8.8   # "Network is unreachable": routing table is empty!
```

How do we connect it? We need a **cable**. Linux has a virtual cable called a **veth pair**: two virtual NICs connected back to back. Whatever goes in one end comes out the other.

```
  host namespace                         box1 namespace
  ┌───────────────────┐   virtual cable  ┌────────────────────┐
  │ veth-host 10.0.0.1 ├═════════════════┤ veth-box 10.0.0.2  │
  └───────────────────┘                  └────────────────────┘
```
```bash
sudo ip link add veth-host type veth peer name veth-box   # make the cable
sudo ip link set veth-box netns box1                       # push one end into box1
sudo ip addr add 10.0.0.1/24 dev veth-host
sudo ip link set veth-host up
sudo ip netns exec box1 ip addr add 10.0.0.2/24 dev veth-box
sudo ip netns exec box1 ip link set veth-box up
sudo ip netns exec box1 ip link set lo up

ping -c1 10.0.0.2                         # host → box1 ✔
sudo ip netns exec box1 ip route          # 10.0.0.0/24 dev veth-box (auto-added "connected" route)
```
Think like [046](docker-046-networking-inside-a-network.md): the host pings `10.0.0.2` → routing table says `10.0.0.0/24 dev veth-host` → **ARP** for `10.0.0.2` over the veth → box1 replies with its MAC → ICMP goes through. Same rules, virtual cable.

### Now let box1 reach the internet
Use what we learned in [052](docker-052-external-networking-nat.md): the host becomes the router.
```bash
sudo ip netns exec box1 ip route add default via 10.0.0.1     # gateway = host
sudo sysctl -w net.ipv4.ip_forward=1                           # host forwards packets
sudo iptables -t nat -A POSTROUTING -s 10.0.0.0/24 -j MASQUERADE   # SNAT out
sudo ip netns exec box1 ping -c1 8.8.8.8                       # ✔ (DNS needs /etc/netns/box1/resolv.conf)
```
Default route, forwarding, masquerade. **This is exactly what Docker does for every container.** In [056](docker-056-docker-bridge-network-under-the-hood.md) we'll add a bridge (a virtual switch) so many containers can share one network.

## 6. Proof that Docker is doing the same thing
```bash
docker run -d --name web nginx
PID=$(docker inspect -f '{{.State.Pid}}' web)    # the container's PID 1, seen from the host
sudo ls -l /proc/$PID/ns                          # different inode numbers than your shell
sudo nsenter -t $PID -n ip addr                   # enter ONLY its net namespace: eth0 172.17.0.x
sudo nsenter -t $PID -u hostname                  # its hostname = container ID
ps -o pid,cmd -p $PID                             # on the host it's just a normal process: nginx
```
`nsenter` = enter existing namespaces. `docker exec` does the same thing.

**A container is a normal Linux process that the kernel shows a private world to.** No VM, no hypervisor, no magic.

## 7. Who does this in Docker?
Recall the chain from [013](docker-013-docker-engine-internals.md): `docker` CLI → `dockerd` → `containerd` → **`runc`**. `runc` is the small program that actually calls the kernel (`clone()` with `CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS | ...`, then `pivot_root`, then cgroups, then `exec` your CMD). What we did by hand with `unshare` and `ip netns` is what `runc` does in a few milliseconds.

## Try it yourself: cleanup
```bash
sudo ip netns del box1          # deleting the namespace also deletes veth-box (and its peer)
sudo iptables -t nat -D POSTROUTING -s 10.0.0.0/24 -j MASQUERADE
docker rm -f web
```

## Check yourself
<details markdown="1"><summary>1. Inside a container, `ps` shows the app as PID 1. On the host it's PID 48213. Which is true?</summary>

Both. It's one process with one ID per PID namespace it belongs to.
</details>

<details markdown="1"><summary>2. A fresh network namespace can't ping anything, not even itself. Why?</summary>

It only has a `lo` interface, and that `lo` is DOWN. It has no routes and no NICs until you bring `lo` up and add something like a veth.
</details>

<details markdown="1"><summary>3. Why can't a Linux host run a Windows container natively?</summary>

Namespaces isolate views, but every container shares the host kernel. Windows binaries need a Windows kernel.
</details>

---

## Quick cheat sheet
```bash
ls -l /proc/$$/ns                          # namespaces of a process
unshare --pid --fork --mount-proc --uts bash   # new namespaces
ip netns add X ; ip netns exec X cmd       # named net namespaces
ip link add a type veth peer name b        # virtual cable
nsenter -t <pid> -n -u -m -p               # enter a container's namespaces
lsns                                       # list all namespaces on the host
```
