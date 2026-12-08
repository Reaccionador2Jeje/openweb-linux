# GitHub Account and Session Sync

GitHub sign-in in OpenWeb Linux is a cloud-save connection, not the Linux desktop login.

## Purpose

When a person connects GitHub, OpenWeb Linux can:
- save and restore workspace files and project folders;
- save named checkpoints and session metadata;
- restore the last saved workspace on another device or after reinstalling OpenWeb Linux;
- keep a local working copy so the system remains usable offline.

A GitHub connection must never be required to boot the OS or use its local desktop.

## What counts as a restorable session

A checkpoint contains workspace files, project directory contents, open-workspace identity, selected project, serializable UI state (such as open file names and preferences), and a manifest with schema version, timestamp, file hashes and OpenWeb version.

It does not preserve live RAM, running processes, unsaved application memory, active network connections or a complete virtual-machine snapshot. Apps must save their own documents before a checkpoint is created.

## Storage layout

Use a dedicated private repository created or selected by the user, for example openweb-linux-data. Do not write user data into the OpenWeb Linux source repository.

Suggested layout:

    openweb-linux-data/
      profile/settings.json
      workspaces/<workspace-id>/manifest.json
      workspaces/<workspace-id>/files/...
      checkpoints/<checkpoint-id>.json

Each manifest records paths, sizes, hashes, timestamps and format version. Reject absolute paths, parent-directory traversal, symlinks escaping the workspace, and oversized files. Never upload credentials, SSH private keys, browser cookies, access tokens, or system secrets.

## Save and restore behavior

1. Changes are written to local persistent storage first.
2. The UI shows a clear local-saved state.
3. GitHub sync runs separately and shows pending, syncing, synced or failed status.
4. A failed sync never deletes the local copy.
5. Restore previews the workspace and reports conflicts before replacing files.
6. Checkpoints are versioned; sync must not silently overwrite a newer remote revision.
7. Provide manual sync, automatic sync toggle, export and disconnect controls.

## Authentication architecture

Use a GitHub App with the narrowest permissions needed for the user's chosen data repository. Request repository access explicitly; do not ask for broad access to every repository.

The Web Edition must not contain a client secret or embed a long-lived personal access token. GitHub's device authorization endpoints do not provide browser CORS support, so a pure static page cannot safely perform that flow directly. The browser edition needs a small serverless OAuth/token broker (not an always-running terminal server), or another officially supported browser authorization flow. Keep GitHub API calls scoped to the selected data repository.

The Local Edition can use GitHub's device flow from its native companion process. Store refresh/access tokens in the OS credential store where available, never in workspace files or Git commits. Revoke tokens when the user disconnects.

## Privacy and user control

- Explain exactly which files and metadata will be uploaded.
- Never sync the full root filesystem or the entire home directory indiscriminately.
- Exclude hidden credential directories and secret-like files by default.
- Allow the user to choose the repository and workspaces to sync.
- Support disconnecting GitHub without deleting local files.
- Support deleting remote backups only after explicit confirmation.
- Treat GitHub as a backup/sync destination, not the only copy.

## Current implementation status

The first implementation now exists in `web/sync/`: IndexedDB local storage, snapshot export, integrity-checked restore, a GitHub Git-Database commit adapter, and remote snapshot download. The adapter receives an access token from its caller and does not implement OAuth or store credentials. The sign-in UI, secure browser OAuth broker, repository provisioning, user-facing conflict preview, automatic-sync controls and end-to-end browser integration remain unimplemented. Do not advertise cloud sync as ready until those pieces are connected and tested.
