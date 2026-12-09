# Web Edition third-party components

## v86_64

OpenWeb Linux Web Edition currently integrates the browser-hosted build of [v86_64](https://github.com/portlandhodl/v86_64), an x86-64 PC emulator and WebAssembly JIT derived from v86.

- Upstream repository: https://github.com/portlandhodl/v86_64
- License: Simplified BSD License (see upstream LICENSE).
- Runtime assets are currently loaded from https://portlandhodl.github.io/v86_64/.
- The emulator is executed client-side in the browser. OpenWeb Linux does not operate a remote Linux terminal server.

The upstream emulator is experimental. The integration must be pinned to a reviewed upstream revision and the runtime assets should be built and hosted by OpenWeb Linux before a stable release. The current prototype uses the upstream hosted build and therefore depends on its availability and cross-origin browser policies.

## Xubuntu

The initial guest image is the official Xubuntu 24.04.5 Minimal amd64 live image, distributed by the Ubuntu CD image service. Xubuntu is an official Ubuntu flavor. OpenWeb Linux is independent and is not endorsed by Canonical or the Xubuntu project.
