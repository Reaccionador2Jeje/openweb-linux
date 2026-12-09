# Arquitectura de OpenWeb Linux

## Producto

OpenWeb Linux es un sistema operativo exclusivamente web. No se desarrollarán ISO, instalador local ni edición nativa. El sistema se abre directamente desde la raíz publicada y presenta su pantalla de arranque; tras la acción del usuario, solicita pantalla completa y arranca el entorno Linux invitado.

## Ejecución web

La implementación está en `web/`. Utiliza v86_64 para emular una máquina x86-64 con WebAssembly y arrancar un entorno Xubuntu 24.04 Minimal con escritorio XFCE. El sistema invitado se ejecuta en el navegador, no en un servidor remoto.

El navegador exige una interacción del usuario para conceder pantalla completa. Por eso, el botón de arranque solicita pantalla completa y luego inicia el motor. Si el navegador deniega el permiso, el sistema sigue disponible en la ventana normal y el usuario puede volver a solicitarlo.

## Persistencia integrada

`core/workspaces/` contiene el servicio compartido de trabajos. No es una aplicación o página independiente. Los archivos y proyectos deben guardarse localmente dentro del almacenamiento persistente del sistema invitado. El disco virtual debe sobrevivir al cierre de pestaña y al reinicio del navegador mediante IndexedDB, OPFS u otro mecanismo compatible.

GitHub es un proveedor opcional de copia y recuperación, nunca un requisito de inicio de sesión o arranque.

## Límites actuales

- El motor y los BIOS se cargan desde la distribución upstream de v86_64; deben fijarse a una versión revisada y alojarse como artefactos propios.
- La imagen Xubuntu de aproximadamente 3 GB se descarga desde el proveedor oficial.
- La conectividad de red invitada no está integrada.
- La persistencia del disco virtual aún no está conectada.
- El arranque completo debe probarse en los navegadores compatibles y en equipos de recursos modestos.

## Seguridad

El invitado no obtiene acceso directo al sistema de archivos del anfitrión, a su terminal administrativa ni a secretos del navegador. Cualquier intercambio de archivos debe usar permisos explícitos y APIs seguras del navegador.
