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
./first-boot-setup.sh
```

That script asks you to choose the `openweb` password and enables NetworkManager and LightDM in the guest. Copy the script into the guest before running it.

## Work and session persistence

In the installed OS, each user will keep projects and saved work in their own home directory on the persistent system filesystem. The desktop, file manager and apps will use the shared workspace service in `core/workspaces/` for safe workspace manifests, checkpoints and optional cloud backup. This functionality belongs inside the OS; it is not a separate Workspace Manager web page. GitHub sync remains optional and local files must work without an account or internet connection.

## Current boundary

This milestone produces a root filesystem archive, not a bootable ISO or installer. It does not alter the build host's bootloader, partitions or operating system. Boot integration, persistent home setup, installer generation and automated image tests are still pending.
