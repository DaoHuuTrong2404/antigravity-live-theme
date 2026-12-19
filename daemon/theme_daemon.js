#!/usr/bin/env node
"use strict";

/**
 * Antigravity Custom Theme Daemon (Windows / macOS / Linux)
 * Connects to Antigravity CDP (DevToolsActivePort), injects dist/theme_payload.js,
 * persists user theme preferences in theme_config.json, and hot-reloads on rebuild.
 */

const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");

if (typeof globalThis.WebSocket !== "function") {
	console.error(
		"[theme-daemon] Node.js >= 22 with built-in WebSocket is required.",
	);
	process.exit(1);
}

const ROOT_DIR = path.resolve(__dirname, "..");
const PID_FILE = path.join(ROOT_DIR, "daemon.pid");
const CONFIG_FILE =
	process.env.AGY_CONFIG_PATH || path.join(ROOT_DIR, "theme_config.json");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const ASSETS_DIR = path.join(ROOT_DIR, "themes", "assets");
const PAYLOAD_PATH = path.join(DIST_DIR, "theme_payload.js");
const LOG_FILE = path.join(ROOT_DIR, "daemon.log");
const DEFAULT_CONFIG = {};
const ASSET_MIME_TYPES = {
	".mp4": "video/mp4",
	".webm": "video/webm",
	".webp": "image/webp",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".svg": "image/svg+xml",
	".woff2": "font/woff2",
	".mp3": "audio/mpeg",
};
let mediaServer = null;
let mediaPort = 0;

function startMediaServer() {
	return new Promise((resolve) => {
		const srv = http.createServer((req, res) => {
			if (req.method !== "GET" && req.method !== "HEAD") {
				res.writeHead(405).end();
				return;
			}
			const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
			if (!urlPath.startsWith("/assets/")) {
				res.writeHead(404).end();
				return;
			}
			const rel = urlPath.slice("/assets/".length).replace(/^\/+/, "");
			const filePath = path.resolve(ASSETS_DIR, rel);
			if (
				!filePath.startsWith(ASSETS_DIR + path.sep) ||
				!fs.existsSync(filePath) ||
				!fs.statSync(filePath).isFile()
			) {
				res.writeHead(404).end();
				return;
			}
			const ext = path.extname(filePath).toLowerCase();
			const mime = ASSET_MIME_TYPES[ext];
			if (!mime) {
				res.writeHead(403).end();
				return;
			}
			const total = fs.statSync(filePath).size;
			const commonHeaders = {
				"Content-Type": mime,
				"Accept-Ranges": "bytes",
				"Cache-Control": "public, max-age=3600",
				"Access-Control-Allow-Origin": "*",
			};
			const rangeHdr = req.headers.range;
			if (rangeHdr) {
				const m = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHdr).trim());
				if (m) {
					const start = m[1] ? parseInt(m[1], 10) : 0;
					const end = m[2]
						? Math.min(total - 1, parseInt(m[2], 10))
						: total - 1;
					if (start >= total || end < start) {
						res.writeHead(416, { "Content-Range": `bytes */${total}` }).end();
						return;
					}
					res.writeHead(206, {
						...commonHeaders,
						"Content-Range": `bytes ${start}-${end}/${total}`,
						"Content-Length": end - start + 1,
					});
					if (req.method === "HEAD") {
						res.end();
						return;
					}
					const stream = fs.createReadStream(filePath, { start, end });
					req.on("close", () => stream.destroy());
					stream.pipe(res);
					return;
				}
			}
			res.writeHead(200, { ...commonHeaders, "Content-Length": total });
			if (req.method === "HEAD") {
				res.end();
				return;
			}
			const stream = fs.createReadStream(filePath);
			req.on("close", () => stream.destroy());
			stream.pipe(res);
		});
		srv.on("error", (err) => {
			log(`Media server skipped: ${err.message}`);
			resolve(0);
		});
		srv.listen(0, "127.0.0.1", () => {
			const addr = srv.address();
			mediaServer = srv;
			mediaPort = addr && typeof addr === "object" ? addr.port : 0;
			resolve(mediaPort);
		});
	});
}

