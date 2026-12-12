# Debugging Containers Like an Engineer — [Docker] 066

- **Type:** Supplementary chapter: not from a video. Written to finish the course in the instructor's fundamentals-first style.
- **Builds on:** everything, especially [Namespaces](docker-053-namespaces-build-a-container-by-hand.md), [Bridge Network](docker-056-docker-bridge-network-under-the-hood.md), [PID 1 & Logs](docker-064-pid1-signals-restart-healthcheck-logs.md)
- **Previous:** [Container Security Fundamentals](docker-065-container-security.md)

---

The instructor's whole method is **"there is no magic, there is a reason"**. Debugging is that method applied under pressure: don't guess, **follow the layers** and check each one. This chapter is a toolbox plus a procedure.

## 1. The procedure: go layer by layer
```
Is the container running?        docker ps -a, exit code, OOMKilled         (064, 054)
  └─ What did it say?            docker logs                                 (064)
      └─ Is the process OK?      docker top / exec ps / health status
          └─ Is it listening?    ss -tlnp INSIDE: right port? 0.0.0.0?      (051)
              └─ Can I reach it from inside the netns?   curl 127.0.0.1:PORT
                  └─ From another container?  DNS name? same network?        (058)
                      └─ From the host?  -p mapping? docker port?            (057)
                          └─ From outside? firewall / cloud SG / bind IP
```
Stop at the **first layer that fails**. That's where the bug is.

## 2. Container won't start or keeps restarting
```bash
docker ps -a                                   # STATUS: Exited (137) 3 seconds ago / Restarting
docker logs --tail 50 api                      # the app's last words
docker inspect -f '{{.State.ExitCode}} OOM={{.State.OOMKilled}} Err={{.State.Error}}' api
docker events --since 10m                      # die, oom, kill, health_status events
docker run --rm -it --entrypoint sh IMG        # get a shell in the image instead of the app
```
Common causes by exit code (see [064](docker-064-pid1-signals-restart-healthcheck-logs.md)): 127 = binary not found or wrong libc, 126 = not executable, 137 = OOM, 1 = read the logs.

## 3. `exec`, `top`, `stats`, `diff`, `cp`
```bash
docker exec -it api sh                # shell inside (if the image has one)
docker exec api cat /etc/resolv.conf  # one-off commands
docker top api                        # processes, seen from the host
docker stats                          # live CPU / mem / net / IO vs limits (054)
docker diff api                       # what changed in the container layer (055)
docker cp api:/app/config.yaml .      # copy files out (or in)
docker inspect api | less             # EVERYTHING: mounts, networks, env, IPs, cmd
```

## 4. No shell? (distroless, scratch) Bring your own tools
**Option A: a debug container sharing namespaces** ([057](docker-057-port-publishing-under-the-hood.md) §6):
```bash
docker run --rm -it --network container:api --pid container:api nicolaka/netshoot
# now: ss -tlnp, curl localhost:3000, dig db, tcpdump -i eth0, ps aux (sees api's processes)
```
`nicolaka/netshoot` is packed with network tools: curl, dig, tcpdump, iperf, ss, ip, nmap...

**Option B: `docker debug`** (Docker Desktop / Docker Pro feature) attaches a toolbox shell to any container, even slim ones.

**Option C: `nsenter` from the host** ([053](docker-053-namespaces-build-a-container-by-hand.md)). It uses the host's tools inside the container's namespaces:
```bash
PID=$(docker inspect -f '{{.State.Pid}}' api)
sudo nsenter -t $PID -n ss -tlnp          # host's `ss`, container's network namespace
sudo nsenter -t $PID -n tcpdump -i eth0 -n port 3000
```

## 5. Network debugging with what you learned
| Symptom | Check (and which chapter explains it) |
|---|---|
| `connection refused` | nothing listening on that IP:port. `ss -tlnp` inside; bound to `127.0.0.1`? ([051](docker-051-loopback-interface-localhost.md)) |
| `connection reset` via `-p` | same: published port reaches eth0, app listens on lo |
| timeout | packets dropped: wrong network, firewall, `--internal`, cloud security group |
| `could not resolve host db` | not on the same **user-defined** network? typo? ([058](docker-058-user-defined-networks-docker-dns.md)) |
| container can't reach internet | `ip route` inside (default via gateway?), host `ip_forward`, MASQUERADE rule ([056](docker-056-docker-bridge-network-under-the-hood.md)) |
| works on host, not from LAN | `-p 127.0.0.1:` used? host firewall? |
```bash
docker network inspect appnet -f '{{range .Containers}}{{.Name}} {{.IPv4Address}}{{"\n"}}{{end}}'
docker exec api getent hosts db                  # DNS lookup via 127.0.0.11
sudo tcpdump -i docker0 -n -e                    # watch ARP + IP on the bridge
sudo iptables -t nat -L -n -v                    # are packets hitting the DNAT/MASQUERADE rules? (counters)
```
Packet capture is the final judge: **if tcpdump shows the SYN arriving and no SYN-ACK leaving, the problem is in the app/socket. If the SYN never arrives, it's the network.** That's the TCP handshake from [030](docker-030-tcp-in-details.md) used as a diagnostic.

## 6. Build debugging
```bash
docker build --progress=plain --no-cache .       # full output of every RUN
docker build --target build -t dbg . && docker run --rm -it dbg sh   # inspect an intermediate stage
docker history --no-trunc IMG                    # which step added what size
```
"COPY failed: file not found" → the file is outside the **context** or excluded by `.dockerignore` ([060](docker-060-dockerfile-mastery.md)).

## 7. Disk full / cleanup
```bash
docker system df                     # images, containers, volumes, build cache
docker container prune               # stopped containers
docker image prune -a                # images not used by any container
docker builder prune                 # build cache
docker volume prune                  # ⚠ unused volumes = possibly your data
```
And check log sizes in `/var/lib/docker/containers/*/*-json.log` ([064](docker-064-pid1-signals-restart-healthcheck-logs.md)).

## Practice scenario
> "My Compose app returns 502 from nginx to the api."

1. `docker compose ps`: is api up and healthy?
2. `docker compose logs api`: did it crash?
3. `docker compose exec api ss -tlnp`: listening on `0.0.0.0:3000`?
4. `docker compose exec nginx getent hosts api`: does the name resolve?
5. `docker compose exec nginx wget -qO- http://api:3000/healthz`: reachable?
6. nginx config: `proxy_pass http://api:3000;`, not `localhost`!

Each step checks **one layer**. That's the method.

---

## Quick cheat sheet
```bash
docker ps -a ; docker logs ; docker inspect ; docker events ; docker stats
docker exec -it C sh ; docker run --rm -it --network container:C --pid container:C nicolaka/netshoot
sudo nsenter -t $(docker inspect -f '{{.State.Pid}}' C) -n <cmd>
ss -tlnp · getent hosts NAME · ip route · tcpdump -i eth0 -n
docker system df ; docker system prune
```
