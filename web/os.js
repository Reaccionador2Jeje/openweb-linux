(() => {
  "use strict";

  // Published x86-64 build artifacts; Pages build paths are not guaranteed.
  const ENGINE_SCRIPT_URLS = [
    "https://github.com/portlandhodl/v86_64/releases/download/latest/libv86.js",
    "https://portlandhodl.github.io/v86_64/build/libv86.js"
  ];
  const VM_WASM = "https://github.com/portlandhodl/v86_64/releases/download/latest/v86.wasm";
  const BIOS = "https://cdn.jsdelivr.net/gh/portlandhodl/v86_64@master/bios/seabios.bin";
  const VGA_BIOS = "https://cdn.jsdelivr.net/gh/portlandhodl/v86_64@master/bios/vgabios.bin";
  const UBUNTU_ISO = "https://cdimage.ubuntu.com/xubuntu/releases/24.04.5/release/xubuntu-24.04.5-minimal-amd64.iso";

  const $ = (id) => document.getElementById(id);
  const ui = {
    welcome: $("welcome"), machine: $("machine"), screen: $("screen_container"),
    boot: $("boot"), pause: $("pause"), stop: $("stop"), fullscreen: $("fullscreen"),
    state: $("system-state"), pill: $("boot-pill"), memory: $("memory"),
    runtime: $("runtime-status"), stats: $("runtime-stats"), notice: $("notice-text"),
    fit: $("fit-screen"), trackpadButton: $("show-trackpad"), keyboardButton: $("show-keyboard"),
    trackpadPanel: $("trackpad-panel"), keyboardPanel: $("keyboard-panel"),
    trackpad: $("trackpad-surface"), leftClick: $("left-click"), rightClick: $("right-click"),
    keyboardHint: $("keyboard-hint")
  };

  let emulator = null;
  let running = false;
  let paused = false;
  let scriptPromise = null;
  let stickyShift = false;
  let stickyCtrl = false;
  let stickyAlt = false;
  let pointerX = 0.5;
  let pointerY = 0.5;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  document.body.classList.toggle("is-mobile", coarsePointer || window.innerWidth <= 700);

  const scan = {
    Q:0x10,W:0x11,E:0x12,R:0x13,T:0x14,Y:0x15,U:0x16,I:0x17,O:0x18,P:0x19,
    A:0x1E,S:0x1F,D:0x20,F:0x21,G:0x22,H:0x23,J:0x24,K:0x25,L:0x26,Ñ:0x27,
    Z:0x2C,X:0x2D,C:0x2E,V:0x2F,B:0x30,N:0x31,M:0x32,
    "1":0x02,"2":0x03,"3":0x04,"4":0x05,"5":0x06,"6":0x07,"7":0x08,"8":0x09,"9":0x0A,"0":0x0B,
    ESC:0x01,TAB:0x0F,ENTER:0x1C,BACKSPACE:0x0E,SPACE:0x39,DELETE:0x53,
    SHIFT:0x2A,CTRL:0x1D,ALT:0x38
  };
  const extended = {UP:0x48,DOWN:0x50,LEFT:0x4B,RIGHT:0x4D};

  function status(message, state = "loading") {
    ui.state.textContent = message;
    ui.runtime.textContent = message;
    ui.pill.textContent = state === "ready" ? "LISTO PARA ARRANCAR" :
      state === "running" ? "SISTEMA EN EJECUCIÓN" :
      state === "error" ? "ERROR DE ARRANQUE" : "INICIANDO";
  }

  function showError(message) {
    status("No se pudo iniciar el sistema", "error");
    ui.notice.textContent = message;
    ui.boot.disabled = false;
    ui.boot.textContent = "Reintentar arranque";
    ui.pause.disabled = true;
    ui.stop.disabled = true;
  }

  function getV86Constructor() {
    return window.V86 || window.V86Starter || null;
  }

  function loadEngine() {
    if (getV86Constructor()) return Promise.resolve();
    if (scriptPromise) return scriptPromise;
    scriptPromise = (async () => {
      const failures = [];
      for (const source of ENGINE_SCRIPT_URLS) {
        ui.runtime.textContent = "Descargando motor JavaScript…";
        try {
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            const timeout = window.setTimeout(() => {
              script.remove();
              reject(new Error("Tiempo agotado al descargar " + new URL(source).hostname));
            }, 20000);
            script.src = source;
            script.async = true;
            script.onload = () => {
              window.clearTimeout(timeout);
              if (getV86Constructor()) resolve();
              else reject(new Error("El archivo se descargó, pero no expuso V86/V86Starter."));
            };
            script.onerror = () => {
              window.clearTimeout(timeout);
              script.remove();
              reject(new Error("No se pudo cargar " + new URL(source).hostname));
            };
            document.head.appendChild(script);
          });
          return;
        } catch (error) {
          failures.push(error.message);
        }
      }
      throw new Error("No se pudo cargar el motor x86-64 desde sus dos ubicaciones. " + failures.join(" · "));
    })();
    return scriptPromise;
  }

  async function startSystem() {
    if (running) return;
    ui.boot.disabled = true;
    ui.boot.textContent = "Preparando el sistema…";
    ui.welcome.classList.add("hidden");
    ui.machine.classList.remove("hidden");
    document.body.classList.add("is-running");
    ui.screen.innerHTML = '<div class="screen-placeholder">Conectando con el motor x86-64…</div><canvas></canvas>';
    status("Descargando motor JavaScript");
    ui.notice.textContent = "OpenWeb Linux está cargando su entorno Linux dentro del navegador.";

    try {
      await loadEngine();
      const V86Constructor = getV86Constructor();
      if (!V86Constructor) throw new Error("El motor x86-64 no está disponible después de la descarga.");
      const memoryMB = Number(ui.memory.value);
      ui.screen.innerHTML = '<div class="screen-placeholder">Motor listo. Descargando núcleo WebAssembly y BIOS…</div><canvas style="display:none"></canvas>';
      status("Descargando núcleo WebAssembly y BIOS");
      emulator = new V86Constructor({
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

      let readyTimer = window.setTimeout(() => {
        if (!running) {
          try { emulator && emulator.stop(); } catch (_) {}
          emulator = null;
          running = false;
          showError("El motor no terminó de inicializarse en 90 segundos. Revisa la conexión o vuelve a intentarlo. Si vuelve a ocurrir, puede que el navegador esté bloqueando el archivo WebAssembly o la BIOS.");
        }
      }, 90000);
      emulator.add_listener("download-progress", (event) => {
        if (event && event.lengthComputable && event.total > 0) {
          const percent = Math.min(100, Math.round(event.loaded / event.total * 100));
          const filename = event.file_name || "recurso del emulador";
          ui.runtime.textContent = "Descargando " + filename + " · " + percent + "%";
          ui.screen.querySelector(".screen-placeholder")?.replaceChildren(document.createTextNode("Descargando " + filename + " · " + percent + "%"));
        }
      });
      emulator.add_listener("emulator-ready", () => {
        window.clearTimeout(readyTimer);
        running = true;
        paused = false;
        status("Máquina virtual iniciada; arrancando Ubuntu", "running");
        ui.boot.disabled = false;
        ui.boot.textContent = "Reiniciar OpenWeb Linux";
        ui.pause.disabled = false;
        ui.stop.disabled = false;
        ui.pause.textContent = "Pausar";
        ui.stats.textContent = "x86-64 · 1 vCPU · " + memoryMB + " MB RAM";
        if (typeof emulator.mouse_set_enabled === "function") emulator.mouse_set_enabled(true);
        if (typeof emulator.keyboard_set_enabled === "function") emulator.keyboard_set_enabled(true);
      });
      emulator.add_listener("emulator-stopped", () => {
        window.clearTimeout(readyTimer);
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

  function sendScan(code, isExtended = false) {
    if (!emulator || !running || paused || typeof emulator.keyboard_send_scancodes !== "function") return;
    const prefix = isExtended ? [0xE0] : [];
    emulator.keyboard_send_scancodes([...prefix, code, ...prefix, code | 0x80]);
  }

  function sendKey(name, modifiers = {}) {
    if (!emulator || !running || paused) {
      ui.keyboardHint.textContent = "Inicia el sistema para enviar teclas.";
      return;
    }
    if (name === "SHIFT") { stickyShift = !stickyShift; updateModifierButtons(); return; }
    if (name === "CTRL") { stickyCtrl = !stickyCtrl; updateModifierButtons(); return; }
    if (name === "ALT") { stickyAlt = !stickyAlt; updateModifierButtons(); return; }
    const code = extended[name] || scan[name];
    if (!code) return;
    const codes = [];
    const useCtrl = stickyCtrl || modifiers.ctrlKey;
    const useAlt = stickyAlt || modifiers.altKey;
    const useShift = stickyShift || modifiers.shiftKey;
    if (useCtrl) codes.push(0x1D);
    if (useAlt) codes.push(0x38);
    if (useShift) codes.push(0x2A);
    if (extended[name]) codes.push(0xE0);
    codes.push(code);
    if (extended[name]) codes.push(0xE0);
    codes.push(code | 0x80);
    if (useShift) codes.push(0xAA);
    if (useAlt) codes.push(0xB8);
    if (useCtrl) codes.push(0x9D);
    emulator.keyboard_send_scancodes(codes);
    ui.keyboardHint.textContent = "Tecla enviada: " + name;
  }

  function updateModifierButtons() {
    document.querySelectorAll('[data-key="SHIFT"],[data-key="CTRL"],[data-key="ALT"]').forEach(button => {
      const key = button.dataset.key;
      const active = key === "SHIFT" ? stickyShift : key === "CTRL" ? stickyCtrl : stickyAlt;
      button.classList.toggle("modifier-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function showControlPanel(which) {
    const keyboard = which === "keyboard";
    ui.keyboardPanel.classList.toggle("hidden", !keyboard);
    ui.trackpadPanel.classList.toggle("hidden", keyboard);
    ui.keyboardButton.classList.toggle("active", keyboard);
    ui.trackpadButton.classList.toggle("active", !keyboard);
    ui.keyboardButton.setAttribute("aria-pressed", String(keyboard));
    ui.trackpadButton.setAttribute("aria-pressed", String(!keyboard));
  }

  function canvasElement() {
    return ui.screen.querySelector("canvas");
  }

  function sendMouse(type, x = pointerX, y = pointerY, button = 0, extra = {}) {
    const canvas = canvasElement();
    if (!canvas || !running || !emulator || paused) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const clientX = rect.left + Math.max(0, Math.min(1, x)) * rect.width;
    const clientY = rect.top + Math.max(0, Math.min(1, y)) * rect.height;
    const event = new MouseEvent(type, {
      bubbles: true, cancelable: true, view: window,
      clientX, clientY, button, buttons: type === "mouseup" ? 0 : (button === 2 ? 2 : 1),
      ...extra
    });
    canvas.dispatchEvent(event);
  }

  function movePointer(dx, dy) {
    pointerX = Math.max(0, Math.min(1, pointerX + dx / 260));
    pointerY = Math.max(0, Math.min(1, pointerY + dy / 180));
    sendMouse("mousemove");
  }

  function clickPointer(button = 0) {
    sendMouse("mousedown", pointerX, pointerY, button);
    sendMouse("mouseup", pointerX, pointerY, button);
    if (button === 2) sendMouse("contextmenu", pointerX, pointerY, 2);
  }

  ui.boot.addEventListener("click", () => {
    if (!coarsePointer && window.innerWidth > 700) {
      const request = document.documentElement.requestFullscreen?.();
      if (request && typeof request.catch === "function") request.catch(() => {});
    }
    if (emulator && running) {
      stopSystem();
      startSystem();
      return;
    }
    startSystem();
  });
  ui.pause.addEventListener("click", pauseResume);
  ui.stop.addEventListener("click", stopSystem);
  ui.fit.addEventListener("click", () => {
    ui.screen.classList.toggle("screen-fit");
    ui.fit.textContent = ui.screen.classList.contains("screen-fit") ? "Tamaño original" : "Ajustar pantalla";
  });
  ui.fullscreen.addEventListener("click", () => {
    if (emulator && typeof emulator.screen_go_fullscreen === "function") emulator.screen_go_fullscreen();
    else ui.screen.requestFullscreen?.();
  });
  ui.trackpadButton.addEventListener("click", () => showControlPanel("trackpad"));
  ui.keyboardButton.addEventListener("click", () => showControlPanel("keyboard"));
  document.querySelectorAll(".keyboard-row [data-key]").forEach(button => {
    button.addEventListener("click", () => sendKey(button.dataset.key));
  });
  ui.leftClick.addEventListener("click", () => clickPointer(0));
  ui.rightClick.addEventListener("click", () => clickPointer(2));

  const activePointers = new Set();
  let activePointer = null;
  let lastTouchX = null;
  let lastTouchY = null;
  let pointerMoved = false;
  let multiTouch = false;
  let multiTouchY = null;
  ui.trackpad.addEventListener("pointerdown", event => {
    activePointers.add(event.pointerId);
    if (activePointers.size === 1) {
      activePointer = event.pointerId;
      pointerMoved = false;
      lastTouchX = event.clientX;
      lastTouchY = event.clientY;
    } else {
      multiTouch = true;
      activePointer = null;
    }
    try { ui.trackpad.setPointerCapture(event.pointerId); } catch (_) {}
    if (event.pointerType !== "mouse") event.preventDefault();
  });
  ui.trackpad.addEventListener("pointermove", event => {
    if (multiTouch || activePointer !== event.pointerId) return;
    const dx = lastTouchX === null ? 0 : event.clientX - lastTouchX;
    const dy = lastTouchY === null ? 0 : event.clientY - lastTouchY;
    if (Math.abs(dx) + Math.abs(dy) > 2) pointerMoved = true;
    movePointer(dx, dy);
    lastTouchX = event.clientX;
    lastTouchY = event.clientY;
    if (event.pointerType !== "mouse") event.preventDefault();
  });
  function releasePointer(event) {
    const wasSingleTouch = !multiTouch && activePointers.size === 1 && activePointer === event.pointerId;
    if (wasSingleTouch && event.pointerType !== "mouse" && !pointerMoved) clickPointer(0);
    activePointers.delete(event.pointerId);
    if (activePointers.size === 0) {
      activePointer = null;
      lastTouchX = null;
      lastTouchY = null;
      multiTouch = false;
    }
  }
  ui.trackpad.addEventListener("pointerup", releasePointer);
  ui.trackpad.addEventListener("pointercancel", releasePointer);
  ui.trackpad.addEventListener("touchstart", event => {
    if (event.touches.length === 2) multiTouchY = (event.touches[0].clientY + event.touches[1].clientY) / 2;
  }, {passive:true});
  ui.trackpad.addEventListener("touchmove", event => {
    if (event.touches.length !== 2 || multiTouchY === null) return;
    const nextY = (event.touches[0].clientY + event.touches[1].clientY) / 2;
    const deltaY = multiTouchY - nextY;
    multiTouchY = nextY;
    dispatchWheel(deltaY);
    event.preventDefault();
  }, {passive:false});
  ui.trackpad.addEventListener("touchend", () => { multiTouchY = null; });
  function dispatchWheel(deltaY) {
    const canvas = canvasElement();
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new WheelEvent("wheel", {
      bubbles:true,cancelable:true,clientX:rect.left + rect.width * pointerX,
      clientY:rect.top + rect.height * pointerY,deltaX:0,deltaY,
      deltaMode:WheelEvent.DOM_DELTA_PIXEL
    }));
  }
  ui.trackpad.addEventListener("wheel", event => {
    dispatchWheel(event.deltaY);
    event.preventDefault();
  }, {passive:false});

  window.addEventListener("keydown", event => {
    if (!running || paused || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    const key = ({
      "Escape":"ESC","Enter":"ENTER","Backspace":"BACKSPACE","Tab":"TAB"," ":"SPACE",
      "ArrowUp":"UP","ArrowDown":"DOWN","ArrowLeft":"LEFT","ArrowRight":"RIGHT","Delete":"DELETE"
    }[event.key] || (event.key.length === 1 ? event.key.toUpperCase() : ""));
    if (key && (scan[key] || extended[key])) {
      event.preventDefault();
      sendKey(key, {shiftKey:event.shiftKey,ctrlKey:event.ctrlKey,altKey:event.altKey});
    }
  });

  window.addEventListener("resize", () => {
    document.body.classList.toggle("is-mobile", coarsePointer || window.innerWidth <= 700);
  });

  window.addEventListener("beforeunload", event => {
    if (emulator && running) {
      event.preventDefault();
      event.returnValue = "OpenWeb Linux está en ejecución. Apaga la máquina antes de cerrar la pestaña.";
    }
  });

  status("Sistema apagado", "ready");
  showControlPanel("trackpad");
})();