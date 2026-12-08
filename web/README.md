# Web Edition

Web Edition is intended to boot a real Linux guest inside the browser, with no always-on application server.

## Non-negotiable design

- GitHub Pages or another static host serves HTML, JavaScript, WebAssembly, kernel and disk assets.
- CPU execution, guest memory and virtual devices run in the browser.
- The guest has its own Linux kernel and Ubuntu userspace; a JavaScript prompt pretending to be Bash is not an acceptable substitute.
- Persistent guest storage must use browser-managed storage (for example IndexedDB) with explicit quota and export/import controls.
- Browser sandboxing limits host filesystem, USB, GPU, networking and background execution. These limitations must be visible in the product.

## Runtime selection gate

Do not commit to a runtime until a proof of concept boots the target Ubuntu userspace, runs Bash and APT, persists a file after reload, and works without a separately hosted terminal API.

The runtime evaluation must verify CPU architecture support, kernel compatibility, disk image format, browser support, licensing, asset size and performance. A 32-bit x86 emulator must not be assumed to boot a standard amd64 Ubuntu image.

## Current status

No browser Linux runtime is wired into the active page yet. This directory documents the target architecture; it is not a claim that Web Edition already boots.
