const DB_NAME = "openweb-linux";
const DB_VERSION = 1;
const STORE = "workspace-files";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;

export function normalizeWorkspacePath(input) {
  if (typeof input !== "string" || !input || input.length > 1024) {
    throw new TypeError("Invalid workspace path");
  }
  const path = input.replaceAll("\\", "/");
  if (path.startsWith("/") || /^[a-zA-Z]:/.test(path) || path.includes("\0")) {
    throw new TypeError("Absolute paths are not allowed");
  }
  const parts = path.split("/");
  if (parts.some(part => !part || part === "." || part === "..")) {
    throw new TypeError("Unsafe workspace path");
  }
  const blockedDirectories = new Set([".ssh", ".gnupg", ".config", ".aws", ".azure", ".kube", ".docker", ".git"]);
  if (parts[0].startsWith(".") || parts.some(part => blockedDirectories.has(part))) {
    throw new TypeError("Hidden and credential directories are excluded");
  }
  if (/\.(pem|key|p12|pfx|env)$/i.test(parts.at(-1)) || /(^|\/)(id_rsa|id_ed25519)(\.pub)?$/i.test(path)) {
    throw new TypeError("Potential secret file is excluded");
  }
  return parts.join("/");
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: ["workspaceId", "path"] });
        store.createIndex("workspaceId", "workspaceId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function digestHex(data) {
  const bytes = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function saveWorkspaceFile(workspaceId, inputPath, value) {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(workspaceId)) throw new TypeError("Invalid workspace ID");
  const path = normalizeWorkspacePath(inputPath);
  const blob = value instanceof Blob ? value : new Blob([value]);
  if (blob.size > MAX_FILE_BYTES) throw new RangeError("File exceeds 5 MiB limit");
  const db = await openDatabase();
  try {
    const existing = await requestResult(db.transaction(STORE, "readonly").objectStore(STORE).index("workspaceId").getAll(workspaceId));
    const previous = existing.find(file => file.path === path);
    const total = existing.reduce((sum, file) => sum + file.size, 0) - (previous?.size || 0) + blob.size;
    if (total > MAX_TOTAL_BYTES) throw new RangeError("Workspace exceeds 50 MiB limit");
    const bytes = await blob.arrayBuffer();
    const sha256 = await digestHex(bytes);
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put({ workspaceId, path, blob, size: blob.size, sha256, type: blob.type || "application/octet-stream", updatedAt: new Date().toISOString() });
    await transactionDone(tx);
    return { workspaceId, path, size: blob.size };
  } finally {
    db.close();
  }
}

export async function deleteWorkspaceFile(workspaceId, inputPath) {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(workspaceId)) throw new TypeError("Invalid workspace ID");
  const path = normalizeWorkspacePath(inputPath);
  const db = await openDatabase();
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete([workspaceId, path]);
    await transactionDone(tx);
  } finally {
    db.close();
  }
}

export async function listWorkspaceFiles(workspaceId) {
  const db = await openDatabase();
  try {
    const tx = db.transaction(STORE, "readonly");
    return (await requestResult(tx.objectStore(STORE).index("workspaceId").getAll(workspaceId)))
      .sort((a, b) => a.path.localeCompare(b.path));
  } finally {
    db.close();
  }
}

export async function createWorkspaceSnapshot(workspaceId, metadata = {}) {
  const files = await listWorkspaceFiles(workspaceId);
  return {
    format: "openweb-workspace",
    schemaVersion: 1,
    workspaceId,
    createdAt: new Date().toISOString(),
    metadata: { openWebVersion: metadata.openWebVersion || "unknown", uiState: metadata.uiState || {} },
    files: await Promise.all(files.map(async file => ({
      path: file.path, size: file.size, sha256: file.sha256,
      contentBase64: bytesToBase64(await file.blob.arrayBuffer())
    })))
  };
}

export async function restoreWorkspaceSnapshot(snapshot, { overwrite = false } = {}) {
  if (!snapshot || snapshot.format !== "openweb-workspace" || snapshot.schemaVersion !== 1 ||
      !/^[a-zA-Z0-9_-]{1,80}$/.test(snapshot.workspaceId) || !Array.isArray(snapshot.files)) {
    throw new TypeError("Unsupported or invalid workspace snapshot");
  }
  const seen = new Set();
  let total = 0;
  const decoded = [];
  for (const file of snapshot.files) {
    const path = normalizeWorkspacePath(file.path);
    if (seen.has(path)) throw new TypeError("Duplicate path in snapshot");
    seen.add(path);
    const bytes = base64ToBytes(file.contentBase64);
    if (bytes.byteLength > MAX_FILE_BYTES || bytes.byteLength !== file.size ||
        await digestHex(bytes) !== file.sha256) throw new TypeError("File integrity check failed: " + path);
    total += bytes.byteLength;
    decoded.push({ path, bytes });
  }
  if (total > MAX_TOTAL_BYTES) throw new RangeError("Snapshot exceeds 50 MiB limit");
  const current = await listWorkspaceFiles(snapshot.workspaceId);
  const conflicts = decoded.map(file => file.path).filter(path => current.some(item => item.path === path));
  if (conflicts.length && !overwrite) return { restored: false, conflicts };
  for (const file of decoded) await saveWorkspaceFile(snapshot.workspaceId, file.path, file.bytes);
  return { restored: true, conflicts, count: decoded.length, metadata: snapshot.metadata || {} };
}

export async function deleteWorkspace(workspaceId) {
  const db = await openDatabase();
  try {
    const keys = await requestResult(db.transaction(STORE, "readonly").objectStore(STORE).index("workspaceId").getAllKeys(workspaceId));
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    for (const key of keys) store.delete(key);
    await transactionDone(tx);
  } finally {
    db.close();
  }
}

function bytesToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(value) {
  if (typeof value !== "string" || value.length > 7_000_000) throw new TypeError("Invalid base64 content");
  const binary = atob(value);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
