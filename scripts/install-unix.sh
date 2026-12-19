#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
DAEMON_JS="$REPO_ROOT/daemon/theme_daemon.js"
PAYLOAD_JS="$REPO_ROOT/dist/theme_payload.js"
BUILD_PY="$REPO_ROOT/scripts/build_payload.py"
PID_FILE="$REPO_ROOT/daemon.pid"
LOG_FILE="$REPO_ROOT/daemon.log"
CFG_FILE="$REPO_ROOT/theme_config.json"

SERVICE_LABEL="io.antigravity.custom-theme"
SYSTEMD_UNIT="antigravity-custom-theme.service"

find_brew() {
    if command -v brew >/dev/null 2>&1; then
        command -v brew
    elif [ -x "/opt/homebrew/bin/brew" ]; then
        printf '%s\n' "/opt/homebrew/bin/brew"
    elif [ -x "/usr/local/bin/brew" ]; then
        printf '%s\n' "/usr/local/bin/brew"
    fi
}

find_node() {
    local candidates=()
    if command -v node >/dev/null 2>&1; then
        candidates+=("$(command -v node)")
    fi
    candidates+=(
        "/opt/homebrew/bin/node"
        "/usr/local/bin/node"
        "$HOME/.volta/bin/node"
        "$HOME/.local/share/fnm/aliases/default/bin/node"
    )
    if [ -d "$HOME/.nvm/versions/node" ]; then
        while IFS= read -r nvm_node; do
            candidates+=("$nvm_node")
        done < <(ls -1 "$HOME"/.nvm/versions/node/*/bin/node 2>/dev/null | sort -r || true)
    fi

    local cand major
    for cand in "${candidates[@]}"; do
        if [ -n "$cand" ] && [ -x "$cand" ]; then
            major="$("$cand" -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
            if [ "$major" -ge 22 ] 2>/dev/null; then
                printf '%s\n' "$cand"
                return 0
            fi
        fi
    done

    if [ "$(uname -s)" = "Darwin" ]; then
        local brew_bin
        brew_bin="$(find_brew || true)"
        if [ -n "$brew_bin" ]; then
            echo "[install-unix] Node.js >= 22 not found. Installing node via Homebrew..." >&2
            "$brew_bin" install node >&2
            for cand in "/opt/homebrew/bin/node" "/usr/local/bin/node" "$(command -v node 2>/dev/null || true)"; do
                if [ -n "$cand" ] && [ -x "$cand" ]; then
                    major="$("$cand" -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
                    if [ "$major" -ge 22 ] 2>/dev/null; then
                        printf '%s\n' "$cand"
                        return 0
                    fi
                fi
            done
        fi
    fi

    echo "[install-unix] Error: Node.js >= 22 is required. Install from https://nodejs.org or 'brew install node'." >&2
    exit 1
}

ensure_payload() {
    if [ -f "$PAYLOAD_JS" ]; then
        return 0
    fi
    local py_bin=""
    if command -v python3 >/dev/null 2>&1; then
        py_bin="$(command -v python3)"
    elif command -v python >/dev/null 2>&1; then
        py_bin="$(command -v python)"
    else
        echo "[install-unix] Error: dist/theme_payload.js missing and python3/python not found." >&2
        exit 1
    fi
    echo "[install-unix] Building dist/theme_payload.js..."
    "$py_bin" "$BUILD_PY"
}

stop_existing_pid() {
    if [ -f "$PID_FILE" ]; then
        local old_pid
        old_pid="$(tr -d '[:space:]' < "$PID_FILE" || true)"
        if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
            echo "[install-unix] Stopping existing daemon (PID $old_pid)..."
            kill "$old_pid" 2>/dev/null || true
            sleep 0.4
        fi
        rm -f "$PID_FILE"
    fi
}

ensure_intro_sfx_config() {
    local node_bin="$1"
    "$node_bin" - "$CFG_FILE" <<'NODE_EOF'
const fs = require('fs');
const cfgPath = process.argv[2];
let cfg = {};
if (fs.existsSync(cfgPath)) {
    try {
        cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    } catch (_) {
        cfg = {};
    }
}
if (!cfg.themeName) cfg.themeName = 'Tawa Winter Live';
if (cfg.wpEnabled === undefined) cfg.wpEnabled = true;
cfg.bootMode = 'interactive';
cfg.bootSound = true;
cfg.uiSoundEnabled = true;
if (!cfg.operatorName || cfg.operatorName === 'DTRONG') {
    cfg.operatorName = (process.env.USER || 'OPERATOR').toUpperCase();
}
if (!cfg.operatorUid) cfg.operatorUid = '0042';
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
NODE_EOF
    echo "[install-unix] Configured Boot Intro (interactive) + SFX Music (ON)"
}

find_antigravity_app_macos() {
    if [ -d "/Applications/Antigravity.app" ]; then
        printf '%s\n' "/Applications/Antigravity.app"
    elif [ -d "$HOME/Applications/Antigravity.app" ]; then
        printf '%s\n' "$HOME/Applications/Antigravity.app"
    elif command -v mdfind >/dev/null 2>&1; then
        mdfind "kMDItemFSName == 'Antigravity.app'" 2>/dev/null | head -n 1 || true
    fi
}

install_macos_launcher() {
    local agy_app="$1"
    local launcher_app="$HOME/Applications/Antigravity Live.app"
    local macos_dir="$launcher_app/Contents/MacOS"
    mkdir -p "$macos_dir"

    cat > "$launcher_app/Contents/Info.plist" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>AntigravityLive</string>
    <key>CFBundleIdentifier</key>
    <string>io.antigravity.custom-theme.launcher</string>
    <key>CFBundleName</key>
    <string>Antigravity Live</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0</string>
    <key>LSUIElement</key>
    <true/>
</dict>
</plist>
EOF

    cat > "$macos_dir/AntigravityLive" <<EOF
#!/usr/bin/env bash
APP_PATH="$agy_app"
if [ ! -d "\$APP_PATH" ]; then
    APP_PATH="/Applications/Antigravity.app"
fi
PORT_A="\$HOME/Library/Application Support/antigravity/DevToolsActivePort"
PORT_B="\$HOME/Library/Application Support/Antigravity/DevToolsActivePort"
if pgrep -x "Antigravity" >/dev/null 2>&1 && [ ! -f "\$PORT_A" ] && [ ! -f "\$PORT_B" ]; then
    osascript -e 'tell application "Antigravity" to quit' >/dev/null 2>&1 || true
    sleep 1
    pkill -x "Antigravity" >/dev/null 2>&1 || true
    sleep 0.5
fi
open -a "\$APP_PATH" --args --remote-debugging-port=0 --remote-allow-origins=*
EOF
    chmod +x "$macos_dir/AntigravityLive"
    xattr -dr com.apple.quarantine "$launcher_app" >/dev/null 2>&1 || true
    echo "[install-unix] Created Spotlight/Dock launcher with CDP enabled: $launcher_app"
}

relaunch_macos() {
    local agy_app="$1"
    if [ -z "$agy_app" ] || [ ! -d "$agy_app" ]; then
        echo "[install-unix] Antigravity.app not found in /Applications. Open it with: open -a Antigravity --args --remote-debugging-port=0 --remote-allow-origins=*"
        return 0
    fi

    echo "[install-unix] Restarting Antigravity cleanly with CDP enabled..."
    osascript -e 'tell application "Antigravity" to quit' >/dev/null 2>&1 || true
    for _ in 1 2 3 4 5 6; do
        if ! pgrep -x "Antigravity" >/dev/null 2>&1; then
            break
        fi
        sleep 0.5
    done
    if pgrep -x "Antigravity" >/dev/null 2>&1; then
        pkill -x "Antigravity" >/dev/null 2>&1 || true
        sleep 0.8
    fi

    open -a "$agy_app" --args --remote-debugging-port=0 --remote-allow-origins=*
    echo "[install-unix] Antigravity relaunched! 6-Stage Boot Intro + SFX Music will load automatically."
}

install_macos() {
    local node_bin="$1"
    local plist_dir="$HOME/Library/LaunchAgents"
    local plist_path="$plist_dir/$SERVICE_LABEL.plist"
    mkdir -p "$plist_dir"

    cat > "$plist_path" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>$SERVICE_LABEL</string>
    <key>ProgramArguments</key>
    <array>
        <string>$node_bin</string>
        <string>$DAEMON_JS</string>
    </array>
    <key>WorkingDirectory</key>
    <string>$REPO_ROOT</string>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>$LOG_FILE</string>
    <key>StandardErrorPath</key>
    <string>$LOG_FILE</string>
</dict>
</plist>
EOF

    local uid_num
    uid_num="$(id -u)"
    launchctl bootout "gui/$uid_num/$SERVICE_LABEL" >/dev/null 2>&1 || launchctl unload "$plist_path" >/dev/null 2>&1 || true
    if launchctl bootstrap "gui/$uid_num" "$plist_path" >/dev/null 2>&1; then
        echo "[install-unix] LaunchAgent loaded via bootstrap: $plist_path"
    else
        launchctl load -w "$plist_path"
        echo "[install-unix] LaunchAgent loaded: $plist_path"
    fi

    local agy_app
    agy_app="$(find_antigravity_app_macos || true)"
    if [ -n "$agy_app" ]; then
        install_macos_launcher "$agy_app"
    fi
}

install_linux() {
    local node_bin="$1"
    if command -v systemctl >/dev/null 2>&1 && systemctl --user status >/dev/null 2>&1; then
        local unit_dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
        local unit_path="$unit_dir/$SYSTEMD_UNIT"
        mkdir -p "$unit_dir"

        cat > "$unit_path" <<EOF
[Unit]
Description=Antigravity Custom Theme Daemon
After=graphical-session.target

[Service]
Type=simple
WorkingDirectory=$REPO_ROOT
ExecStart=$node_bin $DAEMON_JS
Restart=always
RestartSec=3

[Install]
WantedBy=default.target
EOF

        systemctl --user daemon-reload
        systemctl --user enable --now "$SYSTEMD_UNIT"
        echo "[install-unix] systemd user service active: $unit_path"
    else
        echo "[install-unix] systemd --user unavailable; starting background process with nohup."
        nohup "$node_bin" "$DAEMON_JS" >> "$LOG_FILE" 2>&1 &
        echo "[install-unix] Daemon started (PID $!). Logs: $LOG_FILE"
    fi
}

cmd="${1:-install}"
if [ "$#" -gt 0 ]; then
    shift
fi

RELAUNCH=0
ENABLE_INTRO_SFX=0
for arg in "$@"; do
    case "$arg" in
        --relaunch) RELAUNCH=1 ;;
        --enable-intro-sfx) ENABLE_INTRO_SFX=1 ;;
    esac
done

case "$cmd" in
    --foreground|foreground|run)
        NODE_BIN="$(find_node)"
        ensure_payload
        stop_existing_pid
        exec "$NODE_BIN" "$DAEMON_JS"
        ;;
    stop)
        if [ "$(uname -s)" = "Darwin" ]; then
            launchctl bootout "gui/$(id -u)/$SERVICE_LABEL" >/dev/null 2>&1 || true
        elif command -v systemctl >/dev/null 2>&1; then
            systemctl --user stop "$SYSTEMD_UNIT" >/dev/null 2>&1 || true
        fi
        stop_existing_pid
        echo "[install-unix] Stopped."
        ;;
    status)
        if [ -f "$PID_FILE" ]; then
            pid="$(tr -d '[:space:]' < "$PID_FILE" || true)"
            if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
                echo "[install-unix] Running (PID $pid)"
                exit 0
            fi
        fi
        echo "[install-unix] Not running."
        exit 1
        ;;
    install)
        NODE_BIN="$(find_node)"
        ensure_payload
        stop_existing_pid
        if [ "$ENABLE_INTRO_SFX" -eq 1 ] || [ ! -f "$CFG_FILE" ]; then
            ensure_intro_sfx_config "$NODE_BIN"
        fi
        OS_NAME="$(uname -s)"
        case "$OS_NAME" in
            Darwin)
                install_macos "$NODE_BIN"
                if [ "$RELAUNCH" -eq 1 ]; then
                    AGY_APP="$(find_antigravity_app_macos || true)"
                    relaunch_macos "$AGY_APP"
                fi
                ;;
            Linux)
                install_linux "$NODE_BIN"
                ;;
            *)
                echo "[install-unix] Unsupported OS '$OS_NAME' for auto-start; running in background."
                nohup "$NODE_BIN" "$DAEMON_JS" >> "$LOG_FILE" 2>&1 &
                ;;
        esac
        ;;
    *)
        echo "Usage: $0 [install [--relaunch] [--enable-intro-sfx]|--foreground|stop|status]" >&2
        exit 2
        ;;
esac
