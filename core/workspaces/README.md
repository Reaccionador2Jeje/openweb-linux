# OpenWeb Linux workspace and session subsystem

This directory contains OS-level workspace persistence components. It is not a standalone website or a separate Workspace Manager application.

## Current prototype

- `workspace-store.js` implements a browser IndexedDB storage adapter for workspace files.
- Paths reject traversal, absolute paths, hidden credential directories and common secret file extensions.
- Private directories such as `.ssh`, `.gnupg`, `.aws`, `.azure`, `.kube`, `.docker` and `.git` are excluded.
- Individual files are limited to 5 MiB and a workspace to 50 MiB.
- It supports storing, listing, deleting and snapshotting files.
- Snapshots include SHA-256 hashes and can be restored after integrity checks.
- The current IndexedDB adapter is a Web Edition prototype. The Local Edition still needs a native filesystem adapter and integration with the desktop, file manager and applications.

Example:

```js
import {
  saveWorkspaceFile, createWorkspaceSnapshot, restoreWorkspaceSnapshot,
  deleteWorkspaceFile
} from "./workspace-store.js";

await saveWorkspaceFile("main", "projects/demo/README.md", "# Demo");
const checkpoint = await createWorkspaceSnapshot("main", {
  openWebVersion: "0.1.0",
  uiState: { selectedProject: "demo" }
});
await restoreWorkspaceSnapshot(checkpoint);
await deleteWorkspaceFile("main", "projects/demo/README.md");
```

## Optional GitHub cloud-save adapter

`github-sync.js` uses the Git Database API to create a commit containing a workspace snapshot. It accepts an access token from a future OS authentication provider; it does not start OAuth, persist tokens or contain a client secret.

The selected repository must be private and writable. The adapter validates file sizes and SHA-256 hashes, creates blobs and a workspace tree, advances the branch without force-pushing, and can download a remote snapshot. It is not yet connected to the OS account/settings UI.

## Integration requirements

- The Web Edition must attach workspace persistence to the guest's persistent virtual disk and browser storage.
- The Local Edition must implement a native filesystem adapter using the installed user's home/workspace directories.
- The desktop shell, file manager and applications must call the same workspace/session service.
- GitHub sync must be an optional OS settings feature. It must never be required for local save, sign-in or boot.
- Do not store credentials, SSH keys, browser profiles or the full home directory in workspace backups.

This is file and session checkpoint storage, not a virtual-machine snapshot. It does not preserve live RAM, running processes, active network connections or unsaved application memory.
