# Local Edition

The first Local Edition milestone builds an Ubuntu 24.04 Noble root filesystem archive with XFCE, XFCE Terminal, LightDM, NetworkManager and common command-line tools.

## Build

On Debian/Ubuntu amd64:

```sh
sudo apt-get update
sudo apt-get install -y debootstrap zstd ca-certificates
sudo ./local/build-rootfs.sh
```

Output:

- `dist/openweb-ubuntu-noble-amd64.tar.zst`
- matching SHA-256 checksum file

The build script refuses to overwrite an existing build directory and does not modify the host's bootloader, partitions or operating system. The archive is not yet a bootable installer or a complete desktop. XFCE, user creation, service setup, boot integration and ISO generation are later milestones.
