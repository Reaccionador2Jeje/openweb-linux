# OpenWeb Linux

**OpenWeb Linux is an Ubuntu-based operating system with two editions: Web and Local/ISO.** It is being built as an actual operating system, not as a collection of standalone web tools.

> **Development status:** foundation stage. The Ubuntu userspace, graphical desktop, browser-side boot and native ISO boot are separate milestones. This repository does not claim that the complete OS or ISO is ready.

## Product goals

- **Ubuntu base:** Ubuntu Noble 24.04 LTS userspace and packages.
- **Web Edition:** boot a real Linux environment inside the browser. Static hosting distributes the runtime; no permanently running terminal server is required.
- **Local Edition / ISO:** install and run the same system locally with native Linux processes and filesystem access.
- **Integrated work saving:** projects, files, settings and restorable session checkpoints are features of the operating system itself. There will be no separate Workspace Manager website.
- **Local-first storage:** work is saved to the OS's own persistent storage. The Web Edition will use browser-managed virtual disk storage; the ISO edition will use its installed filesystem.
- **Optional GitHub cloud save:** users may connect GitHub to back up and restore selected projects and checkpoints across devices. This is not the Linux login and is never required to boot or use the OS.
- **No mandatory hosted backend:** remote services may be optional, never a prerequisite for basic local use or browser boot.
- **Honest capabilities:** until a real Linux runtime boots, the interface must identify itself as a launcher, not a working OS.

## Editions

| Edition | Execution | Persistence | Status |
|---|---|---|---|
| Web | Browser-side Linux runtime / emulator | Browser virtual disk, later IndexedDB-backed | Runtime evaluation |
| Local / ISO | Native Ubuntu-based Linux | Installed filesystem | Rootfs bootstrap |
| Remote (optional) | User-managed host, if explicitly configured | Host-managed | Legacy integration only |

## Repository layout

```text
core/       Shared OS services, workspace persistence and session data
shared/     Cross-edition release and package configuration
web/        Browser OS runtime and browser-specific storage adapter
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

The shared persistence implementation lives in [core/workspaces](core/workspaces/). It is an OS subsystem/library, not a standalone user-facing website. It provides local workspace file storage, safe path handling, snapshots, integrity verification and restore operations. The Web Edition will connect it to the guest's persistent virtual disk; the Local Edition will connect it to the installed user's home/workspace directories.

GitHub synchronization is a separate optional adapter. It will be called from the operating system's account/settings and workspace interfaces after secure GitHub authorization is implemented. It stores selected work and checkpoints in a dedicated private repository. It does not save live RAM or running processes. See [docs/GITHUB_SYNC.md](docs/GITHUB_SYNC.md).

## Development principles

1. Build and test the Ubuntu userspace independently of the browser interface.
2. Integrate work saving into the OS desktop, file manager and applications.
3. Implement Web Edition with a browser-side runtime; do not route terminal I/O to a hosted server.
4. Implement Local Edition and ISO with native Linux filesystem services.
5. Keep host integration explicit and permission-based.
6. Never expose a Docker socket, host root filesystem, administrator token or unrestricted host shell to a public browser session.

## Legacy backend

The existing `backend/` directory and old terminal/OAuth flow are retained temporarily for reference during migration. They are not dependencies of the new boot path.

## License

See `LICENSE` if present. Ubuntu is a trademark of Canonical; OpenWeb Linux is an independent project and is not an official Ubuntu product.
