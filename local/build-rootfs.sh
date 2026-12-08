#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
SUITE="${OPENWEB_SUITE:-noble}"
ARCH="${OPENWEB_ARCH:-amd64}"
MIRROR="${OPENWEB_MIRROR:-https://archive.ubuntu.com/ubuntu}"
WORK_DIR="${OPENWEB_WORK_DIR:-$ROOT_DIR/.build/rootfs}"
OUTPUT_DIR="${OPENWEB_OUTPUT_DIR:-$ROOT_DIR/dist}"
TARGET="$WORK_DIR/rootfs"
ARCHIVE="$OUTPUT_DIR/openweb-ubuntu-${SUITE}-${ARCH}.tar.zst"

fail() { printf 'OpenWeb Linux: %s\n' "$*" >&2; exit 1; }
command -v debootstrap >/dev/null 2>&1 || fail "debootstrap is required. Install it with: sudo apt-get install debootstrap"
command -v zstd >/dev/null 2>&1 || fail "zstd is required. Install it with: sudo apt-get install zstd"
command -v systemctl >/dev/null 2>&1 || fail "systemd tools are required (systemctl)."
[[ "$ARCH" == "amd64" ]] || fail "The first supported build architecture is amd64."
[[ "$SUITE" == "noble" ]] || fail "The first supported Ubuntu suite is noble (24.04 LTS)."
[[ "$EUID" -eq 0 ]] || fail "Run this build with sudo: sudo ./local/build-rootfs.sh"

mkdir -p "$OUTPUT_DIR" "$(dirname "$TARGET")"
[[ ! -e "$TARGET" ]] || fail "Build directory already exists: $TARGET (remove it manually if you want a clean rebuild)."

cleanup() {
  if mountpoint -q "$TARGET/dev/pts" 2>/dev/null; then umount "$TARGET/dev/pts"; fi
  if mountpoint -q "$TARGET/dev" 2>/dev/null; then umount "$TARGET/dev"; fi
  if mountpoint -q "$TARGET/proc" 2>/dev/null; then umount "$TARGET/proc"; fi
}
trap cleanup EXIT

mkdir -p "$TARGET"
printf 'Building Ubuntu %s (%s) userspace…\n' "$SUITE" "$ARCH"
debootstrap --arch="$ARCH" --variant=minbase --include=systemd,systemd-sysv,xfce4,xfce4-terminal,xorg,lightdm,dbus,dbus-x11,policykit-1,network-manager,sudo,ca-certificates,curl,wget,nano,less,bash-completion,locales,passwd,login,whiptail "$SUITE" "$TARGET" "$MIRROR"

printf '%s\n' 'openweb-linux' > "$TARGET/etc/hostname"
cat > "$TARGET/etc/hosts" <<'HOSTS'
127.0.0.1 localhost
127.0.1.1 openweb-linux
::1 localhost ip6-localhost ip6-loopback
HOSTS

cat > "$TARGET/etc/os-release" <<'OSRELEASE'
NAME="OpenWeb Linux"
PRETTY_NAME="OpenWeb Linux (Ubuntu 24.04 LTS)"
ID=openweb
ID_LIKE=ubuntu debian
VERSION_ID="0.1.0"
VERSION_CODENAME=noble
UBUNTU_CODENAME=noble
OSRELEASE

mkdir -p "$TARGET/etc/openweb-linux"
cat > "$TARGET/etc/openweb-linux/release" <<'RELEASE'
OPENWEB_VERSION=0.1.0
OPENWEB_BASE=ubuntu
OPENWEB_BASE_VERSION=24.04
OPENWEB_CODENAME=noble
OPENWEB_ARCH=amd64
RELEASE

# Create a normal, non-root desktop account. Its password stays locked until
# the owner completes the documented first-boot setup inside the guest.
for group in sudo audio video plugdev; do
  chroot "$TARGET" groupadd --force "$group"
done
chroot "$TARGET" useradd --create-home --shell /bin/bash --groups sudo,audio,video,plugdev openweb
chroot "$TARGET" passwd --lock openweb >/dev/null

# Configure the installed guest without starting services on the build host.
systemctl --root="$TARGET" set-default graphical.target
systemctl --root="$TARGET" enable NetworkManager.service
systemctl --root="$TARGET" enable lightdm.service

printf 'Creating %s…\n' "$ARCHIVE"
tar --numeric-owner --xattrs --acls -C "$TARGET" -I 'zstd -T0 -19' -cf "$ARCHIVE" .
sha256sum "$ARCHIVE" > "$ARCHIVE.sha256"
printf '\nBuild complete:\n  %s\n  %s.sha256\n' "$ARCHIVE" "$ARCHIVE"
printf 'This is an Ubuntu root filesystem archive, not a bootable ISO.\n'
