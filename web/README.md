# Web Edition

Web Edition is intended to boot a real Linux guest inside the browser, with no always-on application server.

## Non-negotiable design

- GitHub Pages or another static host serves HTML, JavaScript, WebAssembly, kernel and disk assets.
- CPU execution, guest memory and virtual devices run in the browser.
- The guest has its own Linux kernel and Ubuntu userspace; a JavaScript prompt pretending to be Bash is not an acceptable substitute.
- User projects and files are saved inside the OS workspace and guest virtual disk. There is no standalone Workspace Manager page.
- Persistent guest disk data must use browser-managed storage (for example IndexedDB/OPFS) and survive reloads and browser restarts where browser storage permits.
- GitHub cloud save is an optional feature exposed by the OS account/workspace settings, not a separate website or required login.
- Browser sandboxing limits host filesystem, USB, GPU, networking and background execution. These limitations must be visible in the product.

## Runtime evaluation (2026-12)

| Runtime | Verified capability | Decision |
| --- | --- | --- |
| v86 | Browser x86 emulator, but its documented CPU does not implement 64-bit extensions and its supported Ubuntu guests are older i386 releases. | Not compatible with the Local Edition's Ubuntu 24.04 amd64 rootfs. |
| CheerpX | Runs 32-bit x86 Linux binaries client-side using a Linux syscall compatibility layer. Its documentation describes full-system emulation as work in progress. | Worth a later proof of concept, but not yet evidence of a bootable Ubuntu 24.04 desktop guest. |

References:

- v86 compatibility and CPU limits: https://github.com/copy/v86
- CheerpX architecture and current scope: https://cheerpx.io/docs/overview

## Runtime selection gate

Do not commit to a runtime until a proof of concept boots the target Ubuntu userspace, runs Bash and APT, persists files in the guest virtual disk after reload, and works without a separately hosted terminal API.

Verify CPU architecture support, kernel compatibility, disk image format, browser support, licensing, asset size and performance. A 32-bit x86 emulator must not be assumed to boot a standard amd64 Ubuntu image.

## Current status

No compatible full-system browser runtime has been verified for the Ubuntu 24.04 amd64 target. Web Edition remains blocked at runtime selection; the old remote-terminal backend is not a substitute and will not be presented as a browser-booted Linux OS.