function resolvePortFile() {
	if (process.env.AGY_PORT_FILE) {
		return process.env.AGY_PORT_FILE;
	}

	const home = os.homedir();
	let candidates;
	if (process.platform === "win32") {
		const appData =
			process.env.APPDATA || path.join(home, "AppData", "Roaming");
		candidates = [
			path.join(appData, "antigravity", "DevToolsActivePort"),
			path.join(appData, "Antigravity", "DevToolsActivePort"),
		];
	} else if (process.platform === "darwin") {
		const appSupport = path.join(home, "Library", "Application Support");
		candidates = [
			path.join(appSupport, "antigravity", "DevToolsActivePort"),
			path.join(appSupport, "Antigravity", "DevToolsActivePort"),
		];
	} else {
		const xdgConfig = process.env.XDG_CONFIG_HOME || path.join(home, ".config");
		candidates = [
			path.join(xdgConfig, "antigravity", "DevToolsActivePort"),
			path.join(xdgConfig, "Antigravity", "DevToolsActivePort"),
		];
	}

	return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}

function log(msg) {
	const line = `[${new Date().toISOString()}] ${msg}\n`;
	try {
		if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > 512 * 1024) {
			try {
				fs.renameSync(LOG_FILE, `${LOG_FILE}.1`);
			} catch (_) {
				fs.writeFileSync(LOG_FILE, "");
			}
		}
		fs.appendFileSync(LOG_FILE, line);
	} catch (_) {}
	if (process.stdout.isTTY || process.env.AGY_DAEMON_STDOUT === "1") {
		process.stdout.write(line);
	}
}

function isPidAlive(pid) {
	try {
		process.kill(pid, 0);
	} catch (_) {
		return false;
	}
	if (process.platform === "win32") {
		try {
			const { execFileSync } = require("child_process");
			const out = execFileSync(
				"tasklist",
				["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"],
				{ encoding: "utf8", timeout: 1500, windowsHide: true },
			);
			return /"node\.exe"/i.test(out);
		} catch (_) {
			return true;
		}
	}
	return true;
}

function tryWriteExclusivePid() {
	let fd;
	try {
		fd = fs.openSync(PID_FILE, "wx");
		fs.writeSync(fd, String(process.pid), null, "utf8");
		return true;
	} catch (err) {
		if (err && err.code === "EEXIST") {
			return false;
		}
		throw err;
	} finally {
		if (fd !== undefined) {
			try {
				fs.closeSync(fd);
			} catch (_) {}
		}
	}
}

function acquirePidLock() {
	if (tryWriteExclusivePid()) {
		return;
	}
	let existingPid = 0;
	let staleEmpty = false;
	try {
		const raw = fs.readFileSync(PID_FILE, "utf8").trim();
		existingPid = parseInt(raw, 10) || 0;
		if (!existingPid) {
			const st = fs.statSync(PID_FILE);
			staleEmpty = Date.now() - st.mtimeMs > 3000;
		}
	} catch (_) {
		staleEmpty = true;
	}
	if (existingPid && existingPid !== process.pid && isPidAlive(existingPid)) {
		if (process.env.AGY_DAEMON_STDOUT === "1") {
			log(
				`Another daemon instance is already running (PID ${existingPid}). Exiting.`,
			);
		}
		process.exit(0);
	}
	if (existingPid || staleEmpty) {
		try {
			fs.unlinkSync(PID_FILE);
		} catch (_) {}
		if (tryWriteExclusivePid()) {
			return;
		}
	}
	process.exit(0);
}

function removePidLock() {
	try {
		if (fs.existsSync(PID_FILE)) {
			const pid = parseInt(fs.readFileSync(PID_FILE, "utf8").trim(), 10);
			if (pid === process.pid) {
				fs.unlinkSync(PID_FILE);
			}
		}
	} catch (_) {}
}

function readConfig() {
	try {
		if (fs.existsSync(CONFIG_FILE)) {
			const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
			if (parsed && typeof parsed === "object") {
				return { ...DEFAULT_CONFIG, ...parsed };
			}
		}
	} catch (err) {
		log(`Failed reading theme_config.json: ${err.message}`);
	}
	return { ...DEFAULT_CONFIG };
}

function sanitizeConfigPatch(next) {
	if (!next || typeof next !== "object" || Array.isArray(next)) {
		return null;
	}
	const clean = {};
	for (const [k, v] of Object.entries(next)) {
		if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
		if (typeof k !== "string" || k.length > 64) continue;
		const t = typeof v;
		if (v === null || t === "boolean" || t === "number") {
			clean[k] = v;
		} else if (t === "string" && v.length <= 2048) {
			clean[k] = v;
		}
	}
	return clean;
}

