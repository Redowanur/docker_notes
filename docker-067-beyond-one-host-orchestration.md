# Beyond One Host: Overlay Networks, Swarm & Kubernetes — [Docker] 067

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** [UDP](docker-031-udp-in-details.md) · [Data Link Frame](docker-038-data-link-layer-frame.md) · [Bridge Network](docker-056-docker-bridge-network-under-the-hood.md) · [Compose](docker-063-docker-compose.md) · [Healthchecks](docker-064-pid1-signals-restart-healthcheck-logs.md)
- **Previous:** [Debugging Containers](docker-066-debugging-containers.md)

---

Everything so far ran on **one machine**. If that machine dies, your app dies. If traffic grows 10×, one machine isn't enough. So we need many machines (**nodes**), and someone to decide **which container runs where**, restart it **somewhere else** when a node dies, and let containers on **different machines** talk as if they were on one LAN. That "someone" is an **orchestrator**. Let's understand the fundamentals before the buzzwords.

## 1. The networking problem: one LAN across many hosts
Container A on host 1 (`10.0.1.5`) wants to talk to container B on host 2 (`10.0.1.6`), on the "same" network `10.0.1.0/24`. But host 1 and host 2 are connected by a normal network (`192.168.10.11` ↔ `192.168.10.12`) that knows nothing about `10.0.1.x`.

**Solution: tunneling with an overlay network (VXLAN).** Take A's **whole Ethernet frame** ([038](docker-038-data-link-layer-frame.md)) and put it **inside a UDP packet** ([031](docker-031-udp-in-details.md)) between the two hosts:
```
 outer: [ MAC h1→h2 | IP 192.168.10.11 → 192.168.10.12 | UDP dport 4789 | VXLAN VNI 4097 |
 inner:   [ MAC A→B | IP 10.0.1.5 → 10.0.1.6 | TCP 51561→3000 | data ] ]
```
1. A sends a normal frame to B (ARP, everything: [046](docker-046-networking-inside-a-network.md)). It thinks B is on its LAN.
2. Host 1's VXLAN interface (a **VTEP**) knows "MAC B lives on host 192.168.10.12" (learned via a control plane) → wraps the frame in UDP.
3. The physical network routes a plain UDP packet from host 1 to host 2. Nothing special.
4. Host 2 unwraps it → delivers the inner frame to its local bridge → B.

**A virtual L2 switch stretched over an L3 network.** Same layers, one level deeper. (MTU note: the ~50 extra bytes of headers mean the inner MTU is ~1450.)

## 2. The scheduling problem: desired state
Orchestrators don't take orders like "start container X". You **declare the desired state**: "I want **3 replicas** of `go_server:2.0.0`, each with 256 MB, on port 80". A **control loop** runs forever:
```
loop:
  actual  = observe cluster
  desired = what the user declared
  if actual != desired: act (start / stop / move containers)
```
Node dies → actual = 2 replicas → the loop starts a 3rd on a healthy node. Healthcheck fails → replace that container. Update the image tag → **rolling update**: replace replicas one by one, rolling back if the new ones are unhealthy.

## 3. Docker Swarm: built into Docker
```bash
# on node 1
docker swarm init --advertise-addr 192.168.10.11     # prints a join command with a token
# on node 2, 3
docker swarm join --token SWMTKN-... 192.168.10.11:2377

docker network create -d overlay appnet              # VXLAN network across all nodes
docker service create --name api --replicas 3 --network appnet \
  -p 80:3000 ghcr.io/habib/go_server:2.0.0
docker service ps api                                # which node runs which replica
docker service update --image ghcr.io/habib/go_server:2.1.0 api   # rolling update
docker stack deploy -c compose.yaml myapp            # deploy a Compose file to the swarm
```
- **Routing mesh:** `-p 80` is published on **every** node. A request to any node's :80 is load-balanced (IPVS) to a healthy replica wherever it runs.
- The service name `api` resolves to a **virtual IP** that load-balances across replicas.
- Managers keep cluster state consistent using the **Raft** consensus algorithm. Run 3 or 5 managers so a majority survives failures.

## 4. Kubernetes: the same ideas, the industry standard
Kubernetes (K8s) doesn't use Docker Engine to run containers anymore. It talks to **containerd** (or CRI-O) through the CRI, and containerd uses **runc**. That's the same chain from [013](docker-013-docker-engine-internals.md) and [053](docker-053-namespaces-build-a-container-by-hand.md). **Images you build with Docker run unchanged** (they're OCI images: [062](docker-062-registries-tags-digests.md)).

Translation table from this course to Kubernetes:
| You learned | Kubernetes object |
|---|---|
| a container + things sharing its netns (`--network container:`) | **Pod**: containers sharing one network namespace + volumes |
| `--restart`, `--replicas`, rolling update | **Deployment** (→ ReplicaSet) |
| service DNS name + load balancing | **Service** (ClusterIP virtual IP + CoreDNS) |
| `-p` published port | **Service type NodePort / LoadBalancer**, **Ingress** for HTTP |
| `HEALTHCHECK` | **liveness / readiness / startup probes** (and K8s *does* restart on failure) |
| `--memory`, `--cpus` (cgroups) | `resources.requests / limits` |
| named volume | **PersistentVolumeClaim** |
| `-e`, `--env-file`, secrets | **ConfigMap**, **Secret** |
| user-defined network + overlay | **CNI plugin** (Calico, Cilium, Flannel: VXLAN/BGP/eBPF) |
| `--network` isolation | **NetworkPolicy** |

A Deployment + Service for our app:
```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: api }
spec:
  replicas: 3
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      containers:
        - name: api
          image: ghcr.io/habib/go_server:2.0.0
          ports: [{ containerPort: 3000 }]
          resources: { limits: { memory: 256Mi, cpu: 500m } }
          readinessProbe: { httpGet: { path: /healthz, port: 3000 } }
---
apiVersion: v1
kind: Service
metadata: { name: api }
spec:
  selector: { app: api }
  ports: [{ port: 80, targetPort: 3000 }]
```
Try it locally with `kind`, `minikube` or `k3d`. Every concept in it is something you already understand at the packet and kernel level.

## 5. Which one when?
| Situation | Use |
|---|---|
| one server, small app, side project | **Compose** + `restart: unless-stopped` |
| a few nodes, want simplicity, already know Compose | **Swarm** |
| teams, many services, autoscaling, cloud-managed (EKS/GKE/AKS) | **Kubernetes** |
| just run my container, no servers | managed container services (Cloud Run, ECS/Fargate, Azure Container Apps) |

## Check yourself
<details markdown="1"><summary>1. In a VXLAN overlay, which IPs does the physical network see?</summary>

Only the outer host IPs (192.168.10.x) and UDP port 4789. The container IPs are inside the payload.
</details>

<details markdown="1"><summary>2. A node with 1 of 3 replicas dies. What happens and why?</summary>

The control loop sees 2 actual replicas against 3 desired, and schedules a new one on a healthy node.
</details>

<details markdown="1"><summary>3. Which Docker flag is the closest equivalent of a Kubernetes Pod's networking?</summary>

`--network container:X`. Containers share one network namespace and reach each other on localhost.
</details>

---

## Quick cheat sheet
```bash
docker swarm init | join ; docker node ls
docker network create -d overlay NET
docker service create|ls|ps|update|rm ; docker stack deploy -c compose.yaml NAME
kubectl apply -f app.yaml ; kubectl get pods,svc ; kubectl logs ; kubectl describe pod
```
