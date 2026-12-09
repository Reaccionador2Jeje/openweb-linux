# GitHub Account and Session Sync

GitHub sign-in in OpenWeb Linux is an optional cloud-save connection, not the Linux desktop login.

## OS integration

There is no separate Workspace Manager website. Users will manage their files and saved work through the operating system itself: its file manager, desktop/workspace interface and account/settings panel.

Local persistence is primary. The Web Edition will store the guest's virtual disk through browser-managed storage. The Local Edition will store projects in the installed user's filesystem. GitHub only provides optional backup and cross-device restore.

## What can be restored

A checkpoint contains selected workspace files, project directory contents, workspace identity, selected project, serializable UI state (such as open file names and preferences), and a manifest with schema version, timestamp, file hashes and OpenWeb version.

It does not preserve live RAM, running processes, unsaved application memory, active network connections or a complete virtual-machine snapshot. Apps must save their own documents before a checkpoint is created.

## Remote storage layout

Use a dedicated private repository selected by the user, for example `openweb-linux-data`. Do not write user data into the OpenWeb Linux source repository.

Suggested layout:

    openweb-linux-data/
      profile/settings.json
      workspaces/<workspace-id>/manifest.json
      workspaces/<workspace-id>/files/...
      checkpoints/<checkpoint-id>.json

Each manifest records paths, sizes, hashes, timestamps and format version. Reject absolute paths, parent-directory traversal, symlinks escaping the workspace, and oversized files. Never upload credentials, SSH private keys, browser cookies, access tokens or system secrets.

## Save and restore behavior

1. Changes are saved to local persistent OS storage first.
2. The OS shows a clear local-saved state.
3. GitHub sync runs separately and shows pending, syncing, synced or failed status.
4. A failed sync never deletes the local copy.
5. Restore previews the workspace and reports conflicts before replacing files.
6. Checkpoints are versioned; sync must not silently overwrite a newer remote revision.
7. The OS account/settings interface will provide manual sync, automatic sync toggle, export and disconnect controls.

## Authentication architecture

Use a GitHub App with the narrowest permissions needed for the user's chosen data repository. Request repository access explicitly; do not ask for broad access to every repository.

The Web Edition must not contain a client secret or embed a long-lived personal access token. GitHub's device authorization endpoints do not provide browser CORS support, so the Web Edition needs a small serverless OAuth/token broker or another officially supported browser authorization flow. Keep GitHub API calls scoped to the selected data repository.

The Local Edition can use GitHub's device flow from a native companion process. Store refresh/access tokens in the OS credential store where available, never in workspace files or Git commits. Revoke tokens when the user disconnects.

## Privacy and user control

- Explain exactly which files and metadata will be uploaded.
- Never sync the full root filesystem or the entire home directory indiscriminately.
- Exclude hidden credential directories and secret-like files by default.
- Allow the user to choose the repository and workspaces to sync.
- Support disconnecting GitHub without deleting local files.
- Support deleting remote backups only after explicit confirmation.
- Treat GitHub as a backup/sync destination, not the only copy.

## Current implementation status

The shared workspace prototype is in `core/workspaces/`. It currently contains an IndexedDB adapter and a GitHub Git-Database adapter, but neither is fully integrated into the operating system yet. The Local Edition native filesystem adapter, guest virtual-disk persistence, OS settings UI, secure GitHub authorization and end-to-end sync/restore remain to be implemented. Do not advertise cloud sync as ready until those pieces are connected and tested.