function saveConfig(next) {
	const patch = sanitizeConfigPatch(next);
	if (!patch) return null;
	const tmpFile = `${CONFIG_FILE}.tmp.${process.pid}`;
	try {
		const prev = readConfig();
		const merged = { ...prev, ...patch };
		const prevJson = JSON.stringify(prev, null, 2);
		const nextJson = JSON.stringify(merged, null, 2);
		if (nextJson.length > 32768) {
			log("Rejected oversized theme_config.json update.");
			return null;
		}
		if (prevJson === nextJson) {
			return { config: merged, changed: false };
		}
		fs.writeFileSync(tmpFile, nextJson, "utf8");
		fs.renameSync(tmpFile, CONFIG_FILE);
		return { config: merged, changed: true };
	} catch (err) {
		try {
			if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
		} catch (_) {}
		log(`Failed saving theme_config.json: ${err.message}`);
		return null;
	}
}

let missingPayloadLogged = false;
let cachedPayloadFile = { mtimeMs: -1, size: -1, code: "" };
let cachedInjectedBundle = { key: "", source: "" };

function buildInjectedSource() {
	let stat;
	try {
		stat = fs.statSync(PAYLOAD_PATH);
	} catch (_) {
		if (!missingPayloadLogged) {
			log(
				`Payload not built yet (${PAYLOAD_PATH}). Run: python scripts/build_payload.py`,
			);
			missingPayloadLogged = true;
		}
		cachedPayloadFile = { mtimeMs: -1, size: -1, code: "" };
		cachedInjectedBundle = { key: "", source: "" };
		return null;
	}
	missingPayloadLogged = false;

	if (
		cachedPayloadFile.mtimeMs !== stat.mtimeMs ||
		cachedPayloadFile.size !== stat.size ||
		!cachedPayloadFile.code
	) {
		try {
			cachedPayloadFile = {
				mtimeMs: stat.mtimeMs,
				size: stat.size,
				code: fs.readFileSync(PAYLOAD_PATH, "utf8"),
			};
			cachedInjectedBundle = { key: "", source: "" };
		} catch (err) {
			log(`Failed reading theme_payload.js: ${err.message}`);
			return null;
		}
	}

	const cfgJson = JSON.stringify(readConfig());
	const assetBaseUrl = mediaPort ? `http://127.0.0.1:${mediaPort}/assets/` : "";
	const bundleKey = `${stat.mtimeMs}:${stat.size}:${assetBaseUrl}:${cfgJson}`;
	if (cachedInjectedBundle.key === bundleKey && cachedInjectedBundle.source) {
		return cachedInjectedBundle.source;
	}

	const cleanupLegacyHookUi = `try { if (typeof window.__AGY_HOOK_CTRL_CLEANUP__ === "function") { window.__AGY_HOOK_CTRL_CLEANUP__(); } delete window.__AGY_HOOK_CTRL_CLEANUP__; delete window.__AGY_HOOK_CONTROL_SYNC__; delete window.__AGY_OPEN_HOOK_MODAL__; delete window.__AGY_HOOK_STATE__; } catch (_) {}`;
	const source = `window.__AGY_INITIAL_CONFIG__ = ${cfgJson};\nwindow.__AGY_ASSET_BASE_URL__ = ${JSON.stringify(assetBaseUrl)};\n${cleanupLegacyHookUi}\n${cachedPayloadFile.code}`;
	cachedInjectedBundle = { key: bundleKey, source };
	return source;
}

function getPortInfo() {
	try {
		const portFile = resolvePortFile();
		if (!fs.existsSync(portFile)) return null;
		const lines = fs
			.readFileSync(portFile, "utf8")
			.trim()
			.split(/\r?\n/)
			.map((s) => s.trim())
			.filter(Boolean);
		const port = parseInt(lines[0], 10);
		if (!Number.isFinite(port) || port <= 0) return null;
		return { port, token: lines[1] || "" };
	} catch (_) {
		return null;
	}
}

function fetchJson(url) {
	return new Promise((resolve, reject) => {
		const req = http.get(url, { timeout: 5000 }, (res) => {
			let body = "";
			res.on("data", (chunk) => {
				body += chunk;
			});
			res.on("end", () => {
				try {
					resolve(JSON.parse(body));
				} catch (err) {
					reject(err);
				}
			});
		});
		req.on("timeout", () => req.destroy(new Error("HTTP timeout")));
		req.on("error", reject);
	});
}

