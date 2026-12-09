# OpenWeb Linux Web Edition

The operating system starts directly from the repository root and its boot interface is `web/index.html`. There is no separate marketing site or downloadable OpenWeb Linux ISO.

## What it does

- Loads the x86-64 emulator API from the upstream v86_64 hosted build.
- Creates a virtual x86-64 PC in the browser using WebAssembly.
- Uses the official Xubuntu 24.04.5 Minimal amd64 image as an internal boot medium for the Linux guest. This is not an OpenWeb Linux ISO release.
- Boots an XFCE desktop with a default 1536 MiB guest memory setting.
- Provides start, pause/resume, stop and fullscreen controls.
- Does not send terminal input or guest execution to an OpenWeb server.

## Runtime

The prototype uses [v86_64](https://github.com/portlandhodl/v86_64), a BSD-licensed x86-64 fork of v86 with long-mode CPU support and a WebAssembly JIT. Its upstream project documents 64-bit Linux desktop boot support and an embedding API.

The browser page currently loads:
- `build/libv86.js`
- `build/v86.wasm`
- SeaBIOS and VGA BIOS assets

from `https://portlandhodl.github.io/v86_64/`. This is a development shortcut, not the final distribution architecture. Before a stable release, pin a reviewed upstream commit, build the emulator in our own workflow, and host the reviewed artifacts with OpenWeb Linux. Cross-origin asset loading must be tested in the actual GitHub Pages deployment.

## Guest image

The initial guest boot medium is the official Xubuntu 24.04.5 Minimal amd64 image:

`https://cdimage.ubuntu.com/xubuntu/releases/24.04.5/release/xubuntu-24.04.5-minimal-amd64.iso`

It is approximately 3.0 GB and is streamed by the emulator. The browser needs internet access to retrieve the runtime, BIOS and guest boot image. The guest network adapter is not enabled yet.

## Hardware and performance

- Guest architecture: x86-64.
- Default guest RAM: 1536 MiB.
- Configurable guest RAM: 1024, 1536, 2048 or 3072 MiB.
- One emulated CPU.
- No 3D acceleration; graphical performance depends heavily on the host CPU and browser.
- Computers with around 4 GB total RAM may struggle because the browser, emulator and guest share host memory.

## Important unfinished work

1. Verify that the hosted emulator JavaScript, WebAssembly and BIOS assets load cross-origin from OpenWeb Linux Pages.
2. Verify a complete Xubuntu desktop boot in Chrome/Firefox and record actual results.
3. Build and host a pinned v86_64 revision instead of relying on the upstream hosted deployment.
4. Add a persistent virtual disk backed by IndexedDB/OPFS and connect it to `core/workspaces/`.
5. Integrate optional guest networking through a reviewed relay, without making a remote terminal server mandatory.
6. Add restore/checkpoint support and test storage quotas and recovery.

Until these are complete, describe Web Edition as an experimental boot prototype, not a stable daily-use operating system.

## References

- v86_64 repository and embedding API: https://github.com/portlandhodl/v86_64
- v86_64 Xubuntu 24.04 example: https://github.com/portlandhodl/v86_64/blob/master/examples/xubuntu.html
- Xubuntu release images: https://cdimage.ubuntu.com/xubuntu/releases/24.04.5/release/
- Third-party notices: [THIRD_PARTY.md](THIRD_PARTY.md)
