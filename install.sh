#!/usr/bin/env bash
set -euo pipefail

echo "================================================================"
echo "  ANTIGRAVITY LIVE THEME + 6-STAGE BOOT INTRO & SFX (macOS/Unix)"
echo "================================================================"

SKILL_DIR="$HOME/.gemini/config/skills/antigravity-custom-theme"
PID_FILE="$SKILL_DIR/daemon.pid"
SERVICE_LABEL="io.antigravity.custom-theme"

if [ "$(uname -s)" = "Darwin" ]; then
    launchctl bootout "gui/$(id -u)/$SERVICE_LABEL" >/dev/null 2>&1 || true
fi

if [ -f "$PID_FILE" ]; then
    OLD_PID="$(tr -d '[:space:]' < "$PID_FILE" || true)"
    if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
        echo "[1/4] Stopping previous theme daemon (PID $OLD_PID)..."
        kill "$OLD_PID" 2>/dev/null || true
        sleep 0.4
    fi
    rm -f "$PID_FILE"
fi

TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/agy_live_theme.XXXXXX")"
cleanup() {
    rm -rf "$TMP_DIR"
}
trap cleanup EXIT

TAR_URL="https://github.com/DaoHuuTrong2404/antigravity-live-theme/archive/refs/heads/main.tar.gz"
echo "[2/4] Downloading Antigravity Live Theme + Intro & SFX..."
curl -fsSL "$TAR_URL" | tar -xz -C "$TMP_DIR"

EXTRACTED_ROOT="$(find "$TMP_DIR" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
if [ -z "$EXTRACTED_ROOT" ]; then
    echo "[install.sh] Error: failed to extract repository archive." >&2
    exit 1
fi

echo "[3/4] Installing into $SKILL_DIR ..."
mkdir -p "$SKILL_DIR"
for sub in daemon dist engine references scripts themes; do
    if [ -d "$EXTRACTED_ROOT/$sub" ]; then
        rm -rf "$SKILL_DIR/$sub"
        cp -R "$EXTRACTED_ROOT/$sub" "$SKILL_DIR/$sub"
    fi
done
for f in SKILL.md README.md LICENSE .gitignore install.sh install.ps1; do
    if [ -f "$EXTRACTED_ROOT/$f" ]; then
        cp -f "$EXTRACTED_ROOT/$f" "$SKILL_DIR/$f"
    fi
done

chmod +x "$SKILL_DIR/scripts/install-unix.sh" "$SKILL_DIR/install.sh" || true

echo "[4/4] Enabling Intro + SFX, registering LaunchAgent & relaunching Antigravity..."
bash "$SKILL_DIR/scripts/install-unix.sh" install --relaunch --enable-intro-sfx
