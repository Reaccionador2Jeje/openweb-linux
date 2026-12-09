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

## Web Edition

The first boot prototype is in `web/`. It loads v86_64, an x86-64 PC emulator with a WebAssembly JIT, and boots the official Xubuntu 24.04.5 Minimal amd64 live ISO. The guest provides a real Linux kernel and XFCE desktop; the guest executes locally in the browser, not on a remote terminal server.

The initial integration has start, pause/resume, stop and fullscreen controls. The default guest RAM is 1536 MiB to leave some memory for modest host machines. The ISO is streamed from the official Ubuntu CD image service.

Current limitations are explicit:
- emulator JS/WASM/BIOS assets are temporarily loaded from the upstream v86_64 GitHub Pages site;
- cross-origin asset and ISO streaming must be verified on the deployed OpenWeb Pages origin;
- guest networking is not connected;
- guest virtual disk persistence is not connected to `core/workspaces/`;
- session restore/checkpoints are not yet implemented.

The next release gate is to pin and host the emulator build, verify the full desktop boot in supported browsers, and connect a persistent virtual disk to the workspace subsystem.

## Local Edition / ISO

The current build creates an Ubuntu Noble root filesystem with XFCE and common desktop packages. It is an archive for development, not a bootable ISO. Boot integration, installer/ISO creation, persistent user home integration and hardware testing remain pending.

## Legacy migration

The old `public/` TTY frontend and `backend/` server are retained temporarily for reference. They are not dependencies of the new OS boot path.
