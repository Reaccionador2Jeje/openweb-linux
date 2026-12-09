import {
  saveWorkspaceFile, listWorkspaceFiles, createWorkspaceSnapshot,
  restoreWorkspaceSnapshot, deleteWorkspaceFile
} from "./workspace-store.js";

const $ = id => document.getElementById(id);
let selectedPath = "";
let pendingSnapshot = null;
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

function updateSelectionControls(file) {
  $("download-file").disabled = !file;
  $("delete-file").disabled = !file;
}

function isTextFile(file) {
  return !file.type || file.type.startsWith("text/") ||
    /^(application\/(json|javascript|xml|yaml|x-yaml)|image\/svg\+xml)$/.test(file.type);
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
      if (isTextFile(file)) {
        $("file-content").disabled = false;
        $("file-content").value = await file.blob.text();
        $("save-file").disabled = false;
      } else {
        $("file-content").value = "Este archivo es binario. Usa «Descargar seleccionado» para abrirlo en tu dispositivo.";
        $("file-content").disabled = true;
        $("save-file").disabled = true;
      }
      updateSelectionControls(file);
      await refreshFiles(file.path);
    });
    item.append(button);
    list.append(item);
  }
  const selected = files.find(item => item.path === selectPath);
  if (selected) {
    $("file-path").value = selected.path;
    if (isTextFile(selected)) {
      $("file-content").disabled = false;
      $("file-content").value = await selected.blob.text();
      $("save-file").disabled = false;
    } else {
      $("file-content").value = "Este archivo es binario. Usa «Descargar seleccionado» para abrirlo en tu dispositivo.";
      $("file-content").disabled = true;
      $("save-file").disabled = true;
    }
    selectedPath = selectPath;
    updateSelectionControls(selected);
  } else {
    selectedPath = "";
    updateSelectionControls(null);
    $("file-content").disabled = false;
    $("save-file").disabled = false;
    if (!files.length) $("file-content").value = "";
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

$("upload-files").addEventListener("click", () => $("file-upload").click());

$("file-upload").addEventListener("change", async event => {
  const files = [...(event.target.files || [])];
  event.target.value = "";
  if (!files.length) return;
  try {
    const workspaceId = currentWorkspace();
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name} supera el límite de 5 MiB.`);
      const path = file.webkitRelativePath || file.name;
      await saveWorkspaceFile(workspaceId, path, file);
    }
    selectedPath = files.at(-1).webkitRelativePath || files.at(-1).name;
    await refreshFiles(selectedPath);
    notify(`Se guardaron ${files.length} archivo(s) localmente.`);
  } catch (error) { notify(error.message); }
});

$("download-file").addEventListener("click", async () => {
  try {
    const file = (await listWorkspaceFiles(currentWorkspace())).find(item => item.path === selectedPath);
    if (!file) throw new Error("Selecciona un archivo primero.");
    const url = URL.createObjectURL(file.blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.path.split("/").at(-1);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) { notify(error.message); }
});

$("delete-file").addEventListener("click", async () => {
  try {
    if (!selectedPath) throw new Error("Selecciona un archivo primero.");
    if (!confirm(`¿Eliminar ${selectedPath} de este dispositivo?`)) return;
    await deleteWorkspaceFile(currentWorkspace(), selectedPath);
    selectedPath = "";
    $("file-path").value = "";
    $("file-content").value = "";
    await refreshFiles("");
    notify("Archivo eliminado del almacenamiento local.");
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
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  $("restore-conflicts").hidden = true;
  $("restore-actions").hidden = true;
}

if (!("indexedDB" in window) || !("crypto" in window && crypto.subtle)) {
  $("storage-status").textContent = "Este navegador no admite el almacenamiento seguro requerido";
  $("save-file").disabled = true;
  $("upload-files").disabled = true;
} else {
  refreshFiles("").catch(error => notify(error.message));
}
