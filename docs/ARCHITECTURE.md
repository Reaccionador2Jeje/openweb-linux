# OpenWeb Linux architecture

## Product

OpenWeb Linux is an Ubuntu 24.04-based operating system distributed as Web Edition and Local Edition/ISO. Workspaces, projects, files and session recovery are operating-system features, not a separate website.

## Shared system definition

`shared/release.json` is the machine-readable release identity. Both editions consume the same base version and architecture policy. Edition-specific runtime implementations remain separate because a browser sandbox and a native Linux host have fundamentally different privileges.

## Integrated workspace and session service

The shared implementation is in `core/workspaces/`. It is a system service/library used by OS components; it is not exposed as an independent web page.

- Workspace data belongs to the signed-in OS user and is stored locally first.
- The desktop shell, file manager and applications call the workspace service to save projects and files.
- Checkpoints include saved files, workspace identity, preferences and serializable UI state.
- Checkpoints do not include live RAM, running processes, active network connections or unsaved application memory.
- The Web Edition adapter must persist the guest's virtual disk through browser-managed storage (IndexedDB or an equivalent supported mechanism).
- The Local Edition stores work in the installed user's filesystem and must survive reboot and OS updates.
- GitHub is an optional cloud backup/restore provider called by the OS account and workspace settings. It must never be required for local save, boot or sign-in.

The core library already supports IndexedDB workspace files, snapshot export/restore with SHA-256 integrity checks, safe path validation and a GitHub Git-Database adapter. The desktop integration, guest virtual-disk integration and secure GitHub authorization are not yet complete.

## Local Edition / ISO

The current build creates an Ubuntu Noble root filesystem with XFCE and common desktop packages. It is an archive for development, not a bootable ISO. The next local milestones are boot integration, installer/ISO creation, persistent user home integration and hardware testing.

## Web Edition

The target is a browser-side virtual machine with a real Linux kernel and Ubuntu userspace. Static hosting is sufficient for distribution. A server may optionally provide downloads, account sync or collaboration, but must not be required to boot the guest or open its terminal.

A browser cannot directly execute the host Linux kernel. Web Edition therefore needs a compatible virtualized/emulated guest runtime. It must not silently fall back to a fake shell or a remote terminal. Workspace persistence must attach to the guest's virtual disk, not appear as a separate web app.

## Legacy migration

The current `public/` TTY frontend and `backend/` server are retained while the new runtime is built. They are not dependencies of the new product.
