# OpenWeb Linux

**OpenWeb Linux is an Ubuntu-based operating system with two delivery modes: Web and Local.** The project is being rebuilt around a shared system definition instead of a permanently running remote terminal server.

> **Development status:** architecture reset / foundation stage. The current GitHub Pages terminal and its Docker/NELRoot backend are legacy components. They are not the new system core. A real Ubuntu userspace, graphical desktop, browser-side boot and native local boot are separate milestones; this repository does not yet claim that all four are complete.

## Product goals

- **Ubuntu base:** use Ubuntu Noble (24.04 LTS) userspace and packages.
- **Web Edition:** boot a Linux environment inside the browser using a browser-compatible x86 emulator/runtime. Static hosting serves the application and boot assets; it does not run a permanent Linux server. Browser sandbox limits apply, and the web edition cannot access the host computer's arbitrary files or devices.
- **Local Edition:** run as a native Linux installation or local system environment, with real Linux processes and filesystem access granted by the user.
- **Shared definition:** keep release metadata, default packages, desktop configuration and product settings in shared project files.
- **GitHub cloud save:** signing in with GitHub is optional and exists to back up and restore the user's workspaces, project files and saved session checkpoints across devices. It is not the Linux desktop login. Local files remain available offline, and GitHub sync must never be the only copy.
- **No mandatory hosted backend:** remote servers may be optional services, never a prerequisite for basic local use or browser boot.
- **Honest capabilities:** a browser shell must never pretend to be Bash. Until a Linux runtime has booted, the UI must identify itself as a launcher, not a working OS.

## OpenWeb Linux launcher\n\nThe GitHub Pages homepage is the project launcher. Open [Workspace Manager](web/sync/) to create local workspaces, save files in IndexedDB, and export or restore verified JSON backups. GitHub cloud authentication is not yet connected; the local workspace manager does not ask for passwords or access tokens.\n\n## Editions

| Edition | Execution | Internet | Status |
|---|---|---|---|
| Web | Browser-side Linux runtime / emulator | Needed to load assets initially; offline caching planned | Architecture stage |
| Local | Native Ubuntu-based Linux userspace | Not required after installation, except package downloads | Bootstrap foundation |
| Remote (optional) | User-managed host, if explicitly configured | Required | Legacy integration only |

## Repository layout

```text
core/       Ubuntu release definition and shared system metadata
shared/     Cross-edition release and package configuration
web/        Browser UI and browser-side runtime
local/      Native Linux bootstrap, launcher and installer
assets/     Desktop artwork, icons and boot assets
scripts/    Build, validation and release tooling
backend/    Legacy optional remote terminal backend (not required by the new core)
public/     Existing GitHub Pages frontend during migration
docs/       Architecture and development documentation
```

## Local Ubuntu root filesystem

On a Debian/Ubuntu x86_64 build machine, install `debootstrap`, then run:

```sh
sudo apt-get update
sudo apt-get install -y debootstrap zstd ca-certificates systemd
sudo ./local/build-rootfs.sh
```

The script creates a compressed Ubuntu 24.04 (Noble) root-filesystem archive under `dist/`. It does not overwrite the host OS, repartition disks, or install a bootloader. This is a build artifact for the next local-runtime milestone, not yet a bootable ISO.

Optional build settings:

```sh
OPENWEB_SUITE=noble OPENWEB_ARCH=amd64 OPENWEB_MIRROR=https://archive.ubuntu.com/ubuntu ./local/build-rootfs.sh
```

## Development principles

1. Build and test the Ubuntu userspace independently of the web UI.
2. Implement Local Edition against the host's native Linux facilities.
3. Implement Web Edition with a browser-side runtime and static assets; do not route terminal I/O to a hosted server.
4. Keep host integration explicit and permission-based.
5. Never expose a Docker socket, host root filesystem, administrator token or unrestricted host shell to a public browser session.

## GitHub account and saved sessions

GitHub sign-in is for cloud-saving work, projects and restorable session checkpoints. It is separate from the Linux user account. Local persistence works without GitHub; connected users can sync selected workspaces to a dedicated private repository and restore them later. Checkpoints restore saved files and serializable interface state, not live RAM or running processes. See [docs/GITHUB_SYNC.md](docs/GITHUB_SYNC.md) for the authentication, privacy and sync contract.

## Legacy backend

The existing `backend/` directory, old GitHub OAuth flow, Docker/NELRoot runtime selection and old terminal page are retained temporarily for reference during migration. They are not part of the new boot path. Do not deploy them as a prerequisite for OpenWeb Linux.

## License

See [LICENSE](LICENSE) if present. Ubuntu is a trademark of Canonical; OpenWeb Linux is an independent community project and is not an official Ubuntu product.
