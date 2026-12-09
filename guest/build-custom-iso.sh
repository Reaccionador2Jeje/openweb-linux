#!/usr/bin/env bash
set -Eeuo pipefail
VERSION="${OPENWEB_VERSION:-0.3.0}"
BASE_ISO="${OPENWEB_BASE_ISO:-/tmp/xubuntu-24.04.5-minimal-amd64.iso}"
WORK="${OPENWEB_WORK_DIR:-/tmp/openweb-linux-build}"
OUTPUT="${OPENWEB_OUTPUT_ISO:-$PWD/openweb-linux-xfce-$VERSION-amd64.iso}"
BASE_URL="https://cdimage.ubuntu.com/xubuntu/releases/24.04.5/release"
ISO_NAME="xubuntu-24.04.5-minimal-amd64.iso"
need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing required command: $1" >&2; exit 1; }; }
for cmd in curl sha256sum xorriso unsquashfs mksquashfs mount umount chroot find sort xargs; do need "$cmd"; done
if [[ $EUID -ne 0 ]]; then echo "Run as root." >&2; exit 1; fi
mkdir -p "$WORK" "$(dirname "$OUTPUT")"
ISO_TREE="$WORK/iso"; ROOTFS="$WORK/rootfs"
SQUASHFS="$ISO_TREE/casper/minimal.squashfs"
NEW_SQUASHFS="$WORK/filesystem.squashfs"
MOUNTS=()
cleanup() { for target in "${MOUNTS[@]:-}"; do umount -lf "$target" 2>/dev/null || true; done; }
trap cleanup EXIT
if [[ ! -s "$BASE_ISO" ]]; then curl -fL --retry 4 --retry-delay 3 "$BASE_URL/$ISO_NAME" -o "$BASE_ISO"; fi
curl -fL "$BASE_URL/SHA256SUMS" -o "$WORK/SHA256SUMS"
EXPECTED="$(awk -v f="$ISO_NAME" '$2 == f || $2 == "*" f {print $1; exit}' "$WORK/SHA256SUMS")"
[[ -n "$EXPECTED" ]] || { echo "Official SHA256 checksum not found." >&2; exit 1; }
echo "$EXPECTED  $BASE_ISO" | sha256sum -c -
rm -rf "$ISO_TREE" "$ROOTFS"; mkdir -p "$ISO_TREE" "$ROOTFS"
xorriso -osirrox on -indev "$BASE_ISO" -extract / "$ISO_TREE" >/dev/null
[[ -s "$SQUASHFS" ]] || { echo "Base ISO lacks casper/minimal.squashfs" >&2; exit 1; }
unsquashfs -no-progress -d "$ROOTFS" "$SQUASHFS"
for path in dev proc sys; do
  mount --rbind "/$path" "$ROOTFS/$path"
  mount --make-rslave "$ROOTFS/$path"
  MOUNTS+=("$ROOTFS/$path")
done
cp /etc/resolv.conf "$ROOTFS/etc/resolv.conf"
OPENWEB_ROOT="$ROOTFS" OPENWEB_VERSION="$VERSION" OPENWEB_INSTALL_PACKAGES=1 bash guest/branding/apply-branding.sh
chroot "$ROOTFS" apt-get autoremove -y
chroot "$ROOTFS" apt-get clean
rm -rf "$ROOTFS/var/lib/apt/lists/"*
rm -f "$ROOTFS/etc/resolv.conf"
cleanup; MOUNTS=()
mksquashfs "$ROOTFS" "$NEW_SQUASHFS" -noappend -comp xz -b 1M -processors "$(nproc)" -no-progress
install -m 0644 "$NEW_SQUASHFS" "$SQUASHFS"
chroot "$ROOTFS" dpkg-query -W -f='${Package} ${Version}\n' | sort > "$ISO_TREE/casper/minimal.manifest"
install -m 0644 "$ISO_TREE/casper/minimal.manifest" "$ISO_TREE/casper/filesystem.manifest"
du -sx --block-size=1 "$ROOTFS" | awk '{print $1}' > "$ISO_TREE/casper/minimal.size"
install -m 0644 "$ISO_TREE/casper/minimal.size" "$ISO_TREE/casper/filesystem.size"
printf 'OpenWeb Linux %s — Ubuntu 24.04.5 LTS base (XFCE)\n' "$VERSION" > "$ISO_TREE/.disk/info"
(cd "$ISO_TREE"; find . -type f ! -name md5sum.txt -print0 | sort -z | xargs -0 md5sum > md5sum.txt)
xorriso -indev "$BASE_ISO" -outdev "$OUTPUT" \
  -map "$SQUASHFS" /casper/minimal.squashfs \
  -map "$ISO_TREE/casper/minimal.size" /casper/minimal.size \
  -map "$ISO_TREE/casper/filesystem.size" /casper/filesystem.size \
  -map "$ISO_TREE/casper/minimal.manifest" /casper/minimal.manifest \
  -map "$ISO_TREE/casper/filesystem.manifest" /casper/filesystem.manifest \
  -map "$ISO_TREE/.disk/info" /.disk/info \
  -map "$ISO_TREE/md5sum.txt" /md5sum.txt \
  -boot_image any replay >/dev/null
echo "Built $OUTPUT"; sha256sum "$OUTPUT"; du -h "$OUTPUT"
