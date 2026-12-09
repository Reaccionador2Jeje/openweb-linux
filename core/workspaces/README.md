# Workspace storage and GitHub sync

This module implements the first data layer for OpenWeb Linux.

## Local-first storage

- `workspace-store.js` stores workspace files in IndexedDB; no server is needed.
- Paths are normalized and reject traversal, absolute paths, hidden credential directories and common secret file extensions.
- Private directories such as `.ssh`, `.gnupg`, `.aws`, `.azure`, `.kube`, `.docker` and `.git` are excluded.
- Individual files are limited to 5 MiB and a workspace to 50 MiB.
- Text and binary files can be uploaded, listed, downloaded and deleted from the local workspace.
- Snapshots include SHA-256 hashes and can be exported as JSON or restored after integrity checks.
- Restore previews collisions. Call with `{ overwrite: true }` only after the UI has shown the conflict list and the user confirms.

Example:

```js
import {
  saveWorkspaceFile, createWorkspaceSnapshot, restoreWorkspaceSnapshot,
  deleteWorkspaceFile
} from "./workspace-store.js";

await saveWorkspaceFile("main", "projects/demo/README.md", "# Demo");
const backup = await createWorkspaceSnapshot("main", {
  openWebVersion: "0.1.0",
  uiState: { selectedProject: "demo" }
});
const result = await restoreWorkspaceSnapshot(backup);
await deleteWorkspaceFile("main", "projects/demo/README.md");
```

## GitHub adapter

`github-sync.js` uses the Git Database API to create a commit containing the workspace snapshot. It accepts a token from an external authentication provider; it does not start OAuth, persist tokens, or contain a client secret.

The selected repository must be writable and the token must have the narrow repository Contents permission. The browser UI must obtain explicit user consent before calling sync. Use a private data repository, never the OpenWeb Linux source repository.

The adapter verifies that the destination is private and writable, validates file sizes and SHA-256 hashes, creates blobs and a workspace tree, then advances the branch without force-pushing. It also downloads a remote manifest and its files for restore. If another device updates the branch concurrently, the ref update fails rather than force-overwriting the newer commit. A user-facing three-way merge and automatic-sync scheduler are still pending.

## Important limits

This is workspace backup, not a VM snapshot. It does not preserve guest RAM, running processes or unsaved application state. The runtime must save files into the workspace before snapshot creation. Never pass credentials, SSH keys, browser profiles or the full home directory into this API.

## Browser interface

Open `index.html` on GitHub Pages to use the local workspace manager. It supports creating and saving text files, uploading and downloading files, deleting selected files after confirmation, exporting a JSON snapshot, importing a snapshot, checking conflicts, and confirming an overwrite. Browser storage is local to that browser profile and may be cleared by browser settings; keep exported backups.

The GitHub panel is intentionally informational until the GitHub App and secure authorization broker are configured. Never paste a personal access token into the page.
