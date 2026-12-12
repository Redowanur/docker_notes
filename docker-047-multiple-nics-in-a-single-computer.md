# Multiple NICs in a Single Computer — [Docker] 047

- **Video:** [[Docker] 047 - Multiple NICs In A Single Computer](https://www.youtube.com/watch?v=4Lyk-z1x_54)
- **Channel:** Go With Habib · **Length:** 25:14 · **Playlist position:** #48
- **Language:** Bangla (with English terms). These notes are in English.
- **Previous:** [Networking Inside a Network](docker-046-networking-inside-a-network.md)

---

## 1. What a NIC does ([0:05](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=5s))
- The OS walks the data down L7 → L1 and hands **bits** to the NIC.
- The NIC's job is just **send and receive**:
  - **Ethernet**: bits become **electrical signals** on the cable.
  - **Wi-Fi**: bits become **electromagnetic (radio) signals**.
- The signal reaches the router box. Its **switch part** decides whether the frame goes to the real router or to another host ([3:19](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=199s)).
- So far we assumed **one NIC per computer**. Real machines often have **several**, and that changes the whole picture ([4:08](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=248s)).

## 2. PCI: Peripheral Component Interconnect ([4:08](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=248s))
The instructor's breakdown, using a road analogy:
| Word | Meaning in the analogy |
|---|---|
| **Peripheral** | the road / path |
| **Component** | the houses on the road (my house, your house...) |
| **Interconnect** | everyone can reach everyone via the road |

- On a **motherboard** ([7:53](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=473s)) there are slots for the CPU, RAM, graphics card, USB, Ethernet and so on. The copper traces between them are the "paths", and a **bus** is a shared line connecting components.
- There can be several buses (bus 0, 1, 2...), each with slots (slot 0, 1, 2...). Devices are addressed by **bus + slot**, which is why Linux names NICs like `enp0s3` = **e**thernet, **p**ci bus **0**, **s**lot **3** ([13:44](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=824s)).

> **Precision:** **PCI / PCIe** is a specific **expansion-bus standard** for add-in cards (NICs, GPUs, storage). RAM and the CPU sit on their own dedicated buses, and USB is a separate bus whose controller usually sits on PCIe. "Peripheral" literally means a device *around* the core system (CPU + memory), not "a path".

## 3. Many NICs at once ([14:33](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=873s))
- A desktop with no Wi-Fi: plug in a **USB Wi-Fi adapter**. Or use the Ethernet port with a cable to the router ([15:22](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=922s)).
- A laptop can have **built-in Wi-Fi + a USB Wi-Fi adapter + an Ethernet cable** = **3 network interfaces** ([16:57](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=1017s)).

## 4. One computer, many networks, many IPs ([17:46](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=1066s))
- Each NIC runs **DHCP (DORA) on its own** with whatever router it's attached to:
```
             ┌── NIC1 (Ethernet)  ── Router 1 ── net 192.168.1.0/24 → IP 192.168.1.2
 [ Laptop ]──┼── NIC2 (USB Wi-Fi) ── Router 2 ── net 192.168.2.0/24 → IP 192.168.2.2
             └── NIC3 (built-in)  ── Router 3 ── net 192.168.3.0/24 → IP 192.168.3.2
```
- So a single computer can have **3 IPs and sit in 3 networks**. Each router only knows that one host joined *its* network; it doesn't know about the others ([20:14](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=1214s)).

> **Key insight:** an IP address belongs to an **interface**, not to a "computer".

## 5. The problem ([22:42](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=1362s))
- The app sends data to a host on network 2. The OS builds the packet L7 → L2 and turns it into bits. **Which NIC should it hand them to?**
- Pick the wrong one and the frame lands in a network where no host matches the IP or MAC.
- The answer (the **routing table**) comes over the next two classes ([24:24](https://www.youtube.com/watch?v=4Lyk-z1x_54&t=1464s)).

---

## Quick cheat sheet
| Concept | Note |
|---|---|
| NIC | send/receive; electrical (Ethernet) or radio (Wi-Fi) |
| PCI/PCIe | expansion bus; devices identified by bus/slot |
| Multiple NICs | each gets its own IP via DHCP from its own network |
| Open question | how does the OS choose the outgoing NIC? → routing table (049, 050) |

```bash
ip -br link            # list interfaces: lo, enp0s3, wlp2s0, docker0, veth...
ip -br addr            # each interface's own IP
lspci | grep -i -E 'net|eth'   # NICs on the PCI bus
```
