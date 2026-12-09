#!/usr/bin/env bash
set -Eeuo pipefail

# Apply OpenWeb Linux identity to an Ubuntu/Xubuntu guest filesystem.
# Run as root inside the target rootfs or from a chroot during image creation.
ROOT=${OPENWEB_ROOT:-/}
VERSION=${OPENWEB_VERSION:-0.3.0}
BRAND_DIR="$ROOT/usr/share/openweb-linux"
WALLPAPER_DIR="$ROOT/usr/share/backgrounds/openweb-linux"
THEME_DIR="$ROOT/usr/share/themes/OpenWeb-Dark/gtk-3.0"
PLYMOUTH_DIR="$ROOT/usr/share/plymouth/themes/openweb-linux"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this script as root." >&2
  exit 1
fi

install -d "$BRAND_DIR" "$WALLPAPER_DIR" "$THEME_DIR" \
  "$PLYMOUTH_DIR" "$ROOT/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml" \
  "$ROOT/etc/skel/.config/gtk-3.0" "$ROOT/etc/xdg/xfce4/xfconf/xfce-perchannel-xml"

install -m 0644 "$(dirname "$0")/openweb-linux.svg" "$BRAND_DIR/logo.svg"
install -m 0644 "$(dirname "$0")/wallpaper.svg" "$WALLPAPER_DIR/openweb-default.svg"
install -m 0644 "$(dirname "$0")/gtk.css" "$THEME_DIR/gtk.css"
install -m 0644 "$(dirname "$0")/gtk.css" "$ROOT/etc/skel/.config/gtk-3.0/gtk.css"

cat > "$ROOT/usr/share/themes/OpenWeb-Dark/index.theme" <<'THEME'
[Desktop Entry]
Name=OpenWeb Dark
Type=X-GNOME-Metatheme
Comment=OpenWeb Linux dark desktop theme
Encoding=UTF-8

[X-GNOME-Metatheme]
GtkTheme=OpenWeb-Dark
MetacityTheme=Arc-Dark
IconTheme=Papirus-Dark
CursorTheme=Adwaita
THEME


cat > "$ROOT/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xsettings.xml" <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<channel name="xsettings" version="1.0">
  <property name="Net" type="empty">
    <property name="ThemeName" type="string" value="OpenWeb-Dark"/>
    <property name="IconThemeName" type="string" value="Papirus-Dark"/>
    <property name="CursorThemeName" type="string" value="Adwaita"/>
    <property name="EnableEventSounds" type="bool" value="false"/>
    <property name="EnableInputFeedbackSounds" type="bool" value="false"/>
  </property>
  <property name="Gtk" type="empty">
    <property name="FontName" type="string" value="Inter 10"/>
    <property name="MonospaceFontName" type="string" value="Monospace 10"/>
    <property name="DecorationLayout" type="string" value="menu:minimize,maximize,close"/>
  </property>
</channel>
XML

cat > "$ROOT/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-desktop.xml" <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<channel name="xfce4-desktop" version="1.0">
  <property name="desktop">
    <property name="backdrop">
      <property name="screen0">
        <property name="monitor0">
          <property name="workspace0">
            <property name="last-image" type="string" value="/usr/share/backgrounds/openweb-linux/openweb-default.svg"/>
            <property name="image-style" type="int" value="5"/>
            <property name="rgba1" type="array">
              <value type="double" value="0.035"/>
              <value type="double" value="0.055"/>
              <value type="double" value="0.105"/>
              <value type="double" value="1.0"/>
            </property>
          </property>
        </property>
      </property>
    </property>
  </property>
</channel>
XML

cat > "$ROOT/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml" <<'PANEL'
<?xml version="1.0" encoding="UTF-8"?>
<channel name="xfce4-panel" version="1.0">
  <property name="panels" type="array">
    <value type="int" value="1"/>
    <property name="panel-1" type="empty">
      <property name="position" type="string" value="p=6;x=0;y=0"/>
      <property name="length" type="int" value="100"/>
      <property name="position-locked" type="bool" value="true"/>
      <property name="size" type="uint" value="42"/>
      <property name="icon-size" type="uint" value="24"/>
      <property name="plugin-ids" type="array">
        <value type="int" value="1"/>
        <value type="int" value="2"/>
        <value type="int" value="3"/>
        <value type="int" value="4"/>
        <value type="int" value="5"/>
        <value type="int" value="6"/>
      </property>
    </property>
  </property>
  <property name="plugins" type="empty">
    <property name="plugin-1" type="string" value="whiskermenu"/>
    <property name="plugin-2" type="string" value="separator"/>
    <property name="plugin-3" type="string" value="tasklist"/>
    <property name="plugin-4" type="string" value="separator"/>
    <property name="plugin-5" type="string" value="systray"/>
    <property name="plugin-6" type="string" value="clock"/>
  </property>
</channel>
PANEL

