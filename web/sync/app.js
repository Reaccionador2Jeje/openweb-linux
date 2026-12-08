import {
  saveWorkspaceFile, listWorkspaceFiles, createWorkspaceSnapshot,
  restoreWorkspaceSnapshot
} from "./workspace-store.js";

const $ = id => document.getElementById(id);
let selectedPath = "";
let pendingSnapshot = null;
let pendingConflicts = [];
let toastTimer;

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function currentWorkspace() {
  const id = $("workspace-id").value.trim();
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) throw new Error("Usa un ID de 1 a 80 caracteres: letras, números, guion o guion bajo.");
  return id;
}

async function refreshFiles(selectPath = selectedPath) {
  const id = currentWorkspace();
  const files = await listWorkspaceFiles(id);
  $("file-count").textContent = `${files.length} archivo(s)`;
  const list = $("file-list");
  list.replaceChildren();
  if (!files.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Todavía no hay archivos.";
    list.append(empty);
  }
  for (const file of files) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = file.path;
    button.classList.toggle("active", file.path === selectPath);
    button.addEventListener("click", async () => {
      selectedPath = file.path;
      $("file-path").value = file.path;
      $("file-content").value = await file.blob.text();
      await refreshFiles(file.path);
    });
    item.append(button);
    list.append(item);
  }
  if (selectPath && files.some(file => file.path === selectPath)) {
    const file = files.find(item => item.path === selectPath);
    $("file-path").value = file.path;
    $("file-content").value = await file.blob.text();
    selectedPath = selectPath;
  } else if (!files.length) {
    selectedPath = "";
  }
}

$("save-file").addEventListener("click", async () => {
  try {
    const path = $("file-path").value.trim();
    if (!path) throw new Error("Escribe la ruta del archivo.");
    await saveWorkspaceFile(currentWorkspace(), path, $("file-content").value);
    selectedPath = path;
    $("save-status").textContent = "Guardado localmente · " + new Date().toLocaleTimeString();
    await refreshFiles(path);
    notify("Archivo guardado en este dispositivo.");
  } catch (error) { notify(error.message); }
});

$("load-workspace").addEventListener("click", async () => {
  try { selectedPath = ""; await refreshFiles(""); notify("Espacio de trabajo abierto."); }
  catch (error) { notify(error.message); }
});

$("new-workspace").addEventListener("click", async () => {
  const id = prompt("ID del nuevo espacio de trabajo (letras, números, - o _):");
  if (id === null) return;
  $("workspace-id").value = id.trim();
  try { selectedPath = ""; await refreshFiles(""); notify("Espacio listo. Agrega tu primer archivo."); }
  catch (error) { notify(error.message); }
});

$("export-snapshot").addEventListener("click", async () => {
  try {
    const snapshot = await createWorkspaceSnapshot(currentWorkspace(), { openWebVersion: "0.1.0" });
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `openweb-${snapshot.workspaceId}-backup.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify("Copia exportada.");
  } catch (error) { notify(error.message); }
});

$("import-snapshot").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 55 * 1024 * 1024) throw new Error("La copia supera el límite de 55 MiB.");
    pendingSnapshot = JSON.parse(await file.text());
    const result = await restoreWorkspaceSnapshot(pendingSnapshot);
    if (!result.restored) {
      pendingConflicts = result.conflicts;
      $("restore-conflicts").hidden = false;
      $("restore-conflicts").textContent = `Hay ${result.conflicts.length} archivo(s) que ya existen: ${result.conflicts.slice(0,8).join(", ")}. Confirma solo si deseas reemplazarlos.`;
      $("restore-actions").hidden = false;
      notify("Revisa los conflictos antes de restaurar.");
    } else {
      $("workspace-id").value = pendingSnapshot.workspaceId;
      await refreshFiles("");
      notify(`Restaurados ${result.count} archivo(s).`);
    }
  } catch (error) { pendingSnapshot = null; notify("No se pudo importar: " + error.message); }
});

$("confirm-restore").addEventListener("click", async () => {
  if (!pendingSnapshot) return;
  try {
    const result = await restoreWorkspaceSnapshot(pendingSnapshot, { overwrite: true });
    $("workspace-id").value = pendingSnapshot.workspaceId;
    await refreshFiles("");
    notify(`Restaurados ${result.count} archivo(s).`);
    clearRestore();
  } catch (error) { notify(error.message); }
});

$("cancel-restore").addEventListener("click", clearRestore);
function clearRestore() {
  pendingSnapshot = null;
  pendingConflicts = [];
  $("restore-conflicts").hidden = true;
  $("restore-actions").hidden = true;
}

if (!("indexedDB" in window) || !("crypto" in window && crypto.subtle)) {
  $("storage-status").textContent = "Este navegador no admite el almacenamiento seguro requerido";
  $("save-file").disabled = true;
} else {
  refreshFiles("").catch(error => notify(error.message));
}
