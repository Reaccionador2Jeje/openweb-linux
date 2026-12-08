# Workspace storage and GitHub sync

This module implements the first data layer for OpenWeb Linux.

## Local-first storage

- `workspace-store.js` stores workspace files in IndexedDB; no server is needed.
- Paths are normalized and reject traversal, absolute paths, hidden credential directories and common secret file extensions.
- Individual files are limited to 5 MiB and a workspace to 50 MiB.
- Snapshots include SHA-256 hashes and can be exported as JSON or restored after integrity checks.
- Restore previews collisions. Call with `{ overwrite: true }` only after the UI has shown the conflict list and the user confirms.

Example:

```js
import {
  saveWorkspaceFile, createWorkspaceSnapshot, restoreWorkspaceSnapshot
} from "./workspace-store.js";

await saveWorkspaceFile("main", "projects/demo/README.md", "# Demo");
const backup = await createWorkspaceSnapshot("main", {
  openWebVersion: "0.1.0",
  uiState: { selectedProject: "demo" }
});
const result = await restoreWorkspaceSnapshot(backup);
```

## GitHub adapter

`github-sync.js` uses the Git Database API to create a commit containing the workspace snapshot. It accepts a token from an external authentication provider; it does not start OAuth, persist tokens, or contain a client secret.

The selected repository must be writable and the token must have the narrow repository Contents permission. The browser UI must obtain explicit user consent before calling sync. Use a private data repository, never the OpenWeb Linux source repository.

The adapter creates blobs, a tree and a commit, then advances the branch without force-pushing. If another device updates the branch concurrently, the ref update fails rather than overwriting the newer commit. A later version should add remote manifest download and conflict-aware merge before enabling automatic sync.

## Important limits

This is workspace backup, not a VM snapshot. It does not preserve guest RAM, running processes or unsaved application state. The runtime must save files into the workspace before snapshot creation. Never pass credentials, SSH keys, browser profiles or the full home directory into this API.