const sessions = new Map();
const knownAgyOrigins = new Set();
const rejectedAgyOrigins = new Set();
const pendingRejectCounts = new Map();
let lastPort = null;
let reloadTimer = null;
let lastWinCheckAt = 0;
let winCheckInFlight = false;
let loggedNoCdpRunning = false;
let loggedEmptyTargetsKey = "";
let consecutiveJsonFailures = 0;

const WIN_REPAIR_PS = `
$ErrorActionPreference = 'SilentlyContinue'
$procs = Get-CimInstance Win32_Process -Filter "Name='Antigravity.exe'" | Where-Object { $_.CommandLine -notmatch '--type=' }
$running = [bool]($procs)
$hasCdpFlag = [bool]($procs | Where-Object { $_.CommandLine -match '--remote-debugging-port' })
$WshShell = New-Object -ComObject WScript.Shell
$byomVbs = Join-Path $env:APPDATA 'agy-byom\\launch-antigravity-silent.vbs'
$hasByom = Test-Path $byomVbs
$defaultAgyExe = Join-Path $env:LOCALAPPDATA 'Programs\\antigravity\\Antigravity.exe'
$smA = Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\Antigravity.lnk'
$smB = Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\Antigravity\\Antigravity.lnk'
$tb = Join-Path $env:APPDATA 'Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar\\Antigravity.lnk'
$links = @(
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Antigravity.lnk'),
  (Join-Path $HOME 'Desktop\\Antigravity.lnk'),
  (Join-Path $HOME 'OneDrive\\Desktop\\Antigravity.lnk'),
  (Join-Path $env:PUBLIC 'Desktop\\Antigravity.lnk'),
  $smA, $smB, $tb
) | Select-Object -Unique
$repaired = @()
foreach ($lnk in $links) {
  if (-not ($lnk -and (Test-Path $lnk))) { continue }
  $sc = $WshShell.CreateShortcut($lnk)
  $tp = [string]$sc.TargetPath
  $ar = [string]$sc.Arguments
  if ($tp -match 'wscript\\.exe$' -and $ar -match 'launch-antigravity-silent\\.vbs') { continue }
  if ($tp -notmatch 'Antigravity\\.exe$') { continue }
  $exeForIcon = if (Test-Path $tp) { $tp } else { $defaultAgyExe }
  if ($hasByom) {
    $sc.TargetPath = 'C:\\Windows\\System32\\wscript.exe'
    $sc.Arguments = ('"' + $byomVbs + '"')
    $sc.WorkingDirectory = Split-Path -Parent $exeForIcon
    $sc.IconLocation = ($exeForIcon + ',0')
    $sc.Description = 'Antigravity (BYOM + Custom Theme)'
    $sc.Save()
    $repaired += $lnk
  } elseif ($ar -notmatch '--remote-debugging-port') {
    $newArgs = ('--remote-debugging-port=0 ' + $ar).Trim()
    if ($newArgs -notmatch '--remote-allow-origins') { $newArgs = ($newArgs + ' --remote-allow-origins=*').Trim() }
    $sc.Arguments = $newArgs
    $sc.Save()
    $repaired += $lnk
  }
}
@{ running = $running; hasCdpFlag = $hasCdpFlag; repaired = @($repaired) } | ConvertTo-Json -Compress
`;

