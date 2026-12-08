import { normalizeWorkspacePath } from "./workspace-store.js";

const API = "https://api.github.com";
const MAX_FILES_PER_SYNC = 500;

function headers(token) {
  if (typeof token !== "string" || token.length < 20) throw new TypeError("A valid GitHub access token is required");
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json"
  };
}

async function request(token, path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: { ...headers(token), ...options.headers }
  });
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.message || `GitHub API error ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return body;
}

function bytesToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function verifyDataRepository({ owner, repo, token }) {
  const data = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
  if (!data.private) throw new Error("For privacy, OpenWeb Linux backups require a private repository");
  if (data.permissions && !data.permissions.push) throw new Error("The selected repository is not writable");
  return { fullName: data.full_name, private: data.private, defaultBranch: data.default_branch };
}

export async function syncWorkspaceSnapshot({ owner, repo, branch, workspaceId, snapshot, token }) {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(workspaceId)) throw new TypeError("Invalid workspace ID");
  if (!snapshot || snapshot.format !== "openweb-workspace" || snapshot.schemaVersion !== 1 ||
      snapshot.workspaceId !== workspaceId || !Array.isArray(snapshot.files)) throw new TypeError("Invalid workspace snapshot");
  if (snapshot.files.length > MAX_FILES_PER_SYNC) throw new RangeError("Too many files in one sync");
  await verifyDataRepository({ owner, repo, token });
  const seenPaths = new Set();
  let totalBytes = 0;
  for (const file of snapshot.files) {
    const safePath = normalizeWorkspacePath(file.path);
    if (seenPaths.has(safePath)) throw new TypeError("Duplicate path in workspace snapshot");
    seenPaths.add(safePath);
    if (typeof file.contentBase64 !== "string" || !/^[a-f0-9]{64}$/i.test(file.sha256)) throw new TypeError("Invalid file metadata");
    const binary = atob(file.contentBase64);
    if (binary.length !== file.size || binary.length > 5 * 1024 * 1024) throw new RangeError("Invalid workspace file size");
    totalBytes += binary.length;
    if (totalBytes > 50 * 1024 * 1024) throw new RangeError("Workspace exceeds 50 MiB");
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map(value => value.toString(16).padStart(2, "0")).join("");
    if (hash !== file.sha256.toLowerCase()) throw new Error("Workspace file integrity check failed: " + safePath);
  }
  const prefix = `workspaces/${workspaceId}`;
  const ref = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(branch)}`);
  const baseCommit = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/commits/${ref.object.sha}`);
  const tree = [];
  const manifest = {
    format: snapshot.format, schemaVersion: snapshot.schemaVersion, workspaceId,
    createdAt: snapshot.createdAt, metadata: snapshot.metadata || {},
    files: snapshot.files.map(file => ({ path: file.path, size: file.size, sha256: file.sha256 }))
  };
  const entries = [
    ...snapshot.files.map(file => ({ path: file.path, content: file.contentBase64, encoding: "base64" })),
    { path: "manifest.json", content: JSON.stringify(manifest, null, 2), encoding: "utf-8" }
  ];
  for (const entry of entries) {
    normalizeWorkspacePath(entry.path);
    const blob = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs`, {
      method: "POST",
      body: JSON.stringify({ content: entry.content, encoding: entry.encoding })
    });
    tree.push({ path: entry.path, mode: "100644", type: "blob", sha: blob.sha });
  }
  const workspaceTree = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees`, {
    method: "POST",
    body: JSON.stringify({ tree })
  });
  const newTree = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees`, {
    method: "POST",
    body: JSON.stringify({
      base_tree: baseCommit.tree.sha,
      tree: [{ path: prefix, mode: "040000", type: "tree", sha: workspaceTree.sha }]
    })
  });
  const commit = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message: `OpenWeb Linux: save workspace ${workspaceId}`, tree: newTree.sha, parents: [ref.object.sha] })
  });
  await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha, force: false })
  });
  return { commit: commit.sha, files: snapshot.files.length, repository: `${owner}/${repo}`, branch };
}

export async function downloadWorkspaceSnapshot({ owner, repo, branch, workspaceId, token }) {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(workspaceId)) throw new TypeError("Invalid workspace ID");
  await verifyDataRepository({ owner, repo, token });
  const ref = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(branch)}`);
  const commit = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/commits/${ref.object.sha}`);
  const tree = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${commit.tree.sha}?recursive=1`);
  if (tree.truncated) throw new Error("Repository tree is too large to safely restore");
  const prefix = `workspaces/${workspaceId}/`;
  const manifestEntry = tree.tree.find(item => item.path === prefix + "manifest.json" && item.type === "blob");
  if (!manifestEntry) throw new Error("No saved workspace found in this repository");
  const manifestBlob = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${manifestEntry.sha}`);
  const manifestBytes = Uint8Array.from(atob(manifestBlob.content.replace(/\\s/g, "")), char => char.charCodeAt(0));
  const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
  if (manifest.format !== "openweb-workspace" || manifest.schemaVersion !== 1 ||
      manifest.workspaceId !== workspaceId || !Array.isArray(manifest.files)) {
    throw new Error("Remote workspace manifest is invalid");
  }
  const files = [];
  for (const file of manifest.files) {
    const relativePath = normalizeWorkspacePath(file.path);
    const entry = tree.tree.find(item => item.path === prefix + relativePath && item.type === "blob");
    if (!entry) throw new Error("Missing remote workspace file: " + relativePath);
    const blob = await request(token, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${entry.sha}`);
    files.push({ ...file, path: relativePath, contentBase64: blob.content.replace(/\\s/g, "") });
  }
  return {
    format: "openweb-workspace", schemaVersion: 1, workspaceId,
    createdAt: manifest.createdAt, metadata: manifest.metadata || {}, files
  };
}
