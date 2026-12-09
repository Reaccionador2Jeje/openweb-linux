# OpenWeb Linux

**OpenWeb Linux es exclusivamente un sistema operativo web.** No tendrá edición ISO, instalador local ni distribución de escritorio independiente.

Al abrir el repositorio publicado en GitHub Pages, la raíz redirige directamente al entorno de arranque del sistema. Al pulsar **Iniciar sistema**, el navegador solicita pantalla completa y arranca un entorno Linux x86-64 real mediante emulación WebAssembly. El escritorio XFCE se ejecuta en el dispositivo del usuario; no es un escritorio remoto ni una terminal falsa.

## Estado actual

- Interfaz de arranque del sistema web.
- Motor experimental v86_64 para emulación x86-64.
- Perfil invitado Ubuntu/Xubuntu 24.04.5 con escritorio XFCE.
- Identidad nativa OpenWeb Linux para XFCE: tema GTK, panel, menú, iconos, fondo, LightDM y splash.
- Constructor reproducible de imagen invitada en `guest/build-custom-iso.sh` y workflow `Build OpenWeb Linux XFCE guest image`.
- La imagen personalizada se publica como artefacto de Actions y, si cabe en el límite por archivo de GitHub Releases, como asset de una prerelease.
- Controles de iniciar, pausar, reanudar, apagar y pantalla completa.
- Guardado persistente del disco virtual, red invitada e integración completa de sesiones: pendientes de implementación y validación.

La imagen invitada personalizada se construye a partir de Xubuntu 24.04.5 Minimal y se verifica contra el SHA256 oficial. La URL pública de arranque no debe cambiarse hasta que el artefacto esté construido, publicado en un alojamiento permanente y probado. El rendimiento depende del navegador y de la memoria disponible.

## Guardado integrado

Los proyectos, archivos y puntos de recuperación deben guardarse dentro del propio sistema operativo, no en una página separada. El almacenamiento local del navegador será la fuente principal. GitHub podrá conectarse opcionalmente desde la configuración del sistema para copias de seguridad y recuperación entre dispositivos; no será obligatorio para iniciar OpenWeb Linux.

El motor compartido de persistencia está en [core/workspaces](core/workspaces/). Todavía debe conectarse al disco virtual persistente del invitado y validarse.

## Estructura

```text
core/       Servicios del sistema y persistencia de trabajos
shared/     Identidad y metadatos de versión
web/        Arranque, escritorio web y motor x86-64
assets/     Recursos visuales
scripts/    Validación y automatización
backend/    Componentes antiguos en retirada; no requeridos para arrancar
docs/       Arquitectura y documentación
```

OpenWeb Linux es un proyecto independiente. Ubuntu y Xubuntu son marcas de sus respectivos titulares; el proyecto no está afiliado oficialmente a Canonical.
