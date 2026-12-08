# OpenWeb Linux Core

This directory defines the shared operating-system identity and release contract.

## Base release

- Distribution: Ubuntu
- Codename: Noble
- Version: 24.04 LTS
- Architecture target: amd64 for the first build
- Default desktop target: XFCE (Local Edition first)
- Shell: Bash
- Package manager: APT

## Core boundary

The core is a release definition and shared configuration, not a second Linux kernel. Local Edition uses the host's native Linux kernel with an Ubuntu userspace. Web Edition must boot a browser-compatible guest runtime and its own Linux kernel/userspace; browser JavaScript alone is not a Linux kernel.

## Runtime contract

Both editions should expose the same product-level capabilities where technically possible:

- filesystem operations inside the OpenWeb guest workspace;
- package and application metadata;
- terminal session lifecycle;
- user preferences and desktop settings;
- release identity and version information.

The browser edition is sandboxed. It cannot promise unrestricted access to the user's host files, hardware, or network. Local Edition can expose additional capabilities with explicit user permissions.
