(() => {
  "use strict";

  const ENGINE_BASE = "https://portlandhodl.github.io/v86_64";
  const ENGINE_SCRIPT = ENGINE_BASE + "/build/libv86.js";
  const VM_WASM = ENGINE_BASE + "/build/v86.wasm";
  const BIOS = ENGINE_BASE + "/bios/seabios.bin";
  const VGA_BIOS = ENGINE_BASE + "/bios/vgabios.bin";
  const UBUNTU_ISO = "https://cdimage.ubuntu.com/xubuntu/releases/24.04.5/release/xubuntu-24.04.5-minimal-amd64.iso";

  const $ = (id) => document.getElementById(id);
  const ui = {
    welcome: $("welcome"), machine: $("machine"), screen: $("screen_container"),
    boot: $("boot"), pause: $("pause"), stop: $("stop"), fullscreen: $("fullscreen"),
    state: $("system-state"), pill: $("boot-pill"), memory: $("memory"),
    runtime: $("runtime-status"), stats: $("runtime-stats"), notice: $("notice-text"), fit: $("fit-screen"), screenFrame: $("screen-frame")
  };

  let emulator = null;
  let running = false;
  let paused = false;
  let scriptPromise = null;\n  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;\n  document.body.classList.toggle("is-mobile", coarsePointer || window.innerWidth <= 700);

  function status(message, state = "loading") {
    ui.state.textContent = message;
    ui.runtime.textContent = message;
    ui.pill.textContent = state === "ready" ? "LISTO PARA ARRANCAR" : state === "running" ? "SISTEMA EN EJECUCIÓN" : state === "error" ? "ERROR DE ARRANQUE" : "INICIANDO";
  }

  function showError(message) {
    status("No se pudo iniciar el sistema", "error");
    ui.notice.textContent = message;
    ui.boot.disabled = false;
    ui.boot.textContent = "Reintentar arranque";
    ui.pause.disabled = true;
    ui.stop.disabled = true;
  }

  function loadEngine() {
    if (window.V86) return Promise.resolve();
    if (scriptPromise) return scriptPromise;
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = ENGINE_SCRIPT;
      script.async = true;
      script.onload = () => window.V86 ? resolve() : reject(new Error("El motor se descargó, pero no publicó la API V86."));
      script.onerror = () => reject(new Error("No se pudo descargar el motor x86-64. Comprueba la conexión y vuelve a intentarlo."));
      document.head.appendChild(script);
    });
    return scriptPromise;
  }

  async function startSystem() {
    if (running) return;
    ui.boot.disabled = true;
    ui.boot.textContent = "Preparando el sistema…";
    ui.welcome.classList.add("hidden");
    ui.machine.classList.remove("hidden");
    document.body.classList.add("is-running");
    ui.screen.innerHTML = '<div class="screen-placeholder">Descargando motor WebAssembly…</div><canvas></canvas>';
    status("Cargando motor x86-64");
    ui.notice.textContent = "OpenWeb Linux está cargando su entorno Linux dentro del navegador.";

    try {
      await loadEngine();
      const memoryMB = Number(ui.memory.value);
      ui.screen.innerHTML = '<div style="white-space:pre;font:14px monospace;line-height:14px"></div><canvas style="display:none"></canvas>';
      emulator = new window.V86({
        wasm_path: VM_WASM,
        memory_size: memoryMB * 1024 * 1024,
        vga_memory_size: 16 * 1024 * 1024,
        screen_container: ui.screen,
        bios: { url: BIOS },
        vga_bios: { url: VGA_BIOS },
        cdrom: { url: UBUNTU_ISO, async: true },
        fdc: { fda: { drive_type: 0 }, fdb: { drive_type: 0 } },
        acpi: true,
        autostart: true
      });

      emulator.add_listener("download-progress", (event) => {
        if (event && event.lengthComputable && event.total > 1000000) {
          const percent = Math.round(event.loaded / event.total * 100);
          ui.runtime.textContent = "Descargando " + (event.file_name || "imagen del sistema") + " · " + percent + "%";
        }
      });
      emulator.add_listener("emulator-ready", () => {
        running = true;
        paused = false;
        status("Máquina virtual iniciada; arrancando Ubuntu", "running");
        ui.boot.disabled = false;
        ui.boot.textContent = "Reiniciar OpenWeb Linux";
        ui.pause.disabled = false;
        ui.stop.disabled = false;
        ui.pause.textContent = "Pausar";
        ui.stats.textContent = "x86-64 · 1 vCPU · " + memoryMB + " MB RAM";
      });
      emulator.add_listener("emulator-stopped", () => {
        if (paused) return;
        running = false;
        status("Sistema apagado", "ready");
        ui.pause.disabled = true;
        ui.stop.disabled = true;
        ui.boot.disabled = false;
        ui.boot.textContent = "Iniciar OpenWeb Linux";
      });
    } catch (error) {
      console.error("OpenWeb Linux boot error:", error);
      if (emulator) {
        try { emulator.stop(); } catch (_) {}
        emulator = null;
      }
      running = false;
      showError(error instanceof Error ? error.message : "Error inesperado al iniciar el entorno.");
    }
  }

  function pauseResume() {
    if (!emulator || !running) return;
    if (paused) {
      emulator.run();
      paused = false;
      ui.pause.textContent = "Pausar";
      status("Sistema en ejecución", "running");
    } else {
      paused = true;
      emulator.stop();
      ui.pause.textContent = "Reanudar";
      status("Sistema pausado");
    }
  }

  function stopSystem() {
    if (!emulator) return;
    paused = false;
    try { emulator.stop(); } catch (error) { console.warn(error); }
    emulator = null;
    running = false;
    ui.machine.classList.add("hidden");
    ui.welcome.classList.remove("hidden");
    document.body.classList.remove("is-running");
    ui.screen.innerHTML = '<div class="screen-placeholder">Preparando el hardware virtual…</div><canvas></canvas>';
    ui.pause.disabled = true;
    ui.stop.disabled = true;
    ui.boot.disabled = false;
    ui.boot.textContent = "Iniciar OpenWeb Linux";
    status("Sistema apagado", "ready");
    ui.notice.textContent = "Sistema apagado. El guardado persistente de archivos y sesiones sigue en desarrollo.";
  }

  ui.boot.addEventListener("click", () => {
    const request = document.documentElement.requestFullscreen?.();
    if (request && typeof request.catch === "function") request.catch(() => {});
    if (emulator && running) {
      stopSystem();
      startSystem();
      return;
    }
    startSystem();
  });
  ui.pause.addEventListener("click", pauseResume);
  ui.stop.addEventListener("click", stopSystem);
  ui.fit.addEventListener("click", () => {\n    ui.screen.classList.toggle("screen-fit");\n    ui.fit.textContent = ui.screen.classList.contains("screen-fit") ? "Tamaño original" : "Ajustar pantalla";\n  });\n  window.addEventListener("resize", () => {\n    document.body.classList.toggle("is-mobile", coarsePointer || window.innerWidth <= 700);\n  });\n  ui.fullscreen.addEventListener("click", () => {
    if (emulator && typeof emulator.screen_go_fullscreen === "function") emulator.screen_go_fullscreen();
    else ui.screen.requestFullscreen?.();
  });

  window.addEventListener("beforeunload", (event) => {
    if (emulator && running) {
      event.preventDefault();
      event.returnValue = "OpenWeb Linux está en ejecución. Apaga la máquina antes de cerrar la pestaña.";
    }
  });

  status("Sistema apagado", "ready");
})();