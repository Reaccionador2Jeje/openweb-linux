# OpenWeb Linux

**OpenWeb Linux is an Ubuntu-based operating system with two editions: Web and Local/ISO.** It is being built as an actual operating system, not as a collection of standalone web tools.

> **Development status:** the Web Edition now has an experimental x86-64 browser boot interface configured for Xubuntu 24.04 XFCE. Runtime delivery, browser compatibility, guest networking and persistent guest storage still require validation. The Local Edition currently produces a root filesystem archive, not a bootable ISO.

## Product goals

- **Ubuntu base:** Ubuntu Noble 24.04 LTS userspace and packages.
- **Web Edition:** boot a real Linux environment inside the browser using WebAssembly x86-64 emulation. No permanently running terminal server is required.
- **Local Edition / ISO:** install and run the same system locally with native Linux processes and filesystem access.
- **Integrated work saving:** projects, files, settings and restorable session checkpoints are features of the operating system itself. There is no separate Workspace Manager website.
- **Local-first storage:** work is saved to the OS's own persistent storage. The Web Edition will use browser-managed virtual disk storage; the ISO edition will use its installed filesystem.
- **Optional GitHub cloud save:** users may connect GitHub to back up and restore selected projects and checkpoints across devices. This is not the Linux login and is never required to boot or use the OS.
- **No mandatory hosted backend:** remote services may be optional, never a prerequisite for basic local use or browser boot.

## Start Web Edition

Open [OpenWeb Linux Web Edition](web/). The current prototype boots the official Xubuntu 24.04.5 Minimal amd64 live image in a browser-hosted x86-64 emulator. The guest uses XFCE and runs locally in WebAssembly; it is not a remote desktop.

The first boot streams an approximately 3 GB ISO, so use a stable connection and keep the tab open. The default virtual RAM is 1536 MiB. On low-memory computers the experience may be slow or the browser may terminate the tab. Guest networking and persistent disk/session saving are not yet connected. The emulator assets are currently loaded from the upstream v86_64 GitHub Pages deployment; a stable release must pin, review and host its own build.

## Editions

| Edition | Execution | Persistence | Status |
|---|---|---|---|
| Web | Browser-side x86-64 emulator / WebAssembly | Guest virtual disk integration pending | Experimental boot prototype |
| Local / ISO | Native Ubuntu-based Linux | Installed filesystem | Rootfs bootstrap |
| Remote (optional) | User-managed host, if explicitly configured | Host-managed | Legacy integration only |

## Repository layout

```text
core/       Shared OS services, workspace persistence and session data
shared/     Cross-edition release and package configuration
web/        Browser OS interface, emulator integration and guest profiles
local/      Native Linux bootstrap, installer and ISO tooling
assets/     Desktop artwork, icons and boot assets
scripts/    Build, validation and release tooling
backend/    Legacy optional remote terminal backend
docs/       Architecture and development documentation
```

## Local Ubuntu root filesystem

On a Debian/Ubuntu x86_64 build machine:

```sh
sudo apt-get update
sudo apt-get install -y debootstrap zstd ca-certificates systemd
sudo ./local/build-rootfs.sh
```

The script creates a compressed Ubuntu 24.04 (Noble) root-filesystem archive under `dist/`. It does not overwrite the host OS, repartition disks, or install a bootloader. This is not yet a bootable ISO.

Optional build settings:

```sh
OPENWEB_SUITE=noble OPENWEB_ARCH=amd64 OPENWEB_MIRROR=https://archive.ubuntu.com/ubuntu ./local/build-rootfs.sh
```

## Integrated work and session persistence

The shared persistence implementation lives in [core/workspaces](core/workspaces/). It is an OS subsystem/library, not a standalone user-facing website. The Web Edition must connect it to a persistent guest virtual disk; the Local Edition must connect it to the installed user's home/workspace directories.

GitHub synchronization is a separate optional adapter. It will be called from the operating system's account/settings and workspace interfaces after secure GitHub authorization is implemented. See [docs/GITHUB_SYNC.md](docs/GITHUB_SYNC.md).

## Development principles

1. Keep Web Edition execution inside the browser; do not route terminal I/O to a hosted server.
2. Integrate work saving into the OS desktop, file manager and applications.
3. Implement Local Edition and ISO with native Linux filesystem services.
4. Keep host integration explicit and permission-based.
5. Never expose a Docker socket, host root filesystem, administrator token or unrestricted host shell to a public browser session.

## Legacy backend

The existing `backend/` directory and old terminal/OAuth flow are retained temporarily for reference during migration. They are not dependencies of the new boot path.

## License

See `LICENSE` if present. Ubuntu is a trademark of Canonical; OpenWeb Linux is an independent project and is not an official Ubuntu product.
