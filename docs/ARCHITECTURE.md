# OpenWeb Linux architecture

## Product

OpenWeb Linux is an Ubuntu 24.04-based operating system distributed as Web Edition and Local Edition.

## Shared system definition

`shared/release.json` is the initial machine-readable release identity. Both editions consume the same base version and architecture policy. Edition-specific runtime implementations remain separate because a browser sandbox and a native Linux host have fundamentally different privileges.

## Local Edition

The current build creates an Ubuntu Noble root filesystem with XFCE and common desktop packages. It is an archive for development, not a bootable ISO. The next local milestones are first-boot user setup, system services, desktop login, image/ISO creation and hardware testing.

## Web Edition

The target is a browser-side virtual machine with a real Linux kernel and Ubuntu userspace. Static hosting is sufficient for distribution. A server may optionally provide downloads, account sync or collaboration, but must not be required to boot the guest or open its terminal.

A browser cannot directly execute the host Linux kernel. Web Edition therefore needs a compatible virtualized/emulated guest runtime. It must not silently fall back to a fake shell or a remote terminal.

## Legacy migration

The current `public/` TTY frontend and `backend/` server are retained while the new runtime is built. They are not dependencies of the new product. The migration will replace the old landing/terminal entry point only after the browser runtime proof of concept works.


## GitHub cloud save

GitHub authentication is an optional cloud-save connection, separate from the Linux account and desktop login. Local workspace persistence is primary; GitHub stores user-selected workspace files, project folders and versioned checkpoints. See [GitHub Account and Session Sync](GITHUB_SYNC.md). A checkpoint restores saved files and serializable UI state, not live RAM or running processes.