function checkAndRepairWindowsShortcuts(force = false) {
	if (process.platform !== "win32" || winCheckInFlight) return;
	const now = Date.now();
	if (!force && now - lastWinCheckAt < 60000) return;
	lastWinCheckAt = now;
	winCheckInFlight = true;
	const encoded = Buffer.from(WIN_REPAIR_PS, "utf16le").toString("base64");
	execFile(
		"powershell.exe",
		["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded],
		{ windowsHide: true, timeout: 6000 },
		(err, stdout) => {
			winCheckInFlight = false;
			if (err || !stdout) return;
			let res;
			try {
				res = JSON.parse(String(stdout).trim());
			} catch (_) {
				return;
			}
			if (Array.isArray(res.repaired) && res.repaired.length > 0) {
				log(
					`Repaired Windows shortcut(s) missing CDP flags: ${res.repaired.join("; ")}`,
				);
			}
			if (res.running && !res.hasCdpFlag) {
				if (!loggedNoCdpRunning) {
					loggedNoCdpRunning = true;
					log(
						"Antigravity.exe is running without --remote-debugging-port (e.g. after auto-update). Close and reopen Antigravity via shortcut to re-enable custom theme.",
					);
				}
			} else {
				loggedNoCdpRunning = false;
			}
		},
	);
}

function createSession(target) {
	let ws;
	try {
		ws = new globalThis.WebSocket(target.webSocketDebuggerUrl);
	} catch (err) {
		log(`WebSocket init failed for ${target.id}: ${err.message}`);
		return;
	}
	let nextId = 1;
	const pending = new Map();
	const session = { id: target.id, ws, target };
	sessions.set(target.id, session);

	function send(method, params = {}) {
		return new Promise((resolve, reject) => {
			if (ws.readyState !== 1) {
				reject(new Error("WebSocket is not open"));
				return;
			}
			const id = nextId++;
			pending.set(id, { resolve, reject });
			ws.send(JSON.stringify({ id, method, params }));
		});
	}

	session.reinject = async () => {
		const src = buildInjectedSource();
		if (!src) return;
		try {
			if (session.docScriptId) {
				try {
					await send("Page.removeScriptToEvaluateOnNewDocument", {
						identifier: session.docScriptId,
					});
				} catch (_) {}
			}
			const added = await send("Page.addScriptToEvaluateOnNewDocument", {
				source: src,
			});
			if (added && added.identifier) session.docScriptId = added.identifier;
			await send("Runtime.evaluate", { expression: src, awaitPromise: false });
		} catch (_) {}
	};

	ws.addEventListener("message", async (event) => {
		let msg;
		try {
			msg = JSON.parse(String(event.data));
		} catch (_) {
			return;
		}

		if (msg.id && pending.has(msg.id)) {
			const p = pending.get(msg.id);
			pending.delete(msg.id);
			if (msg.error) p.reject(new Error(msg.error.message || "CDP error"));
			else p.resolve(msg.result);
			return;
		}

		if (
			msg.method === "Runtime.bindingCalled" &&
			msg.params &&
			msg.params.name === "agySaveThemeConfig"
		) {
			try {
				const payload = JSON.parse(msg.params.payload || "{}");
				const saveRes = saveConfig(payload);
				if (saveRes && saveRes.changed) {
					for (const other of sessions.values()) {
						if (other.id !== target.id) {
							other.reinject();
						}
					}
				}
			} catch (err) {
				log(`Config binding error: ${err.message}`);
			}
			return;
		}

		if (
			msg.method === "Page.frameNavigated" &&
			msg.params &&
			msg.params.frame &&
			!msg.params.frame.parentId
		) {
			try {
				const check = await send("Runtime.evaluate", {
					expression: "typeof window.__AGY_LIVE_CLEANUP__ === 'function'",
					returnByValue: true,
				});
				if (!check || !check.result || check.result.value !== true) {
					await session.reinject();
				}
			} catch (_) {}
		}
	});

	ws.addEventListener("open", async () => {
		try {
			await send("Page.enable");
			await send("Runtime.enable");
			try {
				await send("Runtime.addBinding", { name: "agySaveThemeConfig" });
			} catch (_) {}

			const src = buildInjectedSource();
			if (src) {
				const added = await send("Page.addScriptToEvaluateOnNewDocument", {
					source: src,
				});
				if (added && added.identifier) session.docScriptId = added.identifier;
				await send("Runtime.evaluate", {
					expression: src,
					awaitPromise: false,
				});
			}
			log(`Attached target ${target.id} (${target.url})`);
		} catch (err) {
			log(`Attach error for ${target.id}: ${err.message}`);
		}
	});

	const cleanup = () => {
		for (const p of pending.values()) {
			p.reject(new Error("WebSocket closed"));
		}
		pending.clear();
		sessions.delete(target.id);
	};
	ws.addEventListener("close", cleanup);
	ws.addEventListener("error", cleanup);
}

function getUrlOrigin(rawUrl) {
	try {
		return new URL(String(rawUrl || "")).origin;
	} catch (_) {
		return "";
	}
}

function isCandidateWorkbenchTarget(target) {
	if (!target || target.type !== "page" || !target.webSocketDebuggerUrl) {
		return false;
	}
	const url = String(target.url || "");
	const title = String(target.title || "");
	if (
		!url ||
		url.startsWith("devtools://") ||
		url.startsWith("chrome-extension://") ||
		url.startsWith("plugin://") ||
		url.startsWith("about:") ||
		url.startsWith("data:")
	) {
		return false;
	}
	if (url.startsWith("vscode-file://") || url.startsWith("file://")) {
		return /workbench/i.test(url);
	}
	let parsed;
	try {
		parsed = new URL(url);
	} catch (_) {
		return false;
	}
	// Strictly forbid probing `localhost:*` web dev servers; Antigravity Desktop binds internal UI to 127.0.0.1.
	if (
		(parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
		parsed.hostname !== "127.0.0.1"
	) {
		return false;
	}
	if (rejectedAgyOrigins.has(parsed.origin)) {
		return false;
	}
	if (knownAgyOrigins.has(parsed.origin)) {
		return true;
	}
	if (
		/^\/(?:c\/[0-9a-f-]{36}|launchpad|workbench)(?:\/|$)/i.test(
			parsed.pathname,
		)
	) {
		return true;
	}
	return (
		parsed.pathname === "/" && / - Antigravity$|^Antigravity$/i.test(title)
	);
}

function verifyAntigravityWorkbenchDom(target) {
	return new Promise((resolve) => {
		let ws;
		let settled = false;
		const finish = (status) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			try {
				if (ws) ws.close();
			} catch (_) {}
			resolve(status);
		};
		const timer = setTimeout(() => finish("pending"), 2500);
		try {
			ws = new globalThis.WebSocket(target.webSocketDebuggerUrl);
		} catch (_) {
			finish("pending");
			return;
		}
		ws.addEventListener("open", () => {
			ws.send(
				JSON.stringify({
					id: 1,
					method: "Runtime.evaluate",
					params: {
						expression: `(() => {
							const hasShell = Boolean(document.querySelector('.agy-shell') || document.querySelector('.monaco-workbench'));
							const hasAgyDom = Boolean(document.querySelector('[data-testid="project-selector-trigger"], [data-main-content-body], [data-side-panel-body], .part.workbench') || /^\\/(?:c\\/|launchpad|workbench)/i.test(location.pathname || ''));
							if (hasShell && hasAgyDom) return 'verified';
							const rootEl = document.getElementById('root') || document.getElementById('app');
							if (document.readyState !== 'complete' || !document.body || document.body.children.length === 0 || (rootEl && rootEl.children.length === 0)) {
								return 'pending';
							}
							return 'rejected';
						})()`,
						returnByValue: true,
					},
				}),
			);
		});
		ws.addEventListener("message", (event) => {
			try {
				const msg = JSON.parse(String(event.data));
				if (msg.id === 1) {
					const val =
						msg.result && msg.result.result ? msg.result.result.value : null;
					finish(
						val === "verified" || val === "rejected" ? val : "pending",
					);
				}
			} catch (_) {}
		});
		ws.addEventListener("error", () => finish("pending"));
		ws.addEventListener("close", () => finish("pending"));
	});
}

async function isAntigravityTarget(target) {
	const url = String(target.url || "");
	if (url.startsWith("vscode-file://") || url.startsWith("file://")) {
		return /workbench/i.test(url);
	}
	const origin = getUrlOrigin(url);
	if (!origin || rejectedAgyOrigins.has(origin)) {
		return false;
	}
	if (knownAgyOrigins.has(origin)) {
		return true;
	}
	const status = await verifyAntigravityWorkbenchDom(target);
	if (status === "verified") {
		pendingRejectCounts.delete(origin);
		knownAgyOrigins.add(origin);
		return true;
	}
	if (status === "rejected") {
		const misses = (pendingRejectCounts.get(origin) || 0) + 1;
		if (misses >= 3) {
			pendingRejectCounts.delete(origin);
			rejectedAgyOrigins.add(origin);
		} else {
			pendingRejectCounts.set(origin, misses);
		}
	}
	return false;
}

async function scanPages() {
	const info = getPortInfo();
	if (!info) {
		consecutiveJsonFailures = 0;
		if (lastPort !== null) {
			for (const s of sessions.values()) {
				try {
					s.ws.close();
				} catch (_) {}
			}
			sessions.clear();
			knownAgyOrigins.clear();
			rejectedAgyOrigins.clear();
			pendingRejectCounts.clear();
			lastPort = null;
		}
		checkAndRepairWindowsShortcuts(lastWinCheckAt === 0);
		return;
	}

	if (lastPort !== null && lastPort !== info.port) {
		for (const s of sessions.values()) {
			try {
				s.ws.close();
			} catch (_) {}
		}
		sessions.clear();
		knownAgyOrigins.clear();
		rejectedAgyOrigins.clear();
		pendingRejectCounts.clear();
	}
	lastPort = info.port;

	let targets;
	try {
		targets = await fetchJson(`http://127.0.0.1:${info.port}/json`);
		consecutiveJsonFailures = 0;
	} catch (_) {
		consecutiveJsonFailures += 1;
		if (consecutiveJsonFailures >= 3) {
			for (const s of sessions.values()) {
				try {
					s.ws.close();
				} catch (_) {}
			}
			sessions.clear();
			lastPort = null;
		}
		checkAndRepairWindowsShortcuts(lastWinCheckAt === 0);
		return;
	}
	if (!Array.isArray(targets)) return;

	const candidatePages = targets.filter((t) => isCandidateWorkbenchTarget(t));

	const pages = [];
	for (const page of candidatePages) {
		if (sessions.has(page.id) || (await isAntigravityTarget(page))) {
			pages.push(page);
		}
	}

	if (targets.length > 0 && pages.length === 0) {
		const summary = targets
			.map((t) => `${t?.type || "?"}:${t?.url || ""}`)
			.join(", ");
		if (summary !== loggedEmptyTargetsKey) {
			loggedEmptyTargetsKey = summary;
			log(
				`CDP port ${info.port} returned ${targets.length} target(s), none matched page filter: ${summary}`,
			);
		}
	} else if (pages.length > 0) {
		loggedNoCdpRunning = false;
		loggedEmptyTargetsKey = "";
	}

	const liveIds = new Set(pages.map((p) => p.id));
	for (const [id, session] of sessions.entries()) {
		if (!liveIds.has(id)) {
			try {
				session.ws.close();
			} catch (_) {}
			sessions.delete(id);
		}
	}

	for (const page of pages) {
		if (!sessions.has(page.id)) {
			createSession(page);
		}
	}

	// Keep Windows shortcuts repaired even while attached (e.g. overwritten mid-session by auto-updater).
	checkAndRepairWindowsShortcuts(lastWinCheckAt === 0);
}

function watchPayload() {
	try {
		if (!fs.existsSync(DIST_DIR)) {
			fs.mkdirSync(DIST_DIR, { recursive: true });
		}
		fs.watch(DIST_DIR, (_eventType, filename) => {
			if (filename && filename !== "theme_payload.js") return;
			clearTimeout(reloadTimer);
			reloadTimer = setTimeout(() => {
				log(
					"Detected dist/theme_payload.js update; hot-reloading attached pages.",
				);
				for (const s of sessions.values()) {
					s.reinject();
				}
			}, 250);
		});
	} catch (err) {
		log(`fs.watch skipped: ${err.message}`);
	}
}

function shutdown(signal) {
	log(`Shutting down on ${signal}.`);
	if (mediaServer) {
		try {
			mediaServer.close();
		} catch (_) {}
		mediaServer = null;
	}
	for (const s of sessions.values()) {
		try {
			s.ws.close();
		} catch (_) {}
	}
	sessions.clear();
	removePidLock();
	process.exit(0);
}

process.on("uncaughtException", (err) => {
	log(`Uncaught exception: ${err && err.stack ? err.stack : err}`);
});
process.on("unhandledRejection", (reason) => {
	log(`Unhandled rejection: ${reason && reason.stack ? reason.stack : reason}`);
});

acquirePidLock();
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("exit", removePidLock);

let scanTimer = null;
async function scanLoop() {
	try {
		await scanPages();
	} catch (err) {
		log(`Scan loop error: ${err && err.message ? err.message : err}`);
	} finally {
		const delayMs = sessions.size > 0 ? 3000 : 1500;
		scanTimer = setTimeout(scanLoop, delayMs);
	}
}

startMediaServer().then((mPort) => {
	log(
		`Theme daemon started (PID ${process.pid}, platform=${process.platform}, portFile=${resolvePortFile()}, mediaPort=${mPort}).`,
	);
	watchPayload();
	scanLoop();
});