cat > "$ROOT/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfwm4.xml" <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<channel name="xfwm4" version="1.0">
  <property name="general">
    <property name="theme" type="string" value="Arc-Dark"/>
    <property name="title_font" type="string" value="Inter Bold 9"/>
    <property name="button_layout" type="string" value="O|HMC"/>
    <property name="use_compositing" type="bool" value="true"/>
    <property name="workspace_count" type="int" value="4"/>
  </property>
</channel>
XML

cat > "$ROOT/etc/xdg/xfce4/xfconf/xfce-perchannel-xml/xsettings.xml" <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<channel name="xsettings" version="1.0">
  <property name="Net">
    <property name="ThemeName" type="string" value="OpenWeb-Dark"/>
    <property name="IconThemeName" type="string" value="Papirus-Dark"/>
  </property>
  <property name="Gtk">
    <property name="FontName" type="string" value="Inter 10"/>
  </property>
</channel>
XML

install -d "$ROOT/etc/lightdm/lightdm-gtk-greeter.conf.d"
cat > "$ROOT/etc/lightdm/lightdm-gtk-greeter.conf.d/50-openweb-linux.conf" <<'GREETER'
[greeter]
background=/usr/share/backgrounds/openweb-linux/openweb-default.svg
user-background=false
theme-name=OpenWeb-Dark
icon-theme-name=Papirus-Dark
font-name=Inter 10
GREETER

cat > "$ROOT/etc/os-release" <<EOF
NAME="OpenWeb Linux"
VERSION="$VERSION (Ubuntu 24.04 LTS base)"
ID=ubuntu
ID_LIKE=debian
PRETTY_NAME="OpenWeb Linux $VERSION"
VERSION_ID="$VERSION"
VERSION_CODENAME=noble
UBUNTU_CODENAME=noble
HOME_URL="https://reaccionador2jeje.github.io/openweb-linux/"
SUPPORT_URL="https://github.com/Reaccionador2Jeje/openweb-linux/issues"
BUG_REPORT_URL="https://github.com/Reaccionador2Jeje/openweb-linux/issues"
EOF

printf 'openweb\n' > "$ROOT/etc/hostname"
cat > "$ROOT/etc/issue" <<EOF
OpenWeb Linux $VERSION \\n \\l
EOF
cat > "$ROOT/etc/motd" <<EOF
OpenWeb Linux $VERSION
Your browser-powered Linux workspace.
EOF

# Make the branded wallpaper and GTK styling available to existing home folders too.
for home in "$ROOT"/home/*; do
  [[ -d "$home" ]] || continue
  user="$(stat -c '%U' "$home")"
  [[ "$user" != "root" ]] || continue
  install -d "$home/.config/xfce4/xfconf/xfce-perchannel-xml" "$home/.config/gtk-3.0"
  cp "$ROOT/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/"*.xml "$home/.config/xfce4/xfconf/xfce-perchannel-xml/"
  cp "$ROOT/etc/skel/.config/gtk-3.0/gtk.css" "$home/.config/gtk-3.0/gtk.css"
  cp "$ROOT/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml" "$home/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml"
  chown -R "$user":"$(stat -c '%G' "$home")" "$home/.config"
done

# Optional package installation is intended for image-build time, not browser boot.
if [[ "${OPENWEB_INSTALL_PACKAGES:-0}" == "1" ]]; then
  if command -v apt-get >/dev/null 2>&1; then
    chroot "$ROOT" apt-get update
    chroot "$ROOT" env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      arc-theme papirus-icon-theme fonts-inter plymouth plymouth-themes xfce4-whiskermenu-plugin xfce4-pulseaudio-plugin
    chroot "$ROOT" apt-get clean
  else
    echo "apt-get unavailable; skipping optional theme packages." >&2
  fi
fi

# Register the Plymouth theme when Plymouth is present.
if [[ -x "$ROOT/usr/sbin/plymouth-set-default-theme" ]]; then
  cat > "$PLYMOUTH_DIR/openweb-linux.plymouth" <<'PLY'
[Plymouth Theme]
Name=OpenWeb Linux
Description=OpenWeb Linux branded boot splash
ModuleName=script

[script]
ImageDir=/usr/share/plymouth/themes/openweb-linux
ScriptFile=/usr/share/plymouth/themes/openweb-linux/openweb-linux.script
PLY
  cat > "$PLYMOUTH_DIR/openweb-linux.script" <<'PLY'
wallpaper_image = Image("wallpaper.svg");
wallpaper_sprite = Sprite(wallpaper_image);
wallpaper_sprite.SetZ(-100);
wallpaper_sprite.SetX(0);
wallpaper_sprite.SetY(0);
PLY
  install -m 0644 "$WALLPAPER_DIR/openweb-default.svg" "$PLYMOUTH_DIR/wallpaper.svg"
  chroot "$ROOT" plymouth-set-default-theme openweb-linux || true
  chroot "$ROOT" update-initramfs -u || true
fi

echo "OpenWeb Linux $VERSION guest branding applied."
