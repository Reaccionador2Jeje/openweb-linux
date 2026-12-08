# Local Edition

The Local Edition bootstrap creates an Ubuntu 24.04 Noble amd64 root filesystem with an XFCE desktop, Xorg, LightDM, NetworkManager and common command-line tools.

## Build

On Debian/Ubuntu amd64:

```sh
sudo apt-get update
sudo apt-get install -y debootstrap zstd ca-certificates systemd
sudo ./local/build-rootfs.sh
```

Output:

- `dist/openweb-ubuntu-noble-amd64.tar.zst`
- matching SHA-256 checksum file

The image includes a regular `openweb` desktop account in the `sudo` group. Its password is locked in the archive so no shared/default password is shipped. After booting the root filesystem in a suitable guest or image environment, open a root console and run the setup script:

```sh
sudo ./first-boot-setup.sh
```

That script asks you to choose the `openweb` password and enables NetworkManager and LightDM in the guest. Copy the script into the guest before running it.

## Current boundary

This milestone produces a root filesystem archive, not a bootable ISO or installer. It does not alter the build host's bootloader, partitions or operating system. Boot integration, installer generation and automated image tests are still pending.
