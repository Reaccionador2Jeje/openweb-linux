# OpenWeb Linux guest identity

This directory contains the first native XFCE identity package for the Ubuntu 24.04 guest.

## Included
- OpenWeb Linux SVG logo and 1920×1080 default wallpaper.
- Dark GTK styling using deep navy surfaces, cyan highlights and violet secondary accents.
- XFCE defaults for GTK, window manager, wallpaper and Papirus-Dark icons.
- Branded `/etc/os-release`, hostname, login issue and message of the day.
- Optional Plymouth splash integration.
- An idempotent rootfs installer: `apply-branding.sh`.

## Apply inside a prepared Ubuntu/Xubuntu root filesystem

Run as root from the repository checkout:

```sh
OPENWEB_ROOT=/mnt/openweb-root OPENWEB_VERSION=0.3.0 OPENWEB_INSTALL_PACKAGES=1 sudo -E bash guest/branding/apply-branding.sh
```

The target must already contain a bootable Ubuntu/Xubuntu filesystem. The optional package stage installs Arc, Papirus, Inter and Plymouth assets during image creation. Do not run package installation during browser startup.

## Current integration status

The current browser boot prototype still downloads the upstream Xubuntu 24.04.5 Minimal ISO directly. These branding files are now in the repository, but the custom guest image build and boot-image switch are separate required steps. Until that pipeline is connected and a boot is verified, the live XFCE desktop remains stock Xubuntu.
