#!/usr/bin/env bash
set -Eeuo pipefail

fail() { printf 'OpenWeb Linux setup: %s\\n' "$*" >&2; exit 1; }
[[ "$EUID" -eq 0 ]] || fail "Run this from the guest's root console: sudo ./first-boot-setup.sh"
id openweb >/dev/null 2>&1 || fail "The openweb account is missing. Rebuild the root filesystem."

printf 'Set a password for the OpenWeb Linux desktop account (openweb).\\n'
passwd openweb

systemctl set-default graphical.target
systemctl enable --now NetworkManager.service
systemctl enable --now lightdm.service

printf '\\nSetup complete. Sign in to the desktop as openweb.\\n'
