(() => {
	if (typeof window.__AGY_LIVE_CLEANUP__ === "function") {
		try {
			window.__AGY_LIVE_CLEANUP__();
		} catch (e) {}
	}

	const THEMES = /*__THEMES_PLACEHOLDER__*/ {};
	const UI_SFX_DATA = /*__UI_SFX_PLACEHOLDER__*/ {};
	const MASCOT_SPRITES = /*__MASCOT_SPRITES_PLACEHOLDER__*/ {};
	const KONOHA_FONTS = /*__KONOHA_FONTS_PLACEHOLDER__*/ {};
	const THEME_KEYS = Object.keys(THEMES);
	const DEFAULT_THEME_KEY = THEME_KEYS[0] || "Default";
	let activeBootVideoBlobUrl = "";

	function resolveLocalAssetUrl(raw) {
		if (!raw) return "";
		if (
			raw.startsWith("data:") ||
			/^https?:\/\//i.test(raw) ||
			raw.startsWith("blob:")
		) {
			return raw;
		}
		const base = window.__AGY_ASSET_BASE_URL__ || "";
		if (!base) return "";
		const clean = String(raw).replace(/^assets\//i, "");
		return base + clean;
	}

	function ensureKonohaFontStyle() {
		if (document.getElementById("agy-konoha-fonts") || !document.head) return;
		const rules = [];
		if (KONOHA_FONTS.sedgwick_ave_vi) {
			rules.push(
				`@font-face { font-family: 'AgyBrushText'; font-style: normal; font-weight: 400; font-display: swap; src: url('${KONOHA_FONTS.sedgwick_ave_vi}') format('woff2'); unicode-range: U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB; }`,
			);
		}
		if (KONOHA_FONTS.sedgwick_ave_latin) {
			rules.push(
				`@font-face { font-family: 'AgyBrushText'; font-style: normal; font-weight: 400; font-display: swap; src: url('${KONOHA_FONTS.sedgwick_ave_latin}') format('woff2'); unicode-range: U+0000-024F, U+2000-206F, U+20AC, U+2122; }`,
			);
		}
		if (KONOHA_FONTS.sedgwick_disp_vi) {
			rules.push(
				`@font-face { font-family: 'AgyBrushDisplay'; font-style: normal; font-weight: 400; font-display: swap; src: url('${KONOHA_FONTS.sedgwick_disp_vi}') format('woff2'); unicode-range: U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB; }`,
			);
		}
		if (KONOHA_FONTS.sedgwick_disp_latin) {
			rules.push(
				`@font-face { font-family: 'AgyBrushDisplay'; font-style: normal; font-weight: 400; font-display: swap; src: url('${KONOHA_FONTS.sedgwick_disp_latin}') format('woff2'); unicode-range: U+0000-024F, U+2000-206F, U+20AC, U+2122; }`,
			);
		}
		if (!rules.length) return;
		const stEl = document.createElement("style");
		stEl.id = "agy-konoha-fonts";
		stEl.textContent = rules.join("\n");
		document.head.appendChild(stEl);
	}

	function releaseBootVideo(root = document) {
		const vid = root.getElementById
			? root.getElementById("agy-boot-video")
			: root.querySelector("#agy-boot-video");
		if (vid) {
			try {
				vid.pause();
				vid.removeAttribute("src");
				vid.load();
			} catch (_) {}
			try {
				vid.remove();
			} catch (_) {}
		}
		if (activeBootVideoBlobUrl) {
			try {
				URL.revokeObjectURL(activeBootVideoBlobUrl);
			} catch (_) {}
			activeBootVideoBlobUrl = "";
		}
	}

	const STORAGE_THEME = "agy_theme_v3";
	const STORAGE_BUBBLE = "agy_bubble_v3";
	const STORAGE_INPUT = "agy_input_v3";
	const STORAGE_DIMMING = "agy_dimming_v3";
	const STORAGE_WP_ENABLED = "agy_wp_enabled_v3";
	const STORAGE_CUSTOM_WP = "agy_custom_wp_v3";
	const STORAGE_PARTICLES = "agy_particles_v1";
	const STORAGE_MOTION = "agy_motion_v1";
	const STORAGE_BLINK = "agy_blink_v1";
	const STORAGE_IRIS = "agy_iris_v1";
	const STORAGE_BOOT_MODE = "agy_boot_mode_v1";
	const STORAGE_BOOT_SOUND = "agy_boot_sound_v1";
	const STORAGE_UI_SOUND = "agy_ui_sound_v1";
	const STORAGE_OP_NAME = "agy_op_name_v1";
	const STORAGE_OP_UID = "agy_op_uid_v1";
	const STORAGE_GREETING = "agy_greeting_v1";
	const STORAGE_HAS_VIDEO = "agy_has_custom_video_v1";
	const STORAGE_MASCOT = "agy_mascot_pack_v1";
	const STORAGE_WHIP_SOUND = "agy_whip_sound_v1";
	const SESSION_BOOT_DONE = "agy_boot_played_v1";

	const CHECK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

	const AGY_LOGO_SVG = (size = 44, cls = "") => `
    <svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="agyBootGrad" x1="12" y1="54" x2="52" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#2563eb"/>
          <stop offset="36%" stop-color="#38bdf8"/>
          <stop offset="68%" stop-color="#facc15"/>
          <stop offset="100%" stop-color="#ef4444"/>
        </linearGradient>
      </defs>
      <path class="agy-logo-ribbon" d="M12 52 C18 48, 23 30, 28 14 C29.5 9.5, 34.5 9.5, 36 14 C41 30, 46 48, 52 52 C47 52, 42.5 44, 38.5 35 C35.5 28.5, 28.5 28.5, 25.5 35 C21.5 44, 17 52, 12 52 Z" fill="url(#agyBootGrad)"/>
    </svg>
  `;

	const AGY_KONOHA_OUTLINE_SVG = (size = 44) => `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 0 12px rgba(250,204,21,0.85)) drop-shadow(0 0 24px rgba(249,115,22,0.55));">
      <defs>
        <linearGradient id="agyKonohaOutGrad" x1="12" y1="54" x2="52" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#f97316"/>
          <stop offset="50%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#fef3c7"/>
        </linearGradient>
      </defs>
      <path d="M12 52 C18 48, 23 30, 28 14 C29.5 9.5, 34.5 9.5, 36 14 C41 30, 46 48, 52 52 C47 52, 42.5 44, 38.5 35 C35.5 28.5, 28.5 28.5, 25.5 35 C21.5 44, 17 52, 12 52 Z" fill="rgba(249,115,22,0.14)" stroke="url(#agyKonohaOutGrad)" stroke-width="2.4" stroke-linejoin="round"/>
    </svg>
  `;

	const MINI_NEKO_SVG = `
    <svg width="24" height="22" viewBox="0 0 28 26" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 11 L7 3 L12 8 Q14 7.5 16 8 L21 3 L23 11 Q25 14 24 19 Q22 23 14 23 Q6 23 4 19 Q3 14 5 11 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
      <path d="M7.2 5.2 L6.2 9.5 L10.2 8.2 Z" fill="#f472b6" opacity="0.75"/>
      <path d="M20.8 5.2 L21.8 9.5 L17.8 8.2 Z" fill="#38bdf8" opacity="0.75"/>
      <circle cx="10.2" cy="14.8" r="1.4" fill="#db2777"/>
      <circle cx="17.8" cy="14.8" r="1.4" fill="#d97706"/>
      <path d="M12.2 17.3 Q13.1 18.6 14 17.5 Q14.9 18.6 15.8 17.3" stroke="#334155" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="8" cy="16.8" r="1.3" fill="#fbcfe8" opacity="0.8"/>
      <circle cx="20" cy="16.8" r="1.3" fill="#fbcfe8" opacity="0.8"/>
    </svg>
  `;

	const SANTA_CLAUS_SVG = `
    <svg width="38" height="38" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Santa Hat -->
      <path d="M12 20 C13 9, 24 4, 35 10 C40 13, 42 18, 39 22 C36 19, 32 18, 29 20 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.2"/>
      <circle cx="40" cy="22" r="3.8" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.9"/>
      <rect x="10.5" y="17.5" width="23.5" height="5.5" rx="2.75" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.9"/>
      <!-- Face & Ears -->
      <circle cx="11.5" cy="26.5" r="2.6" fill="#fed7aa" stroke="#9a3412" stroke-width="0.8"/>
      <circle cx="32.5" cy="26.5" r="2.6" fill="#fed7aa" stroke="#9a3412" stroke-width="0.8"/>
      <circle cx="22" cy="26.5" r="10" fill="#fed7aa" stroke="#9a3412" stroke-width="1"/>
      <!-- Rosy Cheeks & Eyes -->
      <circle cx="18.2" cy="25.2" r="1.3" fill="#1e293b"/>
      <circle cx="25.8" cy="25.2" r="1.3" fill="#1e293b"/>
      <circle cx="16.2" cy="27.6" r="1.6" fill="#fb7185" opacity="0.65"/>
      <circle cx="27.8" cy="27.6" r="1.6" fill="#fb7185" opacity="0.65"/>
      <!-- Fluffy White Beard & Mustache -->
      <path d="M12 27.5 C11.5 36.5, 16.5 42.5, 22 43 C27.5 42.5, 32.5 36.5, 32 27.5 C29 30.5, 25.5 31.5, 22 31 C18.5 31.5, 15 30.5, 12 27.5 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
      <path d="M15.5 29.2 Q18.8 27.2 22 29.5 Q25.2 27.2 28.5 29.2 Q25.5 32.2 22 30.8 Q18.5 32.2 15.5 29.2 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.8"/>
      <!-- Red Nose -->
      <circle cx="22" cy="27.2" r="1.9" fill="#ef4444" stroke="#991b1b" stroke-width="0.7"/>
      <!-- Little Waving Mitten & Gold Star -->
      <circle cx="38.5" cy="34" r="3.4" fill="#dc2626" stroke="#7f1d1d" stroke-width="0.9"/>
      <circle cx="38.5" cy="37.2" r="2.2" fill="#ffffff"/>
      <path d="M41 9 L42 11.6 L44.6 12.6 L42 13.6 L41 16.2 L40 13.6 L37.4 12.6 L40 11.6 Z" fill="#fde047"/>
    </svg>
  `;

	const INPUT_STYLES = {
		sync: {
			label: "Synced Ornament Frame",
			desc: "Follows the active theme borders & decorative SVG ornament",
		},
		double_gold: {
			label: "Amber Gold Double Border",
			desc: "Warm metallic double border with corner filigree",
		},
		glass: {
			label: "Translucent Crystal Glass",
			desc: "Lets more of your animated backdrop shine through",
		},
		minimal: {
			label: "Minimal Clean",
			desc: "Sleek subtle border without top decorative stickers",
		},
	};

	const KONOHA_SEAL_SVG = (size = 110) => `
    <svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="60" cy="60" r="54" stroke="rgba(251,146,60,0.42)" stroke-width="1.4" stroke-dasharray="6 5"/>
      <circle cx="60" cy="60" r="44" stroke="rgba(250,204,21,0.55)" stroke-width="1.2"/>
      <circle cx="60" cy="60" r="32" stroke="rgba(249,115,22,0.45)" stroke-width="1" stroke-dasharray="3 4"/>
      <path d="M60 60 C60 50, 71 49, 73 59 C75 70, 61 78, 51 73 C40 67, 39 50, 49 41 C61 31, 79 36, 83 51" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M83 51 L91 45" stroke="#f97316" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="60" cy="60" r="3.4" fill="#fde047"/>
    </svg>
  `;

	const NARUTO_QUOTES = [
		"Ninja không bao giờ nuốt lời — code tới bến thôi, dattebayo!",
		"Chakra Cửu Vĩ đã đầy, hôm nay Sensei build tính năng gì nào?",
		"Xong task này đi làm bát Ramen Ichiraku nha!",
	];

	const SHIN_QUOTES = [
		"Sensei iu ơi cần làm gì dạ",
		"Mê cu Shin lắm đúng hông dạ cục dàng",
		"Cố lên nha Shin vẫn đợi Sensei",
	];
	const DUO_SHIN_ACTIVE_QUOTES = [
		"Làm nhanh lên!",
		"Code lẹ đi bé ơi!",
		"Test pass hết nha!",
	];
	const DUO_AGY_QUOTES = [
		"Huhu nước mắt ngập bàn phím rồi 😭😭",
		"Đừng quất nữa mà tui gõ hết tốc lực rồi huhu",
		"Code xong liền đây đừng vả tui nữa bro 😭",
	];
	let shinQuoteIdx = -1;
	let shinSpeechTimer = 0;
	let shinHopTimer = 0;
	let duoRafId = 0;
	let duoShinSpeechTimer = 0;
	let duoAgySpeechTimer = 0;
	let duoShinQuoteIdx = 0;
	let duoAgyQuoteIdx = -1;
	let duoLastBusy = null;
	let duoLastFrameTs = 0;
	let duoLastTriggerWallTs = 0;
	let duoShotStartTs = 0;
	let duoShotActive = false;
	let duoCryBurstFired = false;
	let duoTearParticles = [];
	const DUO_WHIP_WINDOW_MS = 1050;

	// --- IndexedDB helper for large custom .mp4 / .webm live wallpapers ---
	const IDB_NAME = "agy_custom_theme_media_v1";
	const IDB_STORE = "videos";
	let activeVideoObjectUrl = "";

	function openMediaDb() {
		return new Promise((resolve, reject) => {
			if (!window.indexedDB) {
				reject(new Error("IndexedDB unavailable"));
				return;
			}
			const req = window.indexedDB.open(IDB_NAME, 1);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains(IDB_STORE)) {
					db.createObjectStore(IDB_STORE);
				}
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => reject(req.error);
		});
	}

	async function saveCustomVideoBlob(blob) {
		const db = await openMediaDb();
		return new Promise((resolve, reject) => {
			const tx = db.transaction(IDB_STORE, "readwrite");
			tx.objectStore(IDB_STORE).put(blob, "active_video");
			tx.oncomplete = () => {
				db.close();
				resolve();
			};
			tx.onerror = () => {
				db.close();
				reject(tx.error);
			};
		});
	}

	async function loadCustomVideoBlob() {
		try {
			const db = await openMediaDb();
			return await new Promise((resolve) => {
				const tx = db.transaction(IDB_STORE, "readonly");
				const req = tx.objectStore(IDB_STORE).get("active_video");
				req.onsuccess = () => {
					db.close();
					resolve(req.result || null);
				};
				req.onerror = () => {
					db.close();
					resolve(null);
				};
			});
		} catch (_) {
			return null;
		}
	}

	async function clearCustomVideoBlob() {
		try {
			const db = await openMediaDb();
			await new Promise((resolve) => {
				const tx = db.transaction(IDB_STORE, "readwrite");
				tx.objectStore(IDB_STORE).delete("active_video");
				tx.oncomplete = () => {
					db.close();
					resolve();
				};
				tx.onerror = () => {
					db.close();
					resolve();
				};
			});
		} catch (_) {}
		if (activeVideoObjectUrl) {
			try {
				URL.revokeObjectURL(activeVideoObjectUrl);
			} catch (_) {}
			activeVideoObjectUrl = "";
		}
	}

	function getState() {
		const init = window.__AGY_INITIAL_CONFIG__ || {};
		const rawTheme =
			localStorage.getItem(STORAGE_THEME) ||
			init.themeName ||
			DEFAULT_THEME_KEY;
		const themeName = THEMES[rawTheme] ? rawTheme : DEFAULT_THEME_KEY;
		const thObj = THEMES[themeName] || {};
		const rawBubble =
			localStorage.getItem(STORAGE_BUBBLE) || init.bubbleName || themeName;
		const bubbleName = THEMES[rawBubble] ? rawBubble : themeName;
		const inputStyle =
			localStorage.getItem(STORAGE_INPUT) || init.inputStyle || "sync";
		const defaultDim = themeName === "Tawa Winter Live" ? 30 : 69;
		const dimming = parseInt(
			localStorage.getItem(STORAGE_DIMMING) ||
				(init.dimming !== undefined ? init.dimming : String(defaultDim)),
			10,
		);
		const wpEnabled =
			localStorage.getItem(STORAGE_WP_ENABLED) !== null
				? localStorage.getItem(STORAGE_WP_ENABLED) !== "false"
				: init.wpEnabled !== undefined
					? init.wpEnabled
					: true;
		const customWp =
			localStorage.getItem(STORAGE_CUSTOM_WP) || init.customWp || "";
		const particles =
			localStorage.getItem(STORAGE_PARTICLES) ||
			init.particles ||
			thObj.particles ||
			"snow";
		const motionEnabled =
			localStorage.getItem(STORAGE_MOTION) !== null
				? localStorage.getItem(STORAGE_MOTION) !== "false"
				: init.motionEnabled !== undefined
					? init.motionEnabled
					: thObj.motionBreathing !== false;
		const blinkEnabled =
			localStorage.getItem(STORAGE_BLINK) !== null
				? localStorage.getItem(STORAGE_BLINK) !== "false"
				: init.blinkEnabled !== undefined
					? init.blinkEnabled
					: true;
		const irisEnabled =
			localStorage.getItem(STORAGE_IRIS) !== null
				? localStorage.getItem(STORAGE_IRIS) !== "false"
				: init.irisEnabled !== undefined
					? init.irisEnabled
					: true;
		const bootMode =
			localStorage.getItem(STORAGE_BOOT_MODE) || init.bootMode || "interactive";
		const bootSound =
			localStorage.getItem(STORAGE_BOOT_SOUND) !== null
				? localStorage.getItem(STORAGE_BOOT_SOUND) !== "false"
				: init.bootSound !== undefined
					? init.bootSound
					: true;
		const uiSoundEnabled =
			localStorage.getItem(STORAGE_UI_SOUND) !== null
				? localStorage.getItem(STORAGE_UI_SOUND) !== "false"
				: init.uiSoundEnabled !== undefined
					? init.uiSoundEnabled
					: true;
		const operatorName =
			localStorage.getItem(STORAGE_OP_NAME) || init.operatorName || "SENSEI";
		const operatorUid =
			localStorage.getItem(STORAGE_OP_UID) || init.operatorUid || "0042";
		const greetingText =
			localStorage.getItem(STORAGE_GREETING) !== null
				? localStorage.getItem(STORAGE_GREETING)
				: init.greetingText !== undefined
					? init.greetingText
					: thObj.defaultGreeting ||
						"Tawa đã sẵn sàng rồi, hôm nay sensei muốn code gì nào";
		const hasCustomVideo = localStorage.getItem(STORAGE_HAS_VIDEO) === "true";
		const mascotPack =
			localStorage.getItem(STORAGE_MASCOT) || init.mascotPack || "shinchan";
		const whipSoundEnabled =
			localStorage.getItem(STORAGE_WHIP_SOUND) !== null
				? localStorage.getItem(STORAGE_WHIP_SOUND) !== "false"
				: init.whipSoundEnabled !== undefined
					? init.whipSoundEnabled
					: true;

		return {
			themeName,
			bubbleName,
			inputStyle,
			dimming: Number.isFinite(dimming) ? dimming : defaultDim,
			wpEnabled,
			customWp,
			particles,
			motionEnabled,
			blinkEnabled,
			irisEnabled,
			bootMode,
			bootSound,
			uiSoundEnabled,
			whipSoundEnabled,
			operatorName,
			operatorUid,
			greetingText,
			hasCustomVideo,
			mascotPack,
		};
	}

	function serializeDiskConfig(st) {
		const toDisk = { ...st };
		if (toDisk.customWp && toDisk.customWp.length > 512 * 1024) {
			delete toDisk.customWp;
		}
		return toDisk;
	}

	function persistState(st, overrides = {}, opts = {}) {
		const syncDisk = opts.syncDisk !== false;
		try {
			localStorage.setItem(STORAGE_THEME, st.themeName);
			localStorage.setItem(STORAGE_BUBBLE, st.bubbleName);
			localStorage.setItem(STORAGE_INPUT, st.inputStyle);
			localStorage.setItem(STORAGE_DIMMING, String(st.dimming));
			localStorage.setItem(STORAGE_WP_ENABLED, String(st.wpEnabled));
			localStorage.setItem(STORAGE_PARTICLES, st.particles);
			localStorage.setItem(STORAGE_MOTION, String(st.motionEnabled));
			localStorage.setItem(STORAGE_BLINK, String(st.blinkEnabled));
			localStorage.setItem(STORAGE_IRIS, String(st.irisEnabled));
			localStorage.setItem(STORAGE_BOOT_MODE, st.bootMode);
			localStorage.setItem(STORAGE_BOOT_SOUND, String(st.bootSound));
			localStorage.setItem(STORAGE_UI_SOUND, String(st.uiSoundEnabled));
			localStorage.setItem(
				STORAGE_WHIP_SOUND,
				String(st.whipSoundEnabled !== false),
			);
			localStorage.setItem(STORAGE_OP_NAME, st.operatorName);
			localStorage.setItem(STORAGE_OP_UID, st.operatorUid);
			localStorage.setItem(STORAGE_GREETING, st.greetingText);
			localStorage.setItem(
				STORAGE_HAS_VIDEO,
				String(Boolean(st.hasCustomVideo)),
			);
			localStorage.setItem(STORAGE_MASCOT, st.mascotPack || "shinchan");
			if (overrides.customWp !== undefined) {
				localStorage.setItem(STORAGE_CUSTOM_WP, overrides.customWp);
			}
		} catch (e) {}

		if (syncDisk && window.agySaveThemeConfig) {
			try {
				const diskJson = JSON.stringify(serializeDiskConfig(st));
				if (window.__AGY_LAST_DISK_JSON__ !== diskJson) {
					window.__AGY_LAST_DISK_JSON__ = diskJson;
					window.agySaveThemeConfig(diskJson);
				}
			} catch (e) {}
		}
	}

	function resolveMascotConfig(st, bubbleTheme, mainTheme) {
		const pack = st.mascotPack || "shinchan";
		const shinTheme = THEMES["Shinchan Live"] || {};
		const workSticker =
			bubbleTheme.workingSticker ||
			(mainTheme && mainTheme.workingSticker) ||
			"";
		const workSource = bubbleTheme.workingSticker
			? bubbleTheme
			: mainTheme && mainTheme.workingSticker
				? mainTheme
				: bubbleTheme;
		if (pack === "off") {
			return {
				aiUrl: "",
				aiW: 0,
				aiH: 0,
				aiTop: 0,
				aiLeft: 0,
				workUrl: "",
				workW: 0,
				workH: 0,
				workTop: 0,
				workLeft: 0,
				compUrl: "",
				compW: 0,
				compH: 0,
				compTop: 0,
				compRight: 0,
				compIsOrnament: false,
				isDuoWhip: false,
			};
		}
		if (pack === "shin_whip_agy") {
			return {
				aiUrl: bubbleTheme.aiSticker || "",
				aiW: bubbleTheme.aiStickerW || 108,
				aiH: bubbleTheme.aiStickerH || 75,
				aiTop: bubbleTheme.aiStickerTop ?? -58,
				aiLeft: bubbleTheme.aiStickerLeft ?? 10,
				workUrl: "",
				workW: 0,
				workH: 0,
				workTop: 0,
				workLeft: 0,
				compUrl: "",
				compW: 0,
				compH: 0,
				compTop: 0,
				compRight: 0,
				compIsOrnament: false,
				isDuoWhip: true,
			};
		}
		if (
			pack === "shinchan" &&
			(shinTheme.aiSticker || shinTheme.composerSticker)
		) {
			return {
				aiUrl: shinTheme.aiSticker || "",
				aiW: shinTheme.aiStickerW || 108,
				aiH: shinTheme.aiStickerH || 75,
				aiTop: shinTheme.aiStickerTop ?? -58,
				aiLeft: shinTheme.aiStickerLeft ?? 10,
				workUrl: workSticker,
				workW: workSource.workingStickerW || 94,
				workH: workSource.workingStickerH || 95,
				workTop: workSource.workingStickerTop ?? -90,
				workLeft: workSource.workingStickerLeft ?? -2,
				compUrl: shinTheme.composerSticker || shinTheme.sticker || "",
				compW: shinTheme.composerStickerW || shinTheme.stickerW || 78,
				compH: shinTheme.composerStickerH || shinTheme.stickerH || 98,
				compTop: shinTheme.composerStickerTop ?? shinTheme.stickerTop ?? -72,
				compRight:
					shinTheme.composerStickerRight ?? shinTheme.stickerRight ?? 18,
				compIsOrnament: false,
			};
		}
		const compUrl = bubbleTheme.composerSticker || bubbleTheme.sticker || "";
		return {
			aiUrl: bubbleTheme.aiSticker || "",
			aiW: bubbleTheme.aiStickerW || 108,
			aiH: bubbleTheme.aiStickerH || 75,
			aiTop: bubbleTheme.aiStickerTop ?? -58,
			aiLeft: bubbleTheme.aiStickerLeft ?? 10,
			workUrl: workSticker,
			workW: workSource.workingStickerW || 94,
			workH: workSource.workingStickerH || 95,
			workTop: workSource.workingStickerTop ?? -90,
			workLeft: workSource.workingStickerLeft ?? -2,
			compUrl,
			compW: bubbleTheme.composerStickerW || bubbleTheme.stickerW || 78,
			compH: bubbleTheme.composerStickerH || bubbleTheme.stickerH || 98,
			compTop: bubbleTheme.composerStickerTop ?? bubbleTheme.stickerTop ?? -72,
			compRight:
				bubbleTheme.composerStickerRight ?? bubbleTheme.stickerRight ?? 18,
			compIsOrnament: Boolean(
				bubbleTheme.isOrnament && !bubbleTheme.composerSticker,
			),
			centerUrl: bubbleTheme.composerMascot || "",
			centerW: bubbleTheme.composerMascotW || 56,
			centerH: bubbleTheme.composerMascotH || 78,
			centerTop: bubbleTheme.composerMascotTop ?? -60,
			centerWalk: Boolean(bubbleTheme.composerMascotWalk),
			centerFrames: Math.max(1, Number(bubbleTheme.composerMascotFrames || 1)),
		};
	}

	// --- Procedural Sci-Fi Crystal Audio Synth (Zero external MP3 bloat) ---
	let audioCtx = null;
	function playBootTone(kind) {
		const st = getState();
		if (!st.bootSound) return;
		try {
			const Ctx = window.AudioContext || window.webkitAudioContext;
			if (!Ctx) return;
			if (!audioCtx) audioCtx = new Ctx();
			if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
			const now = audioCtx.currentTime;

			const note = (freq, start, dur, gainVal = 0.055, type = "sine") => {
				const osc = audioCtx.createOscillator();
				const g = audioCtx.createGain();
				osc.type = type;
				osc.frequency.setValueAtTime(freq, now + start);
				g.gain.setValueAtTime(0.0001, now + start);
				g.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.015);
				g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
				osc.connect(g);
				g.connect(audioCtx.destination);
				osc.start(now + start);
				osc.stop(now + start + dur + 0.02);
			};

			if (kind === "click") {
				note(740, 0, 0.09, 0.05, "triangle");
				note(1108.7, 0.035, 0.14, 0.045, "sine");
			} else if (kind === "scan") {
				[587.3, 739.9, 880, 1174.6].forEach((f, idx) =>
					note(f, idx * 0.065, 0.16, 0.035, "sine"),
				);
			} else if (kind === "verify") {
				note(659.25, 0, 0.22, 0.045, "sine");
				note(987.77, 0.08, 0.3, 0.05, "sine");
			} else if (kind === "welcome") {
				[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) =>
					note(f, idx * 0.055, 0.48, 0.045, "sine"),
				);
			}
		} catch (_) {}
	}

	function getAudioContext() {
		const Ctx = window.AudioContext || window.webkitAudioContext;
		if (!Ctx) return null;
		if (!audioCtx) audioCtx = new Ctx();
		if (audioCtx.state === "suspended") {
			audioCtx.resume().catch(() => {});
		}
		return audioCtx;
	}

	const decodedSfxBuffers = {};
	const decodingSfxPromises = {};
	let sfxPrewarmed = false;
	let bootPrewarmed = false;
	let activeBootVoice = null;
	let pendingBootCue = null;
	let bootAudioSeq = 0;
	let bootUnlockAc = null;
	const SFX_GAIN_MAP = {
		"chat-focus": 0.55,
		"model-open": 0.58,
		"model-select": 0.65,
		"whip-crack": 0.44,
		"boot-ignition": 0.72,
		"boot-auth": 0.82,
		"boot-identity": 0.74,
		"boot-confirm": 0.82,
		"boot-verified": 0.82,
		"boot-welcome": 0.84,
		"konoha-boot-ignition": 0.76,
		"konoha-boot-auth": 0.82,
		"konoha-boot-identity": 0.78,
		"konoha-boot-confirm": 0.84,
		"konoha-boot-welcome": 0.88,
		"konoha-dattebayo": 0.86,
		"konoha-chat-focus": 0.58,
		"konoha-model-open": 0.62,
		"konoha-model-select": 0.66,
	};

	function dataUriToArrayBuffer(dataUri) {
		const commaIdx = String(dataUri || "").indexOf(",");
		const b64 = commaIdx >= 0 ? dataUri.slice(commaIdx + 1) : dataUri;
		const bin = atob(b64);
		const bytes = new Uint8Array(bin.length);
		for (let i = 0; i < bin.length; i++) {
			bytes[i] = bin.charCodeAt(i);
		}
		return bytes.buffer;
	}

	function ensureSfxBuffer(ctx, kind) {
		if (decodedSfxBuffers[kind]) {
			return Promise.resolve(decodedSfxBuffers[kind]);
		}
		const dataUri = UI_SFX_DATA[kind];
		if (!dataUri) return Promise.resolve(null);
		if (!decodingSfxPromises[kind]) {
			decodingSfxPromises[kind] = Promise.resolve()
				.then(() => ctx.decodeAudioData(dataUriToArrayBuffer(dataUri)))
				.then((buf) => {
					decodedSfxBuffers[kind] = buf;
					return buf;
				})
				.catch(() => null);
		}
		return decodingSfxPromises[kind];
	}

	let bootAnalyser = null;
	function ensureBootAnalyser(ctx) {
		if (!ctx) return null;
		if (!bootAnalyser) {
			try {
				bootAnalyser = ctx.createAnalyser();
				bootAnalyser.fftSize = 64;
				bootAnalyser.smoothingTimeConstant = 0.76;
				bootAnalyser.connect(ctx.destination);
			} catch (_) {
				bootAnalyser = null;
			}
		}
		return bootAnalyser;
	}

	function playDecodedBuffer(ctx, buf, kind) {
		const src = ctx.createBufferSource();
		const g = ctx.createGain();
		src.buffer = buf;
		g.gain.value = SFX_GAIN_MAP[kind] || 0.6;
		src.connect(g);
		const an =
			kind.startsWith("boot-") || kind.startsWith("konoha-boot-")
				? ensureBootAnalyser(ctx)
				: null;
		if (an) {
			g.connect(an);
		} else {
			g.connect(ctx.destination);
		}
		src.start(0);
		return { src, gain: g };
	}

	function detachBootUnlock() {
		if (bootUnlockAc) {
			try {
				bootUnlockAc.abort();
			} catch (_) {}
			bootUnlockAc = null;
		}
	}

	function stopBootClip(fadeSec = 0.05, keepIfWelcome = false) {
		pendingBootCue = null;
		if (!activeBootVoice) return;
		if (keepIfWelcome && activeBootVoice.keepOnExit) return;
		const cur = activeBootVoice;
		activeBootVoice = null;
		try {
			const ctx = getAudioContext();
			const now = ctx ? ctx.currentTime : 0;
			if (cur.gain && cur.gain.gain && ctx) {
				cur.gain.gain.cancelScheduledValues(now);
				cur.gain.gain.setValueAtTime(
					Math.max(0.0001, cur.gain.gain.value || 0.5),
					now,
				);
				cur.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
			}
			setTimeout(
				() => {
					try {
						cur.src.stop();
					} catch (_) {}
					try {
						cur.src.disconnect();
					} catch (_) {}
				},
				Math.max(20, Math.round(fadeSec * 1000) + 25),
			);
		} catch (_) {
			try {
				cur.src.stop();
			} catch (_) {}
		}
	}

	function isBootSfxKey(k) {
		return k.startsWith("boot-") || k.startsWith("konoha-boot-");
	}

	function prewarmUiSfx(ctx) {
		if (sfxPrewarmed || !ctx) return;
		sfxPrewarmed = true;
		for (const k of Object.keys(UI_SFX_DATA)) {
			if (!isBootSfxKey(k)) ensureSfxBuffer(ctx, k);
		}
	}

	function prewarmBootSfx(ctx) {
		if (bootPrewarmed || !ctx) return;
		bootPrewarmed = true;
		for (const k of Object.keys(UI_SFX_DATA)) {
			if (isBootSfxKey(k)) ensureSfxBuffer(ctx, k);
		}
	}

	function ensureBootUnlock() {
		if (bootUnlockAc || typeof AbortController === "undefined") return;
		bootUnlockAc = new AbortController();
		const sig = bootUnlockAc.signal;
		const unlock = () => {
			try {
				const ctx = getAudioContext();
				if (!ctx) return;
				ctx
					.resume()
					.then(() => {
						if (ctx.state === "running") {
							detachBootUnlock();
							const p = pendingBootCue;
							if (p && p.seq === bootAudioSeq) {
								pendingBootCue = null;
								playBootClip(p.key, { ...p.opts, fromUnlock: true });
							}
						}
					})
					.catch(() => {});
			} catch (_) {}
		};
		for (const ev of ["pointerdown", "mousedown", "keydown", "touchstart"]) {
			window.addEventListener(ev, unlock, {
				capture: true,
				passive: true,
				signal: sig,
			});
		}
	}

	function playBootClip(key, opts = {}) {
		if (!opts.force && !getState().bootSound) return false;
		const seq = ++bootAudioSeq;
		stopBootClip(0.04, false);
		const ctx = getAudioContext();
		if (!ctx) {
			if (opts.fallbackKind) playBootTone(opts.fallbackKind);
			return false;
		}
		prewarmBootSfx(ctx);

		const dataUri = UI_SFX_DATA[key];
		if (!dataUri) {
			if (opts.fallbackKind) playBootTone(opts.fallbackKind);
			return false;
		}

		const startBuf = (buf, sourceTag) => {
			if (seq !== bootAudioSeq || !buf) return;
			if (!opts.force && !getState().bootSound) return;
			if (ctx.state !== "running") {
				pendingBootCue = { key, opts, seq };
				ensureBootUnlock();
				ctx
					.resume()
					.then(() => {
						if (
							ctx.state === "running" &&
							pendingBootCue &&
							pendingBootCue.seq === bootAudioSeq
						) {
							const p = pendingBootCue;
							pendingBootCue = null;
							detachBootUnlock();
							startBuf(buf, "sample-resume");
							void p;
						}
					})
					.catch(() => {});
				return;
			}
			detachBootUnlock();
			const node = playDecodedBuffer(ctx, buf, key);
			activeBootVoice = {
				src: node.src,
				gain: node.gain,
				key,
				keepOnExit: Boolean(opts.keepOnExit),
			};
			node.src.onended = () => {
				if (activeBootVoice && activeBootVoice.src === node.src) {
					activeBootVoice = null;
				}
			};
			recordUiSound(ctx, key, sourceTag, {
				duration: Number(buf.duration.toFixed(3)),
			});
		};

		const cached = decodedSfxBuffers[key];
		if (cached) {
			startBuf(cached, opts.fromUnlock ? "sample-unlock" : "sample");
			return true;
		}
		ensureSfxBuffer(ctx, key).then((buf) => {
			if (buf) {
				startBuf(buf, opts.fromUnlock ? "sample-unlock" : "sample-async");
			} else if (opts.fallbackKind && seq === bootAudioSeq) {
				playBootTone(opts.fallbackKind);
			}
		});
		return true;
	}

	function recordUiSound(ctx, kind, source, extra = {}) {
		const log = Array.isArray(window.__AGY_UI_SOUND_LOG__)
			? window.__AGY_UI_SOUND_LOG__
			: (window.__AGY_UI_SOUND_LOG__ = []);
		log.push({ kind, source, ...extra, ts: Date.now(), ctxState: ctx.state });
		if (log.length > 20) log.splice(0, log.length - 20);
	}

	function playSynthFallback(ctx, kind) {
		const now = ctx.currentTime;
		const tone = (
			freqStart,
			freqEnd,
			start,
			dur,
			gainVal = 0.045,
			type = "sine",
		) => {
			const osc = ctx.createOscillator();
			const g = ctx.createGain();
			osc.type = type;
			osc.frequency.setValueAtTime(freqStart, now + start);
			if (freqEnd && freqEnd !== freqStart) {
				osc.frequency.exponentialRampToValueAtTime(freqEnd, now + start + dur);
			}
			g.gain.setValueAtTime(0.0001, now + start);
			g.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.01);
			g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
			osc.connect(g);
			g.connect(ctx.destination);
			osc.start(now + start);
			osc.stop(now + start + dur + 0.02);
		};

		if (kind === "chat-focus") {
			tone(320, 185, 0, 0.045, 0.058, "sine");
			tone(932.33, 932.33, 0.008, 0.055, 0.028, "triangle");
			return true;
		}
		if (kind === "model-open") {
			tone(523.25, 523.25, 0, 0.055, 0.042, "triangle");
			tone(783.99, 783.99, 0.028, 0.075, 0.045, "sine");
			return true;
		}
		if (kind === "model-select") {
			tone(587.33, 587.33, 0, 0.11, 0.045, "sine");
			tone(880.0, 880.0, 0.04, 0.13, 0.048, "sine");
			tone(1174.66, 1174.66, 0.082, 0.19, 0.042, "triangle");
			return true;
		}
		if (kind === "whip-crack") {
			const len = Math.floor(ctx.sampleRate * 0.18);
			const buf = ctx.createBuffer(1, len, ctx.sampleRate);
			const data = buf.getChannelData(0);
			for (let i = 0; i < len; i++) {
				data[i] = Math.random() * 2 - 1;
			}
			// 1) Air whoosh sweep
			const whoosh = ctx.createBufferSource();
			whoosh.buffer = buf;
			const bp = ctx.createBiquadFilter();
			bp.type = "bandpass";
			bp.Q.setValueAtTime(2.0, now);
			bp.frequency.setValueAtTime(420, now);
			bp.frequency.exponentialRampToValueAtTime(2600, now + 0.068);
			const wg = ctx.createGain();
			wg.gain.setValueAtTime(0.0001, now);
			wg.gain.exponentialRampToValueAtTime(0.065, now + 0.038);
			wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
			whoosh.connect(bp);
			bp.connect(wg);
			wg.connect(ctx.destination);
			whoosh.start(now);
			whoosh.stop(now + 0.09);

			// 2) Crisp supersonic snap crack
			const crack = ctx.createBufferSource();
			crack.buffer = buf;
			const hp = ctx.createBiquadFilter();
			hp.type = "highpass";
			hp.frequency.setValueAtTime(1450, now + 0.062);
			const cg = ctx.createGain();
			cg.gain.setValueAtTime(0.0001, now + 0.062);
			cg.gain.exponentialRampToValueAtTime(0.18, now + 0.068);
			cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);
			crack.connect(hp);
			hp.connect(cg);
			cg.connect(ctx.destination);
			crack.start(now + 0.062);
			crack.stop(now + 0.17);

			// 3) Punch body transient
			tone(740, 155, 0.062, 0.048, 0.075, "triangle");
			return true;
		}
		if (kind === "chibi-boing") {
			tone(460, 790, 0, 0.075, 0.048, "sine");
			tone(790, 620, 0.06, 0.06, 0.028, "triangle");
			return true;
		}
		return false;
	}

	function resolveUiSfxKind(kind, opts = {}) {
		if (opts.rawKey) return kind;
		const st = getState();
		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		if (mainTheme && mainTheme.bootProfile === "konoha") {
			const konohaKey = `konoha-${kind}`;
			if (UI_SFX_DATA[konohaKey]) return konohaKey;
		}
		return kind;
	}

	function playUiTone(kind, opts = {}) {
		if (!opts.force && !getState().uiSoundEnabled) return false;
		try {
			const ctx = getAudioContext();
			if (!ctx) return false;
			prewarmUiSfx(ctx);
			const resolvedKind = resolveUiSfxKind(kind, opts);

			if (UI_SFX_DATA[resolvedKind]) {
				const cached = decodedSfxBuffers[resolvedKind];
				if (cached) {
					playDecodedBuffer(ctx, cached, resolvedKind);
					recordUiSound(ctx, resolvedKind, "sample", {
						duration: Number(cached.duration.toFixed(3)),
					});
					return true;
				}
				ensureSfxBuffer(ctx, resolvedKind).then((buf) => {
					if (buf) {
						playDecodedBuffer(ctx, buf, resolvedKind);
						recordUiSound(ctx, resolvedKind, "sample-async", {
							duration: Number(buf.duration.toFixed(3)),
						});
					} else if (playSynthFallback(ctx, kind)) {
						recordUiSound(ctx, kind, "synth-fallback");
					}
				});
				return true;
			}

			if (!playSynthFallback(ctx, kind)) return false;
			recordUiSound(ctx, kind, "synth");
			return true;
		} catch (_) {
			return false;
		}
	}

	let lastChatSoundTs = 0;
	let lastModelOpenSoundTs = 0;
	let lastModelSelectSoundTs = 0;
	let lastModelMenuInteractTs = 0;
	let lastObservedModelLabel = "";

	function syncModelLabelObserver() {
		const trigger = document.querySelector(
			'[data-testid="model-selector-trigger"]',
		);
		if (!trigger || window.__AGY_MODEL_TRIGGER_EL__ === trigger) return;
		if (window.__AGY_MODEL_OBSERVER__) {
			try {
				window.__AGY_MODEL_OBSERVER__.disconnect();
			} catch (_) {}
			window.__AGY_MODEL_OBSERVER__ = null;
		}
		window.__AGY_MODEL_TRIGGER_EL__ = trigger;
		lastObservedModelLabel =
			trigger.getAttribute("data-model-label") ||
			(trigger.textContent || "").trim();

		const mo = new MutationObserver(() => {
			const current =
				trigger.getAttribute("data-model-label") ||
				(trigger.textContent || "").trim();
			if (!current || current === lastObservedModelLabel) return;
			lastObservedModelLabel = current;
			const now = performance.now();
			if (
				now - lastModelMenuInteractTs < 30000 &&
				now - lastModelSelectSoundTs > 400
			) {
				lastModelSelectSoundTs = now;
				playUiTone("model-select");
			}
		});
		mo.observe(trigger, {
			attributes: true,
			attributeFilter: ["data-model-label", "aria-label"],
		});
		window.__AGY_MODEL_OBSERVER__ = mo;
	}

	function hookUiInteractionSounds() {
		if (!window.__AGY_SCROLL_AC__) return;
		document.addEventListener(
			"pointerdown",
			(e) => {
				if (e.button !== 0) return;
				const target = e.target instanceof Element ? e.target : null;
				if (!target) return;

				const modelBtn = target.closest(
					'[data-testid="model-selector-trigger"]',
				);
				if (modelBtn) {
					const now = performance.now();
					lastModelMenuInteractTs = now;
					lastObservedModelLabel =
						modelBtn.getAttribute("data-model-label") ||
						(modelBtn.textContent || "").trim();
					if (now - lastModelOpenSoundTs > 180) {
						lastModelOpenSoundTs = now;
						playUiTone("model-open");
					}
					return;
				}

				const menuItem = target.closest(
					'[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"]',
				);
				if (menuItem) {
					const activeModelBtn = document.querySelector(
						'[data-testid="model-selector-trigger"][aria-expanded="true"]',
					);
					const activePermBtn = document.querySelector(
						'[data-testid="permissions-selector-trigger"][aria-expanded="true"]',
					);
					const menuRoot = menuItem.closest('[role="menu"], [role="listbox"]');
					const menuText = menuRoot ? menuRoot.textContent || "" : "";
					const now = performance.now();
					const looksLikeModelMenu =
						Boolean(activeModelBtn) ||
						(!activePermBtn &&
							now - lastModelMenuInteractTs < 30000 &&
							(/gemini|claude|gpt|orchestrator|extra high|medium|high|low|model/i.test(
								menuText,
							) ||
								Boolean(
									menuItem.closest(
										"[data-base-ui-portal], [data-radix-popper-content-wrapper]",
									),
								)));
					if (looksLikeModelMenu) {
						const itemText = (menuItem.textContent || "").trim();
						if (
							/^(view usage|upgrade)$/i.test(itemText) ||
							/\bview usage\b/i.test(itemText)
						) {
							return;
						}
						lastModelMenuInteractTs = now;
						if (menuItem.getAttribute("aria-haspopup") === "menu") {
							if (now - lastModelOpenSoundTs > 160) {
								lastModelOpenSoundTs = now;
								playUiTone("model-open");
							}
						} else if (now - lastModelSelectSoundTs > 220) {
							lastModelSelectSoundTs = now;
							playUiTone("model-select");
						}
						return;
					}
				}

				const composer = target.closest(".surface-composer");
				if (composer) {
					const sendBtn = target.closest(
						'button[aria-label*="Send"], button[aria-label*="Queue"], [data-testid*="send"], button[type="submit"]',
					);
					if (
						sendBtn &&
						!sendBtn.disabled &&
						getState().mascotPack === "shin_whip_agy"
					) {
						triggerSingleWhipShot({ fromUser: true });
						return;
					}
					if (
						target.closest('button, [role="button"], a, input[type="file"]')
					) {
						return;
					}
					if (
						target.closest(
							'[aria-label="Message input"], [data-lexical-editor="true"], [contenteditable="true"]',
						) ||
						composer
					) {
						const now = performance.now();
						if (now - lastChatSoundTs > 280) {
							lastChatSoundTs = now;
							playUiTone("chat-focus");
						}
					}
				}
			},
			{ capture: true, passive: true, signal: window.__AGY_SCROLL_AC__.signal },
		);

		document.addEventListener(
			"keydown",
			(e) => {
				if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
				if (getState().mascotPack !== "shin_whip_agy") return;
				const target = e.target instanceof Element ? e.target : null;
				const composer = target ? target.closest(".surface-composer") : null;
				if (!composer) return;
				const editor = composer.querySelector(
					'[aria-label="Message input"], [data-lexical-editor="true"], [contenteditable="true"], textarea',
				);
				const val = editor
					? (editor.value !== undefined ? editor.value : editor.textContent) ||
						""
					: "";
				if (!val.trim()) return;
				triggerSingleWhipShot({ fromUser: true });
			},
			{ capture: true, passive: true, signal: window.__AGY_SCROLL_AC__.signal },
		);
	}

	// --- Pre-bake L-shaped header/sidebar glass blur once per theme/dimming change (Zero Live Blur!) ---
	function syncPrebakedGlass(wpUrl, overlayRgb, overlayAlpha, tintBg, blurStr) {
		const shell = document.querySelector(".agy-shell");
		if (!wpUrl) {
			if (shell) shell.style.removeProperty("--agy-l-glass-bg");
			return;
		}
		const key = `${wpUrl.slice(0, 64)}|${wpUrl.length}|${overlayRgb}|${overlayAlpha.toFixed(3)}|${tintBg}|${blurStr}`;
		window.__AGY_BLUR_CACHE__ = window.__AGY_BLUR_CACHE__ || {};
		const cached = window.__AGY_BLUR_CACHE__[key];
		if (cached) {
			if (shell)
				shell.style.setProperty("--agy-l-glass-bg", 'url("' + cached + '")');
			return;
		}
		const img = new Image();
		img.onload = () => {
			try {
				const w = 640;
				const h = Math.max(
					180,
					Math.round(
						(img.naturalHeight || 1440) * (w / (img.naturalWidth || 2560)),
					),
				);
				const canvas = document.createElement("canvas");
				canvas.width = w;
				canvas.height = h;
				const ctx = canvas.getContext("2d");
				if (!ctx) return;
				const pxMatch = String(blurStr || "3px").match(/(\d+(?:\.\d+)?)/);
				const scaledBlur = Math.max(
					1,
					Math.min(
						8,
						Math.round((pxMatch ? parseFloat(pxMatch[1]) : 3) * 0.75),
					),
				);
				ctx.filter = `blur(${scaledBlur}px)`;
				ctx.drawImage(img, -12, -12, w + 24, h + 24);
				ctx.filter = "none";
				ctx.fillStyle = `rgba(${overlayRgb}, ${overlayAlpha})`;
				ctx.fillRect(0, 0, w, h);
				if (tintBg) {
					ctx.fillStyle = tintBg;
					ctx.fillRect(0, 0, w, h);
				}
				const baked = canvas.toDataURL("image/webp", 0.85);
				window.__AGY_BLUR_CACHE__[key] = baked;
				const curShell = document.querySelector(".agy-shell");
				if (curShell)
					curShell.style.setProperty(
						"--agy-l-glass-bg",
						'url("' + baked + '")',
					);
			} catch (e) {}
		};
		img.src = wpUrl;
	}

	// --- Live Wallpaper, Eye-Blink & 60fps Snow/Starlight Particle Stage ---
	let particleRaf = 0;
	let particleModeActive = "off";
	let particlesPool = [];
	let blinkTimer = 0;
	let blinkResetTimer = 0;
	let irisRaf = 0;
	let bootTimers = [];

	function stopParticleEngine() {
		if (particleRaf) {
			cancelAnimationFrame(particleRaf);
			particleRaf = 0;
		}
		particleModeActive = "off";
	}

	function stopBlinkEngine() {
		if (blinkTimer) {
			clearTimeout(blinkTimer);
			blinkTimer = 0;
		}
		if (blinkResetTimer) {
			clearTimeout(blinkResetTimer);
			blinkResetTimer = 0;
		}
	}

	function scheduleNextBlink() {
		stopBlinkEngine();
		const st = getState();
		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const blinkUrl =
			!st.customWp && !st.hasCustomVideo ? mainTheme.wallpaperBlink || "" : "";
		if (!st.wpEnabled || !st.blinkEnabled || !blinkUrl) return;

		const delay = 3400 + Math.random() * 3400;
		blinkTimer = setTimeout(() => {
			const blinkEl = document.getElementById("agy-live-blink");
			if (blinkEl && !document.hidden) {
				blinkEl.style.opacity = "1";
				const doDouble = Math.random() < 0.28;
				blinkResetTimer = setTimeout(() => {
					if (blinkEl) blinkEl.style.opacity = "0";
					if (doDouble) {
						setTimeout(() => {
							const b2 = document.getElementById("agy-live-blink");
							if (b2 && !document.hidden) {
								b2.style.opacity = "1";
								setTimeout(() => {
									if (b2) b2.style.opacity = "0";
									scheduleNextBlink();
								}, 125);
							} else {
								scheduleNextBlink();
							}
						}, 165);
					} else {
						scheduleNextBlink();
					}
				}, 135);
			} else {
				scheduleNextBlink();
			}
		}, delay);
	}

	function startParticleEngine(canvas, mode) {
		stopParticleEngine();
		if (!canvas || mode === "off") return;
		particleModeActive = mode;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const resize = () => {
			const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
			const w = canvas.clientWidth || window.innerWidth;
			const h = canvas.clientHeight || window.innerHeight;
			if (
				canvas.width !== Math.round(w * dpr) ||
				canvas.height !== Math.round(h * dpr)
			) {
				canvas.width = Math.round(w * dpr);
				canvas.height = Math.round(h * dpr);
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			}
			return { w, h };
		};

		const { w: initW, h: initH } = resize();
		const count = mode === "snow" ? 68 : 52;
		const palette =
			mode === "snow"
				? ["#ffffff", "#f8fafc", "#e0f2fe", "#f5d0fe", "#ddd6fe"]
				: ["#fef08a", "#38bdf8", "#c084fc", "#f8fafc"];

		particlesPool = Array.from({ length: count }, (_, idx) => ({
			x: Math.random() * initW,
			y: Math.random() * initH,
			r:
				mode === "snow" ? 1.2 + Math.random() * 3.4 : 0.8 + Math.random() * 2.1,
			vy:
				mode === "snow"
					? 0.38 + Math.random() * 1.05
					: -0.18 - Math.random() * 0.42,
			vx:
				mode === "snow"
					? -0.28 + Math.random() * 0.56
					: -0.15 + Math.random() * 0.3,
			phase: Math.random() * Math.PI * 2,
			sway: 0.35 + Math.random() * 0.85,
			alpha: 0.32 + Math.random() * 0.58,
			color: palette[idx % palette.length],
			crystal: mode === "snow" && idx % 9 === 0,
		}));

		let lastTs = performance.now();
		const step = (ts) => {
			if (
				!document.getElementById("agy-live-particles") ||
				particleModeActive !== mode
			) {
				stopParticleEngine();
				return;
			}
			particleRaf = requestAnimationFrame(step);
			if (document.hidden) {
				lastTs = ts;
				return;
			}
			const dt = Math.min(2.2, Math.max(0.4, (ts - lastTs) / 16.667));
			lastTs = ts;

			const { w, h } = resize();
			ctx.clearRect(0, 0, w, h);

			for (let i = 0; i < particlesPool.length; i++) {
				const p = particlesPool[i];
				p.phase += 0.016 * dt;
				p.x += (p.vx + Math.sin(p.phase) * p.sway * 0.42) * dt;
				p.y += p.vy * dt;

				if (mode === "snow") {
					if (p.y > h + 12) {
						p.y = -10;
						p.x = Math.random() * w;
					}
				} else {
					if (p.y < -12) {
						p.y = h + 10;
						p.x = Math.random() * w;
					}
				}
				if (p.x > w + 12) p.x = -10;
				if (p.x < -12) p.x = w + 10;

				const twinkle =
					mode === "stars"
						? p.alpha * (0.45 + 0.55 * Math.sin(p.phase * 2.1))
						: p.alpha * (0.78 + 0.22 * Math.sin(p.phase));

				ctx.save();
				ctx.globalAlpha = Math.max(0.05, Math.min(0.95, twinkle));
				if (p.crystal) {
					ctx.translate(p.x, p.y);
					ctx.rotate(p.phase * 0.35);
					ctx.strokeStyle = p.color;
					ctx.lineWidth = 1.05;
					const arm = p.r * 1.9;
					for (let k = 0; k < 3; k++) {
						ctx.beginPath();
						ctx.moveTo(-arm, 0);
						ctx.lineTo(arm, 0);
						ctx.stroke();
						ctx.rotate(Math.PI / 3);
					}
				} else {
					ctx.fillStyle = p.color;
					ctx.beginPath();
					ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
					ctx.fill();
					if (p.r > 2.4) {
						ctx.globalAlpha *= 0.26;
						ctx.beginPath();
						ctx.arc(p.x, p.y, p.r * 2.3, 0, Math.PI * 2);
						ctx.fill();
					}
				}
				ctx.restore();
			}
		};

		particleRaf = requestAnimationFrame(step);
	}

	async function syncLiveStage(stOverride) {
		const shell = document.querySelector(".agy-shell");
		if (!shell) return;
		const st = stOverride || getState();
		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const wpUrl = st.customWp || mainTheme.wallpaper || "";
		const blinkUrl =
			!st.customWp && !st.hasCustomVideo ? mainTheme.wallpaperBlink || "" : "";

		if (!st.wpEnabled) {
			const existing = document.getElementById("agy-live-stage");
			if (existing) existing.remove();
			stopParticleEngine();
			stopBlinkEngine();
			return;
		}

		let stage = document.getElementById("agy-live-stage");
		if (!stage) {
			stage = document.createElement("div");
			stage.id = "agy-live-stage";
			stage.innerHTML = `
        <div id="agy-live-mover">
          <div id="agy-live-base"></div>
          <div id="agy-live-blink"></div>
          <video id="agy-live-video" muted loop playsinline autoplay></video>
        </div>
        <div id="agy-live-scrim"></div>
        <canvas id="agy-live-particles"></canvas>
      `;
			shell.insertBefore(stage, shell.firstChild);
		} else if (stage.parentElement !== shell) {
			shell.insertBefore(stage, shell.firstChild);
		}

		const mover = stage.querySelector("#agy-live-mover");
		const baseEl = stage.querySelector("#agy-live-base");
		const blinkEl = stage.querySelector("#agy-live-blink");
		const videoEl = stage.querySelector("#agy-live-video");
		const scrimEl = stage.querySelector("#agy-live-scrim");
		const canvasEl = stage.querySelector("#agy-live-particles");

		const bgPos = mainTheme.bgPosition || "center center";
		const overlayAlpha = mainTheme.clearBackdrop
			? Math.min(0.92, Math.max(0.0, ((st.dimming - 10) / 82) * 0.85))
			: Math.min(0.92, Math.max(0.12, (st.dimming / 100) * 0.78));
		const overlayRgb = mainTheme.overlayRgb || "10, 11, 26";
		const secondaryGlowStop = mainTheme.secondaryGlow
			? `, radial-gradient(circle at 22% 72%, ${mainTheme.secondaryGlow} 0%, transparent 55%)`
			: "";

		if (mover) {
			mover.style.animation =
				st.motionEnabled && !st.hasCustomVideo && wpUrl
					? "agyLiveFloat 16s ease-in-out infinite alternate"
					: "none";
		}

		if (baseEl) {
			if (wpUrl) {
				baseEl.style.backgroundImage = `url("${wpUrl}")`;
				baseEl.style.backgroundPosition = bgPos;
			} else {
				baseEl.style.backgroundImage = mainTheme.pureBg || "none";
				baseEl.style.backgroundPosition = "center center";
			}
		}

		if (blinkEl) {
			if (blinkUrl && st.blinkEnabled) {
				blinkEl.style.backgroundImage = `url("${blinkUrl}")`;
				blinkEl.style.backgroundPosition = bgPos;
				blinkEl.style.display = "block";
			} else {
				blinkEl.style.backgroundImage = "none";
				blinkEl.style.opacity = "0";
				blinkEl.style.display = "none";
			}
		}

		if (scrimEl) {
			scrimEl.style.background = wpUrl
				? `radial-gradient(circle at 74% 38%, ${mainTheme.glow} 0%, transparent 62%)${secondaryGlowStop}, linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha * 0.82}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%)`
				: "transparent";
		}

		if (videoEl) {
			if (st.hasCustomVideo) {
				if (!activeVideoObjectUrl) {
					const blob = await loadCustomVideoBlob();
					if (blob) {
						activeVideoObjectUrl = URL.createObjectURL(blob);
					}
				}
				if (activeVideoObjectUrl) {
					if (videoEl.getAttribute("src") !== activeVideoObjectUrl) {
						videoEl.setAttribute("src", activeVideoObjectUrl);
					}
					videoEl.style.display = "block";
					if (!document.hidden) videoEl.play().catch(() => {});
				} else {
					videoEl.style.display = "none";
				}
			} else {
				if (videoEl.getAttribute("src")) {
					videoEl.pause();
					videoEl.removeAttribute("src");
					videoEl.load();
				}
				videoEl.style.display = "none";
			}
		}

		if (canvasEl) {
			if (st.particles && st.particles !== "off") {
				canvasEl.style.display = "block";
				if (particleModeActive !== st.particles || !particleRaf) {
					startParticleEngine(canvasEl, st.particles);
				}
			} else {
				canvasEl.style.display = "none";
				stopParticleEngine();
			}
		}

		scheduleNextBlink();
	}

	// --- Real-Time Sobel Edge-Contour Sketch -> Expanding Circular Iris Reveal ---
	function computeSobelEdgesToCanvas(
		imgSource,
		targetCanvas,
		edgeRgb = [110, 248, 228],
	) {
		const w = 880;
		const srcW = imgSource.videoWidth || imgSource.naturalWidth || 1280;
		const srcH = imgSource.videoHeight || imgSource.naturalHeight || 720;
		const h = Math.max(360, Math.round(w * (srcH / srcW)));

		const off = document.createElement("canvas");
		off.width = w;
		off.height = h;
		const octx = off.getContext("2d", { willReadFrequently: true });
		if (!octx) return;

		octx.drawImage(imgSource, 0, 0, w, h);
		const srcData = octx.getImageData(0, 0, w, h).data;
		const outImg = octx.createImageData(w, h);
		const out = outImg.data;

		const lum = new Float32Array(w * h);
		for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
			lum[i] =
				0.299 * srcData[p] + 0.587 * srcData[p + 1] + 0.114 * srcData[p + 2];
		}

		const mags = new Float32Array(w * h);
		const dirH = new Uint8Array(w * h);
		for (let y = 1; y < h - 1; y++) {
			const row = y * w;
			for (let x = 1; x < w - 1; x++) {
				const idx = row + x;
				const gx =
					-lum[idx - w - 1] +
					lum[idx - w + 1] +
					-2 * lum[idx - 1] +
					2 * lum[idx + 1] +
					-lum[idx + w - 1] +
					lum[idx + w + 1];
				const gy =
					-lum[idx - w - 1] -
					2 * lum[idx - w] -
					lum[idx - w + 1] +
					lum[idx + w - 1] +
					2 * lum[idx + w] +
					lum[idx + w + 1];
				mags[idx] = Math.sqrt(gx * gx + gy * gy);
				dirH[idx] = Math.abs(gx) >= Math.abs(gy) ? 1 : 0;
			}
		}

		for (let y = 2; y < h - 2; y++) {
			const row = y * w;
			for (let x = 2; x < w - 2; x++) {
				const idx = row + x;
				const mag = mags[idx];
				if (mag < 64) continue;
				const n1 = dirH[idx] ? mags[idx - 1] : mags[idx - w];
				const n2 = dirH[idx] ? mags[idx + 1] : mags[idx + w];
				if (mag >= n1 && mag >= n2) {
					const alpha = Math.min(245, Math.round(((mag - 64) / 150) * 235));
					const o = idx * 4;
					out[o] = edgeRgb[0];
					out[o + 1] = edgeRgb[1];
					out[o + 2] = edgeRgb[2];
					out[o + 3] = alpha;
				}
			}
		}

		targetCanvas.width = w;
		targetCanvas.height = h;
		const tctx = targetCanvas.getContext("2d");
		if (tctx) tctx.putImageData(outImg, 0, 0);
	}

	function triggerSketchIrisReveal(force = false) {
		const st = getState();
		if (!st.wpEnabled || (!st.irisEnabled && !force)) return;
		const shell = document.querySelector(".agy-shell");
		if (!shell) return;

		if (irisRaf) {
			cancelAnimationFrame(irisRaf);
			irisRaf = 0;
		}
		const oldVeil = document.getElementById("agy-sketch-veil");
		if (oldVeil) oldVeil.remove();

		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const wpUrl = st.customWp || mainTheme.wallpaper || "";
		const irisOrigin = mainTheme.irisOrigin || "54% 40%";
		const sobelRgb =
			mainTheme.bootProfile === "konoha" ? [254, 249, 231] : [110, 248, 228];

		const veil = document.createElement("div");
		veil.id = "agy-sketch-veil";
		veil.innerHTML = `<canvas id="agy-sketch-canvas"></canvas>`;

		const stage = document.getElementById("agy-live-stage");
		if (stage && stage.nextSibling) {
			shell.insertBefore(veil, stage.nextSibling);
		} else {
			shell.appendChild(veil);
		}

		const sketchCanvas = veil.querySelector("#agy-sketch-canvas");
		const startIrisSequence = () => {
			if (!veil.isConnected) return;
			sketchCanvas.style.opacity = "0.92";
			const holdMs = 680;
			const expandMs = 1180;
			const t0 = performance.now();

			const animate = (now) => {
				if (!veil.isConnected) return;
				const elapsed = now - t0;
				if (elapsed < holdMs) {
					const pulse =
						0.65 + 0.3 * Math.sin((elapsed / holdMs) * Math.PI * 0.5);
					sketchCanvas.style.opacity = pulse.toFixed(3);
					irisRaf = requestAnimationFrame(animate);
					return;
				}
				const t = Math.min(1, (elapsed - holdMs) / expandMs);
				const eased = 1 - Math.pow(1 - t, 3.2);
				const r = eased * 142;
				const feather1 = r + 3.8;
				const feather2 = r + 8.5;
				const maskStr = `radial-gradient(circle at ${irisOrigin}, transparent ${r.toFixed(2)}%, rgba(0,0,0,0.45) ${feather1.toFixed(2)}%, #000 ${feather2.toFixed(2)}%)`;
				veil.style.webkitMaskImage = maskStr;
				veil.style.maskImage = maskStr;

				if (t < 1) {
					irisRaf = requestAnimationFrame(animate);
				} else {
					veil.remove();
					irisRaf = 0;
				}
			};
			irisRaf = requestAnimationFrame(animate);
		};

		const liveVid = document.getElementById("agy-live-video");
		if (st.hasCustomVideo && liveVid && liveVid.readyState >= 2) {
			try {
				computeSobelEdgesToCanvas(liveVid, sketchCanvas, sobelRgb);
			} catch (_) {}
			startIrisSequence();
		} else if (wpUrl) {
			const img = new Image();
			img.onload = () => {
				try {
					computeSobelEdgesToCanvas(img, sketchCanvas, sobelRgb);
				} catch (_) {}
				startIrisSequence();
			};
			img.onerror = () => veil.remove();
			img.src = wpUrl;
		} else {
			startIrisSequence();
		}
	}

	// --- Empty-Conversation Center Hero Greeting ---
	let lastHeroScanPath = "";
	let lastHeroScanTs = 0;

	function syncHeroGreeting() {
		const st = getState();
		const shell = document.querySelector(".agy-shell");
		if (
			!shell ||
			!st.wpEnabled ||
			!st.greetingText ||
			!st.greetingText.trim()
		) {
			const existing = document.getElementById("agy-hero-greeting");
			if (existing) existing.remove();
			return;
		}

		let el = document.getElementById("agy-hero-greeting");
		const hasMessages = Boolean(
			shell.querySelector(
				'[data-testid="agent-response"], .agy-user-bubble, .group\\/user-input-step',
			),
		);
		if (hasMessages) {
			if (el && el.style.opacity !== "0") el.style.opacity = "0";
			return;
		}

		const composer = shell.querySelector(".surface-composer");
		const hasSplitOverlay = Boolean(
			shell.dataset.agyHoleActive ||
				shell.dataset.agySideGlass ||
				document.querySelector("[data-split-panes]") ||
				shell.querySelectorAll("[data-tiling-pane]").length > 1,
		);
		const onCustomizationsOrSettings = Boolean(
			document.querySelector(".settings-modal-container") ||
				/customization|plugin|automation/i.test(
					location.pathname + location.search,
				),
		);

		if (!composer || hasSplitOverlay || onCustomizationsOrSettings) {
			if (el && el.style.opacity !== "0") el.style.opacity = "0";
			return;
		}

		if (composer.clientWidth < 120 || composer.clientHeight < 20) {
			if (el && el.style.opacity !== "0") el.style.opacity = "0";
			return;
		}

		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const nativeRoot =
			shell.querySelector('[data-main-content-body="true"]') || shell;
		const nowHeroTs = performance.now();
		const curHeroPath = location.pathname + location.search;
		if (curHeroPath !== lastHeroScanPath || nowHeroTs - lastHeroScanTs > 900) {
			lastHeroScanPath = curHeroPath;
			lastHeroScanTs = nowHeroTs;
			nativeRoot
				.querySelectorAll("h1, h2, h3, p, div, span")
				.forEach((node) => {
					if (
						node.id === "agy-hero-greeting" ||
						node.closest("#agy-hero-greeting") ||
						node.closest(".surface-composer")
					) {
						return;
					}
					if (node.children.length > 3) return;
					const txt = (node.textContent || "").trim();
					if (
						txt.length > 0 &&
						txt.length < 140 &&
						/^welcome back,?\s+/i.test(txt)
					) {
						node.dataset.agyNativeGreeting = "1";
					}
				});
		}

		if (!el) {
			el = document.createElement("div");
			el.id = "agy-hero-greeting";
			shell.appendChild(el);
		}
		const opName = String(st.operatorName || "").trim();
		const displayText = String(st.greetingText || "");
		const useSanta = Boolean(
			mainTheme.santaGreeting || mainTheme.garlandBorder,
		);
		const renderKey = `${useSanta ? "1" : "0"}|${opName}|${displayText}`;
		if (el.dataset.renderKey !== renderKey) {
			el.dataset.renderKey = renderKey;
			el.textContent = "";
			if (useSanta) {
				const iconWrap = document.createElement("span");
				iconWrap.className = "agy-hero-santa";
				iconWrap.setAttribute("aria-hidden", "true");
				iconWrap.innerHTML = SANTA_CLAUS_SVG;
				el.appendChild(iconWrap);
			}
			const textWrap = document.createElement("span");
			textWrap.className = "agy-hero-text";
			const nameIdx =
				opName.length > 0 ? displayText.indexOf(opName) : -1;
			if (nameIdx >= 0) {
				textWrap.appendChild(
					document.createTextNode(displayText.slice(0, nameIdx)),
				);
				const nameSpan = document.createElement("span");
				nameSpan.className = "agy-hero-name";
				nameSpan.textContent = opName;
				textWrap.appendChild(nameSpan);
				textWrap.appendChild(
					document.createTextNode(
						displayText.slice(nameIdx + opName.length),
					),
				);
			} else {
				textWrap.textContent = displayText;
			}
			el.appendChild(textWrap);
		}
		el.style.opacity = "1";
	}

	// --- 6-Stage Tactical Sci-Fi Boot OS Overlay ---
	function clearBootTimers() {
		bootTimers.forEach((id) => clearTimeout(id));
		bootTimers = [];
	}

	function runBootSequence({ force = false } = {}) {
		const st = getState();
		if (!force) {
			if (st.bootMode === "off" || !st.wpEnabled) return;
			try {
				if (sessionStorage.getItem(SESSION_BOOT_DONE) === "1") return;
				sessionStorage.setItem(SESSION_BOOT_DONE, "1");
			} catch (_) {}
		}

		clearBootTimers();
		stopBootClip(0.03, false);
		releaseBootVideo();
		const bootAudioCtx = getAudioContext();
		if (bootAudioCtx) prewarmBootSfx(bootAudioCtx);
		const existing = document.getElementById("agy-boot-overlay");
		if (existing) existing.remove();

		const modalBackdrop = document.getElementById(
			"agy-custom-theme-modal-backdrop",
		);
		if (modalBackdrop) modalBackdrop.style.display = "none";

		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const isKonoha = mainTheme.bootProfile === "konoha";
		if (isKonoha) ensureKonohaFontStyle();
		const bootArtUrl = mainTheme.bootArt || mainTheme.wallpaper || "";
		const rawBootVideo = isKonoha ? mainTheme.bootVideo || "" : "";
		const resolvedVideoUrl = rawBootVideo
			? resolveLocalAssetUrl(rawBootVideo)
			: "";
		if (resolvedVideoUrl) {
			if (resolvedVideoUrl.startsWith("data:")) {
				try {
					const ab = dataUriToArrayBuffer(resolvedVideoUrl);
					activeBootVideoBlobUrl = URL.createObjectURL(
						new Blob([ab], { type: "video/mp4" }),
					);
				} catch (_) {
					activeBootVideoBlobUrl = "";
				}
			} else {
				activeBootVideoBlobUrl = resolvedVideoUrl;
			}
		}
		const hasBootVideo = Boolean(isKonoha && activeBootVideoBlobUrl);
		const autoMode = st.bootMode === "auto" || isKonoha;
		let currentStage = 0;
		let bootSec = 1;
		let bootKeyHandler = null;
		let videoUnlockAc = null;
		let inHoldLoop = false;
		let starRaf = 0;
		let syncInterval = 0;
		if (bootAudioCtx && !hasBootVideo) ensureBootAnalyser(bootAudioCtx);

		const overlay = document.createElement("div");
		overlay.id = "agy-boot-overlay";
		overlay.dataset.bootProfile = isKonoha ? "konoha" : "scifi";
		overlay.innerHTML = `
      ${isKonoha && bootArtUrl ? `<div class="agy-boot-konoha-bg" style="background-image:url('${bootArtUrl}');"></div>` : ""}
      ${hasBootVideo ? `<video id="agy-boot-video" playsinline preload="auto" src="${activeBootVideoBlobUrl}"></video>` : ""}
      ${isKonoha ? `<div class="agy-boot-konoha-vignette"></div>` : ""}
      <canvas id="agy-boot-stars"></canvas>
      <div style="position:absolute; inset:0; overflow:hidden; pointer-events:none;">
        <div id="agy-boot-sweep"></div>
      </div>
      <div class="agy-boot-corner agy-boot-c-tl"></div>
      <div class="agy-boot-corner agy-boot-c-tr"></div>
      <div class="agy-boot-corner agy-boot-c-bl"></div>
      <div class="agy-boot-corner agy-boot-c-br"></div>

      <div id="agy-boot-hud-top" style="opacity:0; transition: opacity 0.4s ease;">
        <div style="display:flex; flex-direction:column; gap:2px;">
          <div class="${isKonoha ? "agy-konoha-brand" : ""}" style="display:flex; align-items:center; gap:7px; font-size:${isKonoha ? "17px" : "12px"}; font-weight:${isKonoha ? "400" : "700"}; letter-spacing:${isKonoha ? "0.08em" : "0.20em"}; color:${isKonoha ? "#fef3c7" : "#ecfeff"};">
            <span class="agy-boot-live-dot"></span>
            <span>${isKonoha ? "KONOHAGAKURE" : "SYS // AQUAMARINE CORE"}</span>
          </div>
          ${isKonoha ? `<div style="font-size:8.5px; letter-spacing:0.20em; color:rgba(254,243,199,0.78); margin-top:1px;">LÀNG LÁ • HỎA QUỐC</div>` : ""}
          <div id="agy-boot-clock" style="font-size:8.5px; letter-spacing:0.16em; color:${isKonoha ? "rgba(251,146,60,0.88)" : "rgba(94,234,212,0.75)"}; margin-top:2px;">${isKonoha ? "PHONG ẤN BÁT QUÁI • CHAKRA CỬU VĨ 00:00:01" : "ANTIGRAVITY • PROFILE 00:00:01"}</div>
        </div>
        <div style="display:flex; align-items:center; gap:12px;">
          <span id="agy-boot-top-stage" style="font-size:10px; letter-spacing:0.20em; color:${isKonoha ? "#fde047" : "#5eead4"}; font-weight:600;">${isKonoha ? "01 // GIẢI PHONG ẤN" : "01 // IGNITION"}</span>
          <button id="agy-boot-sound-btn" type="button" title="Bật / tắt âm thanh intro" style="background:${isKonoha ? "transparent" : "rgba(13,148,136,0.14)"}; border:${isKonoha ? "none" : "1px solid rgba(45,212,191,0.42)"}; color:${isKonoha ? "rgba(254,243,199,0.72)" : "#ccfbf1"}; padding:${isKonoha ? "4px 6px" : "4px 10px"}; border-radius:6px; font-size:${isKonoha ? "12px" : "10px"}; letter-spacing:0.14em; cursor:pointer;">
            ${isKonoha ? (st.bootSound ? "🔊" : "🔇") : st.bootSound ? "SFX : ON" : "SFX : MUTE"}
          </button>
          <button id="agy-boot-skip-btn" type="button" class="${isKonoha ? "agy-konoha-skip" : ""}" style="background:transparent; border:none; color:${isKonoha ? "rgba(254,243,199,0.88)" : "rgba(153,246,228,0.82)"}; font-size:${isKonoha ? "13px" : "10.5px"}; letter-spacing:${isKonoha ? "0.10em" : "0.22em"}; cursor:pointer; padding:6px 4px;">
            ${isKonoha ? "THUẤN THÂN THUẬT ▸" : "SKIP ›"}
          </button>
        </div>
      </div>

      <div id="agy-boot-center"></div>

      <div id="agy-boot-hud-bottom" style="opacity:0; transition: opacity 0.4s ease;">
        <div style="display:flex; align-items:center; gap:8px; min-width:230px;">
          <span class="agy-eq-bars"><i></i><i></i><i></i></span>
          <span id="agy-boot-step-label" style="font-size:9px; letter-spacing:0.18em; color:${isKonoha ? "rgba(254,243,199,0.86)" : "rgba(204,251,241,0.85)"};">${isKonoha ? "[ 01 / 04 ] GIẢI PHONG ẤN" : "[ 01 / 06 ] AUTHORIZATION"}</span>
        </div>
        <div class="${isKonoha ? "agy-konoha-bot-mid" : ""}" style="display:flex; flex-direction:column; align-items:center; width:380px; max-width:46vw; position:relative; gap:5px;">
          <canvas id="agy-boot-eq" width="380" height="42" style="width:100%; height:42px; pointer-events:none; display:block;"></canvas>
          <div style="width:100%; height:1.5px; background:${isKonoha ? "rgba(249,115,22,0.22)" : "rgba(45,212,191,0.16)"}; border-radius:999px; overflow:hidden; position:relative;">
            <div id="agy-boot-bar-fill" style="width:16%; height:100%; background:${isKonoha ? "linear-gradient(90deg, #dc2626, #f97316, #fde047)" : "linear-gradient(90deg, #06b6d4, #2dd4bf, #5eead4)"}; box-shadow:0 0 12px ${isKonoha ? "rgba(249,115,22,0.9)" : "rgba(45,212,191,0.9)"}; transition: width 0.42s cubic-bezier(0.22,1,0.36,1);"></div>
          </div>
          <div id="agy-boot-status-mid" style="font-size:8.5px; letter-spacing:0.20em; color:${isKonoha ? "rgba(254,243,199,0.78)" : "rgba(94,234,212,0.80)"};">${isKonoha ? "CHỜ KẾT ẤN" : "AWAITING OPERATOR CONSENT"}</div>
        </div>
        <div style="min-width:230px; text-align:right; font-size:9px; letter-spacing:0.18em; color:${isKonoha ? "rgba(254,243,199,0.82)" : "rgba(153,246,228,0.72)"};">
          ${isKonoha ? `PHONG ẤN : <span style="color:#fde047; font-weight:700;">ỔN ĐỊNH</span>` : `ID CONFIRMED : <span style="color:#5eead4; font-weight:700;">${st.operatorUid}</span>`}
        </div>
      </div>
    `;
		document.body.appendChild(overlay);

		const bootVid = overlay.querySelector("#agy-boot-video");
		if (bootVid) {
			const revealVid = () => {
				if (bootVid.isConnected) bootVid.style.opacity = "1";
			};
			bootVid.addEventListener("loadeddata", revealVid, { once: true });
			bootVid.addEventListener("playing", revealVid, { once: true });
			bootVid.addEventListener("error", () => {
				bootVid.style.display = "none";
			});
			const armVideoAudioUnlock = () => {
				if (videoUnlockAc || typeof AbortController === "undefined") return;
				videoUnlockAc = new AbortController();
				const unlock = () => {
					if (!bootVid.isConnected) return;
					if (!inHoldLoop) bootVid.muted = !getState().bootSound;
					if (videoUnlockAc) {
						try {
							videoUnlockAc.abort();
						} catch (_) {}
						videoUnlockAc = null;
					}
				};
				for (const ev of ["pointerdown", "keydown", "touchstart"]) {
					window.addEventListener(ev, unlock, {
						capture: true,
						passive: true,
						signal: videoUnlockAc.signal,
					});
				}
			};
			bootVid.muted = !st.bootSound;
			bootVid.volume = 0.92;
			bootVid.play().catch(() => {
				bootVid.muted = true;
				bootVid.play().catch(() => {});
				armVideoAudioUnlock();
			});
			bootVid.addEventListener("timeupdate", () => {
				if (!bootVid.isConnected || autoMode) return;
				if (currentStage === 1 && bootVid.currentTime >= 4.78) {
					inHoldLoop = true;
					bootVid.muted = true;
					bootVid.currentTime = 3.65;
				} else if (currentStage === 2 && bootVid.currentTime >= 7.68) {
					inHoldLoop = true;
					bootVid.muted = true;
					bootVid.currentTime = 6.5;
				}
			});
			bootVid.addEventListener("ended", () => {
				if (overlay.isConnected && currentStage === 4) {
					finishBoot(true, { keepWelcome: true });
				}
			});
		}

		// Aquamarine cosmic nebula + orbital HUD grid + warp streaks + live voice equalizer
		const starCanvas = overlay.querySelector("#agy-boot-stars");
		const eqCanvas = overlay.querySelector("#agy-boot-eq");
		const eqCtx = eqCanvas ? eqCanvas.getContext("2d") : null;
		const freqBins = bootAnalyser
			? new Uint8Array(bootAnalyser.frequencyBinCount)
			: null;
		if (starCanvas && !hasBootVideo) {
			const sctx = starCanvas.getContext("2d");
			let sw = (starCanvas.width = window.innerWidth);
			let sh = (starCanvas.height = window.innerHeight);
			const bootParticleCount = isKonoha ? 36 : 90;
			const bootParticles = Array.from({ length: bootParticleCount }, () => {
				const angle = Math.random() * Math.PI * 2;
				const dist = 0.04 + Math.random() * 0.65;
				return {
					angle,
					dist,
					speed: 0.001 + Math.random() * 0.0022,
					r: isKonoha ? 1.1 + Math.random() * 2.4 : 0.6 + Math.random() * 2.1,
					a: 0.22 + Math.random() * 0.72,
					p: Math.random() * Math.PI * 2,
					hueType: Math.random(),
				};
			});
			let gridRot = 0;
			let lastBootDrawTs = 0;
			const drawBootStars = (ts = 0) => {
				if (!overlay.isConnected) return;
				starRaf = requestAnimationFrame(drawBootStars);
				if (document.hidden || (isKonoha && ts - lastBootDrawTs < 33)) return;
				lastBootDrawTs = ts;
				if (window.innerWidth !== sw || window.innerHeight !== sh) {
					sw = starCanvas.width = window.innerWidth;
					sh = starCanvas.height = window.innerHeight;
				}
				if (sctx) {
					sctx.clearRect(0, 0, sw, sh);
					const cx = sw * 0.5;
					const cy = sh * 0.48;
					const rad = Math.max(sw, sh) * 0.56;
					const grad = sctx.createRadialGradient(cx, cy, 12, cx, cy, rad);
					if (isKonoha) {
						grad.addColorStop(0, "rgba(249, 115, 22, 0.22)");
						grad.addColorStop(0.38, "rgba(220, 38, 38, 0.10)");
						grad.addColorStop(1, "rgba(10, 4, 2, 0)");
					} else {
						grad.addColorStop(0, "rgba(20, 184, 166, 0.22)");
						grad.addColorStop(0.35, "rgba(6, 182, 212, 0.11)");
						grad.addColorStop(0.72, "rgba(8, 47, 73, 0.06)");
						grad.addColorStop(1, "rgba(2, 6, 10, 0)");
					}
					sctx.fillStyle = grad;
					sctx.fillRect(0, 0, sw, sh);

					if (!isKonoha) {
						gridRot += 0.0022;
						const hudR = Math.min(sw, sh) * 0.31;
						sctx.save();
						sctx.translate(cx, cy);
						sctx.rotate(gridRot);
						sctx.strokeStyle = "rgba(45, 212, 191, 0.13)";
						sctx.lineWidth = 1;
						sctx.beginPath();
						sctx.arc(0, 0, hudR, 0, Math.PI * 2);
						sctx.stroke();
						sctx.setLineDash([4, 10]);
						sctx.strokeStyle = "rgba(34, 211, 238, 0.10)";
						sctx.beginPath();
						sctx.arc(0, 0, hudR * 0.84, 0, Math.PI * 2);
						sctx.stroke();
						sctx.setLineDash([]);
						sctx.restore();
					}

					const isWarp = currentStage === 3 || currentStage === 4;
					const warpMul =
						currentStage === 3 ? 5.2 : currentStage === 4 ? 2.6 : 1.0;
					const scaleMax = Math.max(sw, sh) * 0.72;
					for (const s of bootParticles) {
						s.p += 0.035;
						s.dist += s.speed * warpMul;
						if (s.dist > 0.78) {
							s.dist = 0.03 + Math.random() * 0.08;
							s.angle = Math.random() * Math.PI * 2;
						}
						const px = cx + Math.cos(s.angle) * s.dist * scaleMax;
						const py = cy + Math.sin(s.angle) * s.dist * scaleMax;
						sctx.globalAlpha = s.a * (0.55 + 0.45 * Math.sin(s.p));
						const color = isKonoha
							? s.hueType < 0.45
								? "#f97316"
								: s.hueType < 0.8
									? "#facc15"
									: "#fca5a5"
							: s.hueType < 0.42
								? "#2dd4bf"
								: s.hueType < 0.76
									? "#22d3ee"
									: s.hueType < 0.92
										? "#5eead4"
										: "#ecfeff";
						if (isWarp && s.dist > 0.1) {
							const tailDist = Math.max(
								0.02,
								s.dist - 0.036 * (warpMul * 0.35),
							);
							const tx = cx + Math.cos(s.angle) * tailDist * scaleMax;
							const ty = cy + Math.sin(s.angle) * tailDist * scaleMax;
							sctx.strokeStyle = color;
							sctx.lineWidth = s.r * 0.95;
							sctx.beginPath();
							sctx.moveTo(tx, ty);
							sctx.lineTo(px, py);
							sctx.stroke();
						} else {
							sctx.fillStyle = color;
							sctx.beginPath();
							sctx.arc(px, py, s.r, 0, Math.PI * 2);
							sctx.fill();
						}
					}
					sctx.globalAlpha = 1;
				}

				// Symmetrical Audio Visualizer
				if (eqCtx && eqCanvas) {
					const ew = eqCanvas.width;
					const eh = eqCanvas.height;
					eqCtx.clearRect(0, 0, ew, eh);
					if (bootAnalyser && freqBins) {
						bootAnalyser.getByteFrequencyData(freqBins);
					}
					const halfBars = 18;
					const totalBars = halfBars * 2;
					const step = ew / totalBars;
					const barW = Math.max(3, step * 0.56);
					const baseT = performance.now() * 0.004;
					for (let i = 0; i < totalBars; i++) {
						const distFromCenter = Math.abs(i - (halfBars - 0.5)) / halfBars;
						const env = Math.pow(Math.max(0.08, 1 - distFromCenter), 1.35);
						const binIdx = Math.min(
							(freqBins ? freqBins.length : 16) - 1,
							Math.round(distFromCenter * 18) + 1,
						);
						const amp = freqBins ? freqBins[binIdx] / 255.0 : 0;
						const breath = 0.09 + 0.05 * Math.sin(baseT + i * 0.45);
						const hFrac = Math.min(1, (amp * 0.95 + breath) * env);
						const hPx = Math.max(3, Math.round(hFrac * (eh - 4)));
						const x = Math.round(i * step + (step - barW) * 0.5);
						const y = Math.round((eh - hPx) * 0.5);
						eqCtx.fillStyle = isKonoha
							? distFromCenter < 0.28
								? "#fef08a"
								: distFromCenter < 0.62
									? "#f97316"
									: "#dc2626"
							: distFromCenter < 0.28
								? "#a7f3d0"
								: distFromCenter < 0.62
									? "#2dd4bf"
									: "#06b6d4";
						eqCtx.globalAlpha = 0.45 + 0.55 * env;
						eqCtx.fillRect(x, y, barW, hPx);
					}
					eqCtx.globalAlpha = 1;
				}
			};
			starRaf = requestAnimationFrame(drawBootStars);
		}

		const clockInterval = setInterval(() => {
			if (!overlay.isConnected) {
				clearInterval(clockInterval);
				return;
			}
			bootSec++;
			const clockEl = overlay.querySelector("#agy-boot-clock");
			if (clockEl) {
				const secStr = String(bootSec % 60).padStart(2, "0");
				const minStr = String(Math.floor(bootSec / 60)).padStart(2, "0");
				clockEl.textContent = isKonoha
					? `PHONG ẤN BÁT QUÁI • CHAKRA CỬU VĨ 00:${minStr}:${secStr}`
					: `ANTIGRAVITY • PROFILE 00:${minStr}:${secStr}`;
			}
		}, 1000);

		const finishBoot = (withIris = true, { keepWelcome = false } = {}) => {
			clearBootTimers();
			if (syncInterval) {
				clearInterval(syncInterval);
				syncInterval = 0;
			}
			clearInterval(clockInterval);
			if (starRaf) cancelAnimationFrame(starRaf);
			if (bootKeyHandler)
				window.removeEventListener("keydown", bootKeyHandler, true);
			if (videoUnlockAc) {
				try {
					videoUnlockAc.abort();
				} catch (_) {}
				videoUnlockAc = null;
			}
			stopBootClip(0.07, keepWelcome);
			releaseBootVideo(overlay);
			overlay.style.transition =
				"opacity 0.52s ease, background-color 0.35s ease";
			overlay.style.backgroundColor = isKonoha ? "#1f0904" : "#083344";
			overlay.style.opacity = "0";
			setTimeout(() => {
				if (overlay.isConnected) overlay.remove();
			}, 540);
			if (withIris) {
				triggerSketchIrisReveal(true);
			}
		};

		overlay
			.querySelector("#agy-boot-skip-btn")
			.addEventListener("click", () => {
				playBootTone("click");
				finishBoot(true, { keepWelcome: false });
			});

		const soundBtn = overlay.querySelector("#agy-boot-sound-btn");
		soundBtn.addEventListener("click", () => {
			const cur = getState();
			const nextSound = !cur.bootSound;
			persistState({ ...cur, bootSound: nextSound });
			soundBtn.textContent = isKonoha
				? nextSound
					? "🔊"
					: "🔇"
				: nextSound
					? "SFX : ON"
					: "SFX : MUTE";
			if (hasBootVideo && bootVid) {
				bootVid.muted = !nextSound || inHoldLoop;
				return;
			}
			if (!nextSound) {
				stopBootClip(0.05, false);
			} else {
				const stageClipMap = isKonoha
					? [
							"konoha-boot-ignition",
							"konoha-boot-auth",
							"konoha-boot-identity",
							"konoha-boot-confirm",
							"konoha-boot-welcome",
						]
					: [
							"boot-ignition",
							"boot-auth",
							"boot-identity",
							"boot-confirm",
							"boot-verified",
							"boot-welcome",
						];
				const key = stageClipMap[currentStage];
				if (key) {
					playBootClip(key, {
						keepOnExit: currentStage === (isKonoha ? 4 : 5),
					});
				} else {
					playBootTone("click");
				}
			}
		});

		const center = overlay.querySelector("#agy-boot-center");
		const topHud = overlay.querySelector("#agy-boot-hud-top");
		const botHud = overlay.querySelector("#agy-boot-hud-bottom");
		const topStageLbl = overlay.querySelector("#agy-boot-top-stage");
		const stepLbl = overlay.querySelector("#agy-boot-step-label");
		const midLbl = overlay.querySelector("#agy-boot-status-mid");
		const barFill = overlay.querySelector("#agy-boot-bar-fill");

		const setHudProgress = (topStr, stepStr, midStr, pct) => {
			if (topStageLbl) topStageLbl.textContent = topStr;
			if (stepLbl) stepLbl.textContent = stepStr;
			if (midLbl) midLbl.textContent = midStr;
			if (barFill) barFill.style.width = pct + "%";
		};

		const goStage = (stage) => {
			clearBootTimers();
			if (syncInterval) {
				clearInterval(syncInterval);
				syncInterval = 0;
			}
			currentStage = stage;

			if (isKonoha) {
				inHoldLoop = false;
				const heroOpName =
					st.operatorName && st.operatorName !== "SENSEI"
						? st.operatorName
						: "Uzumaki Naruto";
				if (stage === 0) {
					topHud.style.opacity = "0";
					botHud.style.opacity = "0";
					setHudProgress(
						"01 // LÀNG LÁ",
						"[ 01 / 04 ] GIẢI PHONG ẤN",
						"CHAKRA CỬU VĨ ĐANG THỨC TỈNH",
						12,
					);
					center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.38s ease;">
            <div style="animation:agyLogoPulse 1.2s ease-in-out infinite alternate;">${AGY_LOGO_SVG(46)}</div>
            <div class="agy-boot-title" style="margin-top:12px; font-size:28px; letter-spacing:0.12em;">LÀNG LÁ</div>
          </div>
        `;
					if (hasBootVideo && bootVid) {
						let s0Scheduled = false;
						const scheduleStage1 = () => {
							if (s0Scheduled || currentStage !== 0 || !overlay.isConnected) {
								return;
							}
							s0Scheduled = true;
							bootTimers.push(setTimeout(() => goStage(1), 2750));
						};
						if (!bootVid.paused && bootVid.readyState >= 3) {
							scheduleStage1();
						} else {
							bootVid.addEventListener("playing", scheduleStage1, {
								once: true,
							});
							bootTimers.push(
								setTimeout(() => {
									if (!s0Scheduled && currentStage === 0) scheduleStage1();
								}, 1600),
							);
						}
					} else {
						playBootClip("konoha-boot-ignition", { fallbackKind: "click" });
						bootTimers.push(setTimeout(() => goStage(1), 2750));
					}
				} else if (stage === 1) {
					topHud.style.opacity = "1";
					botHud.style.opacity = "1";
					setHudProgress(
						"01 // GIẢI PHONG ẤN",
						"[ 01 / 04 ] GIẢI PHONG ẤN",
						"CHỜ KẾT ẤN",
						25,
					);
					center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.32s ease;">
            <div class="agy-boot-title" style="font-size:35px; letter-spacing:0.06em;">GIẢI PHONG ẤN BÁT QUÁI</div>
            <div class="agy-boot-sub" style="font-size:12px; margin-top:8px;">CỬU VĨ ĐANG NGỦ SAU CÁNH CỔNG</div>
            <button id="agy-boot-action-btn" type="button" class="agy-boot-tactical-btn agy-boot-btn-primary" style="margin-top:24px;">
              <span>KẾT ẤN</span>
              <span style="opacity:0.78; margin:0 10px;">✦</span>
              <span>MỞ CỔNG PHONG ẤN</span>
            </button>
            <div style="font-size:10px; letter-spacing:0.10em; color:rgba(254,243,199,0.72); margin-top:10px; text-shadow:0 2px 8px rgba(0,0,0,0.9);">
              Nhấn Enter / Space để kết ấn
            </div>
          </div>
        `;
					if (!hasBootVideo) {
						playBootClip("konoha-boot-auth", { fallbackKind: "click" });
					}
					center
						.querySelector("#agy-boot-action-btn")
						.addEventListener("click", () => goStage(2));
					if (autoMode) {
						bootTimers.push(setTimeout(() => goStage(2), 2150));
					}
				} else if (stage === 2) {
					topHud.style.opacity = "1";
					botHud.style.opacity = "1";
					if (bootVid) {
						bootVid.muted = !getState().bootSound;
						if (bootVid.currentTime < 4.4 || bootVid.currentTime > 5.5) {
							try {
								bootVid.currentTime = 4.85;
							} catch (_) {}
						}
						bootVid.play().catch(() => {});
					}
					setHudProgress(
						"02 // XÁC NHẬN NINJA",
						"[ 02 / 04 ] XÁC NHẬN NINJA",
						"UZUMAKI NARUTO • HOKAGE ĐỆ THẤT",
						52,
					);
					center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.32s ease;">
            <div class="agy-boot-title" style="font-size:34px; letter-spacing:0.06em;">XÁC NHẬN NINJA</div>
            <div class="agy-boot-sub" style="font-size:11.5px; margin-top:6px;">HỒ SƠ JINCHŪRIKI • TIẾN VÀO LÀNG</div>
            <div class="agy-boot-id-card">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:rgba(254,243,199,0.68);">TÊN</span>
                <span style="color:#fffbeb; font-weight:600;">${heroOpName}</span>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:rgba(254,243,199,0.68);">CẤP BẬC</span>
                <span style="color:#fffbeb; font-weight:600;">Hokage Đệ Thất</span>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:rgba(254,243,199,0.68);">VĨ THÚ</span>
                <span style="color:#fffbeb; font-weight:600;">Kurama • Cửu Vĩ</span>
              </div>
            </div>
            <button id="agy-boot-action-btn" type="button" class="agy-boot-tactical-btn" style="margin-top:20px;">
              <span>HỢP NHẤT CHAKRA</span>
              <span style="opacity:0.75; margin:0 10px;">✦</span>
              <span>CỬU VĨ HÓA</span>
            </button>
            <div style="font-size:10px; letter-spacing:0.10em; color:rgba(254,243,199,0.72); margin-top:10px; text-shadow:0 2px 8px rgba(0,0,0,0.9);">
              Nhấn Enter / Space để hòa chakra cùng Kurama
            </div>
          </div>
        `;
					if (!hasBootVideo) {
						playBootClip("konoha-boot-identity", { fallbackKind: "scan" });
					}
					center
						.querySelector("#agy-boot-action-btn")
						.addEventListener("click", () => goStage(3));
					if (autoMode) {
						bootTimers.push(setTimeout(() => goStage(3), 2900));
					}
				} else if (stage === 3) {
					topHud.style.opacity = "1";
					botHud.style.opacity = "1";
					if (bootVid) {
						bootVid.muted = !getState().bootSound;
						if (bootVid.currentTime < 7.3 || bootVid.currentTime > 8.6) {
							try {
								bootVid.currentTime = 7.85;
							} catch (_) {}
						}
						bootVid.play().catch(() => {});
					}
					setHudProgress(
						"03 // CỬU VĨ HÓA",
						"[ 03 / 04 ] CỬU VĨ HÓA",
						"CHAKRA HỘI TỤ • KURAMA THỨC TỈNH",
						76,
					);
					center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.28s ease;">
            <div class="agy-boot-title" style="font-size:33px; letter-spacing:0.06em;">CHẾ ĐỘ CHAKRA CỬU VĨ</div>
            <div class="agy-boot-sub" style="font-size:11.5px; margin-top:7px;">CHAKRA HỘI TỤ • KURAMA THỨC TỈNH</div>
            <div style="margin-top:20px; animation:agyLogoPulse 0.75s ease-in-out infinite alternate;">
              ${AGY_KONOHA_OUTLINE_SVG(48)}
            </div>
          </div>
        `;
					if (!hasBootVideo) {
						playBootClip("konoha-boot-confirm", { fallbackKind: "verify" });
					}
					bootTimers.push(setTimeout(() => goStage(4), 3150));
				} else {
					topHud.style.opacity = "1";
					botHud.style.opacity = "1";
					if (bootVid) {
						bootVid.muted = !getState().bootSound;
						if (bootVid.currentTime < 10.9) {
							try {
								bootVid.currentTime = 11.15;
							} catch (_) {}
						}
						bootVid.play().catch(() => {});
					}
					setHudProgress(
						"04 // MỞ CỔNG",
						"[ 04 / 04 ] LÀNG LÁ MỞ CỔNG",
						"CHÀO MỪNG HOKAGE TRỞ VỀ",
						100,
					);
					center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.3s ease;">
            <div class="agy-boot-sub" style="font-size:14px; color:#fef3c7;">PHONG ẤN ĐÃ MỞ</div>
            <div class="agy-boot-title" style="margin-top:6px; font-size:42px; color:#fde047; letter-spacing:0.08em;">DATTEBAYO!</div>
            <div style="margin-top:16px;">${AGY_KONOHA_OUTLINE_SVG(36)}</div>
          </div>
        `;
					if (!hasBootVideo) {
						playBootClip("konoha-boot-welcome", {
							keepOnExit: true,
							fallbackKind: "welcome",
						});
					}
					bootTimers.push(
						setTimeout(() => finishBoot(true, { keepWelcome: true }), 2700),
					);
				}
				return;
			}

			if (stage === 0) {
				topHud.style.opacity = "1";
				botHud.style.opacity = "1";
				setHudProgress(
					"01 // IGNITION",
					"[ 01 / 06 ] IGNITION",
					"AQUAMARINE KERNEL ONLINE",
					10,
				);
				center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.5s ease;">
            <div style="position:relative; width:176px; height:176px; display:flex; align-items:center; justify-content:center;">
              <div class="agy-boot-flare"></div>
              <svg width="176" height="176" viewBox="0 0 176 176" style="position:absolute; inset:0; animation:agyOrbitSpin 7s linear infinite;">
                <circle cx="88" cy="88" r="78" stroke="rgba(45,212,191,0.22)" stroke-width="1" stroke-dasharray="5 6" fill="none"/>
                <path d="M 88 10 A 78 78 0 0 1 164 76" stroke="#22d3ee" stroke-width="2.2" stroke-linecap="round" fill="none"/>
                <path d="M 88 166 A 78 78 0 0 1 12 100" stroke="#2dd4bf" stroke-width="2.2" stroke-linecap="round" fill="none"/>
                <circle cx="88" cy="10" r="3.5" fill="#a7f3d0"/>
              </svg>
              <svg width="132" height="132" viewBox="0 0 132 132" style="position:absolute; animation:agyOrbitSpinRev 5s linear infinite;">
                <circle cx="66" cy="66" r="56" stroke="rgba(94,234,212,0.28)" stroke-width="1" stroke-dasharray="2 7" fill="none"/>
              </svg>
              <div style="z-index:2; animation:agyLogoPulse 1.2s ease-in-out infinite alternate;">
                ${AGY_LOGO_SVG(54)}
              </div>
            </div>
            <div style="margin-top:16px; font-size:15px; font-weight:700; letter-spacing:0.36em; color:#f0fdfa; text-shadow:0 0 18px rgba(45,212,191,0.55);">ANTIGRAVITY</div>
            <div style="margin-top:6px; font-size:9px; letter-spacing:0.30em; color:#5eead4;">SYNTHESIZE INTELLIGENCE</div>
          </div>
        `;
				playBootClip("boot-ignition", { fallbackKind: "click" });
				bootTimers.push(setTimeout(() => goStage(1), 900));
			} else if (stage === 1) {
				topHud.style.opacity = "1";
				botHud.style.opacity = "1";
				setHudProgress(
					"02 // AUTH REQUEST",
					"[ 02 / 06 ] AUTHORIZATION",
					"AWAITING OPERATOR CONSENT",
					22,
				);
				center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.35s ease;">
            <div style="font-size:24px; font-weight:600; letter-spacing:0.20em; color:#f0fdfa; text-shadow:0 0 24px rgba(45,212,191,0.45);">YÊU CẦU QUYỀN TRUY CẬP</div>
            <div style="font-size:10px; letter-spacing:0.28em; color:#5eead4; margin-top:10px;">ACCESS PERMISSION REQUIRED</div>
            <button id="agy-boot-action-btn" type="button" class="agy-boot-tactical-btn agy-boot-btn-primary" style="margin-top:34px;">
              <span>CẤP QUYỀN</span>
              <span style="opacity:0.55; margin:0 10px;">·</span>
              <span>GRANT ACCESS</span>
            </button>
            <div style="font-size:9.5px; letter-spacing:0.14em; color:rgba(153,246,228,0.62); margin-top:18px;">
              Nhấn Enter / Space hoặc bấm nút để tiếp tục
            </div>
          </div>
        `;
				playBootClip("boot-auth", { fallbackKind: "click" });
				const btn = center.querySelector("#agy-boot-action-btn");
				btn.addEventListener("click", () => {
					goStage(2);
				});
				if (autoMode) {
					bootTimers.push(
						setTimeout(() => {
							goStage(2);
						}, 5200),
					);
				}
			} else if (stage === 2) {
				setHudProgress(
					"03 // IDENTITY",
					"[ 03 / 06 ] IDENTITY CHECK",
					`UID ${st.operatorUid} / LEVEL ∞ READY`,
					42,
				);
				center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.35s ease;">
            <div style="font-size:24px; font-weight:600; letter-spacing:0.20em; color:#f0fdfa; text-shadow:0 0 22px rgba(45,212,191,0.45);">XÁC MINH DANH TÍNH</div>
            <div style="font-size:10px; letter-spacing:0.28em; color:#5eead4; margin-top:10px;">IDENTITY VERIFICATION</div>

            <div class="agy-boot-id-card">
              <div style="display:flex; justify-content:space-between; border-bottom:1px solid rgba(45,212,191,0.18); padding-bottom:7px;">
                <span style="color:rgba(153,246,228,0.72);">TÊN TRUY CẬP / OPERATOR</span>
                <span style="color:#5eead4; font-weight:700;">${st.operatorName}</span>
              </div>
              <div style="display:flex; justify-content:space-between; border-bottom:1px solid rgba(45,212,191,0.18); padding-bottom:7px;">
                <span style="color:rgba(153,246,228,0.72);">MÃ ĐỊNH DANH / UID</span>
                <span style="color:#99f6e4; font-weight:700;">${st.operatorUid}</span>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span style="color:rgba(153,246,228,0.72);">CẤP QUYỀN / LEVEL</span>
                <span style="color:#22d3ee; font-weight:700; text-shadow:0 0 10px rgba(34,211,238,0.85);">∞</span>
              </div>
            </div>

            <button id="agy-boot-action-btn" type="button" class="agy-boot-tactical-btn" style="margin-top:26px;">
              <span>XÁC NHẬN</span>
              <span style="opacity:0.45; margin:0 10px;">·</span>
              <span>CONFIRM IDENTITY</span>
            </button>
            <div style="font-size:9.5px; letter-spacing:0.14em; color:rgba(153,246,228,0.62); margin-top:16px;">
              Nhấn Enter / Space hoặc bấm nút để xác nhận
            </div>
          </div>
        `;
				playBootClip("boot-identity", { fallbackKind: "scan" });
				const btn = center.querySelector("#agy-boot-action-btn");
				btn.addEventListener("click", () => {
					goStage(3);
				});
				if (autoMode) {
					bootTimers.push(
						setTimeout(() => {
							goStage(3);
						}, 2450),
					);
				}
			} else if (stage === 3) {
				setHudProgress(
					"04 // NEURAL SYNC",
					"[ 04 / 06 ] PERMISSION STREAM",
					"SYNCHRONIZING SOVEREIGN CLEARANCE",
					72,
				);
				center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; position:relative; width:100%; animation:agyBootFadeIn 0.3s ease;">
            <div id="agy-stream-title" style="font-size:22px; font-weight:600; letter-spacing:0.20em; color:#f0fdfa; text-shadow:0 0 22px rgba(45,212,191,0.48);">ĐANG TIẾP NHẬN YÊU CẦU</div>
            <div id="agy-stream-sub" style="font-size:10px; letter-spacing:0.28em; color:#5eead4; margin-top:9px;">ACCESS REQUEST RECEIVED</div>
            <div style="position:relative; width:188px; height:188px; margin-top:22px; display:flex; align-items:center; justify-content:center;">
              <div class="agy-boot-flare"></div>
              <svg width="188" height="188" viewBox="0 0 188 188" style="position:absolute; inset:0; animation:agyOrbitSpin 3.4s linear infinite;">
                <circle cx="94" cy="94" r="84" stroke="rgba(45,212,191,0.22)" stroke-width="1.2" stroke-dasharray="4 7" fill="none"/>
                <path d="M 94 10 A 84 84 0 0 1 178 94" stroke="#22d3ee" stroke-width="2.5" stroke-linecap="round" fill="none"/>
                <path d="M 94 178 A 84 84 0 0 1 10 94" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" fill="none"/>
              </svg>
              <svg width="136" height="136" viewBox="0 0 136 136" style="position:absolute; animation:agyOrbitSpinRev 2.5s linear infinite;">
                <circle cx="68" cy="68" r="58" stroke="rgba(94,234,212,0.34)" stroke-width="1.2" stroke-dasharray="14 8" fill="none"/>
                <circle cx="68" cy="10" r="3" fill="#a7f3d0"/>
              </svg>
              <div style="z-index:2; animation:agyLogoPulse 0.9s ease-in-out infinite alternate;">
                ${AGY_LOGO_SVG(56)}
              </div>
            </div>
            <div id="agy-boot-sync-pct" style="margin-top:14px; font-size:11px; font-weight:700; letter-spacing:0.26em; color:#5eead4; text-shadow:0 0 12px rgba(45,212,191,0.75);">SYNC 0%</div>
            <div style="margin-top:5px; font-size:8.5px; letter-spacing:0.38em; color:rgba(153,246,228,0.58);">A N T I G R A V I T Y</div>
            <div style="position:fixed; right:36px; top:42%; display:flex; flex-direction:column; gap:5px; font-size:8.5px; letter-spacing:0.16em; color:rgba(94,234,212,0.56); text-align:right;">
              <div>0xC002 :: READ</div>
              <div>0xE847 :: READ</div>
              <div>0x1A19 :: READ</div>
              <div>0xB851 :: READ</div>
              <div>0x9C06 :: READ</div>
              <div>0xAA23 :: READ</div>
            </div>
          </div>
        `;
				playBootClip("boot-confirm", { fallbackKind: "verify" });
				const syncStart = performance.now();
				syncInterval = setInterval(() => {
					const pctEl = center.querySelector("#agy-boot-sync-pct");
					if (!pctEl) return;
					const p = Math.min(
						100,
						Math.round(((performance.now() - syncStart) / 3450) * 100),
					);
					pctEl.textContent = `SYNC ${p}%`;
				}, 65);
				bootTimers.push(
					setTimeout(() => {
						const tEl = center.querySelector("#agy-stream-title");
						const sEl = center.querySelector("#agy-stream-sub");
						if (tEl) tEl.textContent = "BẮT ĐẦU ĐỌC QUYỀN HẠN";
						if (sEl) sEl.textContent = "PERMISSION READ STARTED";
					}, 1350),
				);
				bootTimers.push(
					setTimeout(() => {
						goStage(4);
					}, 3600),
				);
			} else if (stage === 4) {
				setHudProgress(
					"05 // CLEARANCE OK",
					"[ 05 / 06 ] VERIFY",
					"SOVEREIGN CLEARANCE • VERIFIED",
					88,
				);
				center.innerHTML = `
          <div style="position:relative; width:276px; height:276px; display:flex; align-items:center; justify-content:center; animation:agyBootFadeIn 0.3s ease;">
            <svg width="276" height="276" viewBox="0 0 276 276" style="position:absolute; inset:0; animation:agyOrbitSpin 6.5s linear infinite; filter:drop-shadow(0 0 12px rgba(45,212,191,0.45));">
              <circle cx="138" cy="138" r="126" stroke="rgba(45,212,191,0.28)" stroke-width="1" stroke-dasharray="3 6" fill="none"/>
              <circle cx="138" cy="138" r="114" stroke="rgba(34,211,238,0.22)" stroke-width="1" fill="none"/>
              <path d="M 138 24 A 114 114 0 0 1 252 138" stroke="#22d3ee" stroke-width="2.5" stroke-linecap="round" fill="none"/>
              <path d="M 138 252 A 114 114 0 0 1 24 138" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" fill="none"/>
              <polygon points="138,32 230,85 230,191 138,244 46,191 46,85" stroke="rgba(94,234,212,0.52)" stroke-width="1.3" fill="none"/>
              <circle cx="138" cy="24" r="4" fill="#a7f3d0"/>
              <circle cx="138" cy="252" r="4" fill="#2dd4bf"/>
            </svg>
            <svg width="228" height="228" viewBox="0 0 228 228" style="position:absolute; animation:agyOrbitSpinRev 8s linear infinite;">
              <polygon points="114,16 199,65 199,163 114,212 29,163 29,65" stroke="rgba(34,211,238,0.38)" stroke-width="1.2" fill="none"/>
              <polygon points="114,22 194,160 34,160" stroke="rgba(45,212,191,0.34)" stroke-width="1.1" fill="none"/>
              <polygon points="114,206 194,68 34,68" stroke="rgba(52,211,153,0.34)" stroke-width="1.1" fill="none"/>
            </svg>
            <div style="text-align:center; z-index:2; min-width:max-content; white-space:nowrap; background:rgba(3,18,24,0.84); border:1px solid rgba(45,212,191,0.45); border-radius:10px; padding:12px 26px; box-shadow:0 0 26px rgba(45,212,191,0.28);">
              <div style="font-size:14px; font-weight:700; letter-spacing:0.18em; color:#f0fdfa; white-space:nowrap;">HOÀN TẤT · ĐÃ XÁC THỰC</div>
              <div style="font-size:8.5px; letter-spacing:0.24em; color:#5eead4; margin-top:6px; white-space:nowrap;">SOVEREIGN CLEARANCE · VERIFIED</div>
            </div>
          </div>
        `;
				playBootClip("boot-verified", { fallbackKind: "welcome" });
				bootTimers.push(
					setTimeout(() => {
						goStage(5);
					}, 2650),
				);
			} else if (stage === 5) {
				setHudProgress(
					"06 // OPERATOR SESSION",
					"[ 06 / 06 ] WELCOME",
					`${st.operatorName} SESSION ACTIVE`,
					100,
				);
				center.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation:agyBootFadeIn 0.38s ease;">
            <div style="font-size:11px; font-weight:700; letter-spacing:0.32em; color:#5eead4;">WELCOME TO</div>
            <div class="agy-boot-welcome-pill">
              ANTIGRAVITY
            </div>
            <div style="position:relative; width:148px; height:84px; margin-top:20px; display:flex; align-items:center; justify-content:center;">
              <div class="agy-boot-flare"></div>
              <div style="z-index:2; animation:agyLogoPulse 1.1s ease-in-out infinite alternate;">
                ${AGY_LOGO_SVG(42)}
              </div>
            </div>
            <div style="margin-top:8px; font-size:9px; letter-spacing:0.42em; color:rgba(153,246,228,0.62);">A N T I G R A V I T Y</div>
            <div style="margin-top:12px; font-size:10px; font-weight:600; letter-spacing:0.24em; color:#99f6e4;">
              CHÀO MỪNG ${st.operatorName} • ALL SYSTEMS READY
            </div>
          </div>
        `;
				playBootClip("boot-welcome", {
					keepOnExit: true,
					fallbackKind: "welcome",
				});
				bootTimers.push(
					setTimeout(() => finishBoot(true, { keepWelcome: true }), 3000),
				);
			}
		};

		bootKeyHandler = (e) => {
			if (!overlay.isConnected) return;
			if (e.key === "Escape") {
				e.preventDefault();
				e.stopPropagation();
				playBootTone("click");
				finishBoot(true, { keepWelcome: false });
			} else if (
				(e.key === "Enter" || e.key === " ") &&
				(currentStage === 1 || currentStage === 2)
			) {
				e.preventDefault();
				e.stopPropagation();
				if (currentStage === 1) {
					goStage(2);
				} else {
					goStage(3);
				}
			}
		};
		window.addEventListener("keydown", bootKeyHandler, true);

		goStage(0);
	}

	// --- Main Theme Application ---
	function applyTheme(overrides = {}) {
		const prevTheme = getState().themeName;
		const st = { ...getState(), ...overrides };
		if (overrides.themeName && overrides.themeName !== prevTheme) {
			const nextTh = THEMES[overrides.themeName] || {};
			if (overrides.dimming === undefined) {
				st.dimming =
					nextTh.defaultDimming !== undefined
						? nextTh.defaultDimming
						: overrides.themeName === "Tawa Winter Live"
							? 30
							: 69;
			}
			if (nextTh.particles && overrides.particles === undefined) {
				st.particles = nextTh.particles;
			}
			if (
				nextTh.motionBreathing === false &&
				overrides.motionEnabled === undefined
			) {
				st.motionEnabled = false;
			}
			if (!nextTh.wallpaperBlink && overrides.blinkEnabled === undefined) {
				st.blinkEnabled = false;
			}
			if (nextTh.defaultGreeting && overrides.greetingText === undefined) {
				st.greetingText = nextTh.defaultGreeting;
			}
			if (
				overrides.mascotPack === undefined &&
				(nextTh.composerMascot || nextTh.bootProfile === "konoha")
			) {
				st.mascotPack = "preset";
			}
			if (
				overrides.bootMode === undefined &&
				nextTh.bootProfile === "konoha" &&
				st.bootMode === "interactive"
			) {
				st.bootMode = "auto";
			}
		}
		const hasOverrides = Boolean(
			overrides && Object.keys(overrides).length > 0,
		);
		if (!hasOverrides && !window.__AGY_LAST_DISK_JSON__) {
			try {
				window.__AGY_LAST_DISK_JSON__ = JSON.stringify(serializeDiskConfig(st));
			} catch (_) {}
		}
		persistState(st, overrides, { syncDisk: hasOverrides });

		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const bubbleTheme = THEMES[st.bubbleName] || mainTheme;
		if (mainTheme.bootProfile === "konoha") ensureKonohaFontStyle();
		const wpUrl = st.customWp || mainTheme.wallpaper || "";

		const oldLegacy = document.getElementById("antigravity-ho-ly-chibi-theme");
		if (oldLegacy) oldLegacy.remove();

		let styleEl = document.getElementById("antigravity-custom-theme-active");
		if (!styleEl) {
			styleEl = document.createElement("style");
			styleEl.id = "antigravity-custom-theme-active";
			document.head.appendChild(styleEl);
		}

		const overlayAlpha = mainTheme.clearBackdrop
			? Math.min(0.92, Math.max(0.0, ((st.dimming - 10) / 82) * 0.85))
			: Math.min(0.92, Math.max(0.12, (st.dimming / 100) * 0.78));
		const overlayRgb = mainTheme.overlayRgb || "10, 11, 26";
		const bgPosition = mainTheme.bgPosition || "center center";
		const secondaryGlowStop = mainTheme.secondaryGlow
			? `, radial-gradient(circle at 22% 72%, ${mainTheme.secondaryGlow} 0%, transparent 55%)`
			: "";

		let bgLayers = "";
		if (wpUrl) {
			bgLayers = mainTheme.clearBackdrop
				? `linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%), url("${wpUrl}")`
				: `radial-gradient(circle at 75% 40%, ${mainTheme.glow} 0%, transparent 65%)${secondaryGlowStop}, linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha * 0.85}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%), url("${wpUrl}")`;
		} else {
			bgLayers =
				mainTheme.pureBg ||
				`radial-gradient(circle at 75% 30%, ${mainTheme.glow} 0%, transparent 60%), linear-gradient(160deg, rgba(${overlayRgb}, 0.96) 0%, #070910 100%)`;
		}

		const wpCss = st.wpEnabled
			? `
      @keyframes agyLiveFloat {
        0% { transform: scale(1.032) translate3d(-0.6%, -0.5%, 0); }
        50% { transform: scale(1.045) translate3d(0.5%, 0.4%, 0); }
        100% { transform: scale(1.034) translate3d(-0.3%, 0.6%, 0); }
      }
      @keyframes agyBootFadeIn {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes agyOrbitSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes agyOrbitSpinRev {
        from { transform: rotate(360deg); }
        to { transform: rotate(0deg); }
      }
      @keyframes agyLogoPulse {
        from { transform: scale(0.96); filter: drop-shadow(0 0 10px rgba(34, 211, 238, 0.45)); }
        to { transform: scale(1.05); filter: drop-shadow(0 0 24px rgba(45, 212, 191, 0.85)); }
      }
      @keyframes agyDotPulse {
        0%, 100% { opacity: 0.45; box-shadow: 0 0 4px #2dd4bf; }
        50% { opacity: 1; box-shadow: 0 0 12px #5eead4; }
      }
      @keyframes agyNekoHop {
        from { transform: translateX(-50%) translateY(0px); }
        to { transform: translateX(-50%) translateY(-3px); }
      }
      @keyframes agySweepBeam {
        0% { transform: translateX(-120%) rotate(25deg); opacity: 0; }
        25% { opacity: 0.50; }
        65% { transform: translateX(220%) rotate(25deg); opacity: 0; }
        100% { transform: translateX(220%) rotate(25deg); opacity: 0; }
      }
      @keyframes agyEqBounce {
        0%, 100% { transform: scaleY(0.35); }
        50% { transform: scaleY(1); }
      }

      .agy-shell {
        background-image: ${bgLayers} !important;
        background-size: cover !important;
        background-position: ${bgPosition} !important;
        background-repeat: no-repeat !important;
        image-rendering: auto !important;
      }
      #agy-live-stage {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        overflow: hidden;
      }
      #agy-live-mover {
        position: absolute;
        inset: -2.5%;
        will-change: transform;
      }
      #agy-live-base,
      #agy-live-blink {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-repeat: no-repeat;
      }
      #agy-live-blink {
        opacity: 0;
        transition: opacity 70ms ease-in-out;
      }
      #agy-live-video {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: none;
      }
      #agy-live-scrim {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      #agy-live-particles {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      #agy-sketch-veil {
        position: absolute;
        inset: 0;
        z-index: 1;
        background: #060812;
        pointer-events: none;
        overflow: hidden;
      }
      #agy-sketch-canvas {
        width: 100%;
        height: 100%;
        object-fit: cover;
        opacity: 0;
        transition: opacity 0.28s ease;
        filter: ${mainTheme.bootProfile === "konoha" ? "none" : "drop-shadow(0 0 3px rgba(192, 132, 252, 0.45))"};
      }
      .agy-shell [data-agy-native-greeting="1"] {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      #agy-hero-greeting {
        position: absolute;
        z-index: 4;
        left: calc(var(--agy-sidebar-w, 256px) + (100% - var(--agy-sidebar-w, 256px)) * 0.5);
        top: 48%;
        transform: translate(-50%, -50%);
        pointer-events: none;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: ${mainTheme.bootProfile === "konoha" ? "6px 14px" : "8px 20px 8px 14px"};
        border-radius: 9999px;
        background: ${mainTheme.bootProfile === "konoha" ? "transparent" : "rgba(12, 10, 22, 0.56)"};
        border: ${mainTheme.bootProfile === "konoha" ? "none" : `1px solid ${mainTheme.borderColor || "rgba(251, 191, 36, 0.34)"}`};
        box-shadow: ${mainTheme.bootProfile === "konoha" ? "none" : `0 6px 24px rgba(0, 0, 0, 0.52), 0 0 18px ${mainTheme.glow || "rgba(34, 211, 238, 0.22)"}`};
        color: #fffbeb;
        font-family: ${mainTheme.bootProfile === "konoha" ? "'AgyBrushDisplay', 'AgyBrushText', cursive" : "inherit"};
        font-size: ${mainTheme.bootProfile === "konoha" ? "26px" : "20px"};
        font-weight: ${mainTheme.bootProfile === "konoha" ? "400" : "500"};
        letter-spacing: ${mainTheme.bootProfile === "konoha" ? "0.02em" : "-0.01em"};
        text-align: center;
        white-space: nowrap;
        max-width: 82%;
        overflow: visible;
        text-shadow: ${mainTheme.bootProfile === "konoha" ? "0 2px 16px rgba(0, 0, 0, 0.96), 0 0 24px rgba(0, 0, 0, 0.88)" : "0 2px 12px rgba(0, 0, 0, 0.92)"};
        transition: opacity 0.22s ease;
      }
      #agy-hero-greeting .agy-hero-santa {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        flex-shrink: 0;
        filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.65));
      }
      #agy-hero-greeting .agy-hero-text {
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #agy-hero-greeting .agy-hero-name {
        color: #fde047;
        font-weight: 700;
        letter-spacing: 0.03em;
        text-shadow: 0 0 12px rgba(253, 224, 71, 0.6), 0 2px 8px rgba(0, 0, 0, 0.9);
      }

      /* Boot OS Overlay Styling (Aquamarine / Lam Ngọc Sci-Fi HUD) */
      #agy-boot-overlay {
        position: fixed;
        inset: 0;
        z-index: 99995;
        background: radial-gradient(ellipse at 50% 48%, #041d26 0%, #020c12 52%, #020508 100%);
        color: #f0fdfa;
        font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', 'Segoe UI', system-ui, sans-serif;
        display: flex;
        align-items: center;
        justify-content: center;
        user-select: none;
        overflow: hidden;
      }
      #agy-boot-stars {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      #agy-boot-sweep {
        position: absolute;
        top: -40%;
        left: -20%;
        width: 18%;
        height: 180%;
        background: linear-gradient(90deg, transparent 0%, rgba(45, 212, 191, 0.10) 50%, transparent 100%);
        pointer-events: none;
        animation: agySweepBeam 4.5s ease-in-out infinite;
      }
      .agy-boot-corner {
        position: fixed;
        width: 22px;
        height: 22px;
        pointer-events: none;
        z-index: 4;
        border-color: rgba(45, 212, 191, 0.58);
        border-style: solid;
        border-width: 0;
      }
      .agy-boot-c-tl { top: 14px; left: 16px; border-top-width: 1.5px; border-left-width: 1.5px; }
      .agy-boot-c-tr { top: 14px; right: 16px; border-top-width: 1.5px; border-right-width: 1.5px; }
      .agy-boot-c-bl { bottom: 14px; left: 16px; border-bottom-width: 1.5px; border-left-width: 1.5px; }
      .agy-boot-c-br { bottom: 14px; right: 16px; border-bottom-width: 1.5px; border-right-width: 1.5px; }
      .agy-boot-live-dot {
        display: inline-block;
        width: 7px;
        height: 7px;
        border-radius: 9999px;
        background: #2dd4bf;
        animation: agyDotPulse 1.6s ease-in-out infinite;
      }
      .agy-boot-flare {
        position: absolute;
        width: 300px;
        height: 2px;
        background: linear-gradient(90deg, transparent 0%, rgba(34, 211, 238, 0.45) 24%, #a7f3d0 50%, rgba(45, 212, 191, 0.45) 76%, transparent 100%);
        box-shadow: 0 0 18px rgba(45, 212, 191, 0.72);
        pointer-events: none;
        z-index: 1;
      }
      #agy-boot-hud-top {
        position: absolute;
        top: 22px;
        left: 34px;
        right: 34px;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(45, 212, 191, 0.18);
        display: flex;
        justify-content: space-between;
        align-items: center;
        z-index: 3;
      }
      #agy-boot-hud-bottom {
        position: absolute;
        bottom: 22px;
        left: 34px;
        right: 34px;
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        z-index: 3;
      }
      #agy-boot-center {
        position: relative;
        z-index: 3;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
      }
      .agy-boot-tactical-btn {
        background: rgba(6, 78, 92, 0.28);
        border: 1px solid rgba(45, 212, 191, 0.58);
        border-radius: 10px;
        color: #ecfeff;
        padding: 12px 32px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.22em;
        cursor: pointer;
        box-shadow: 0 0 22px rgba(45, 212, 191, 0.24), inset 0 0 12px rgba(34, 211, 238, 0.10);
        transition: all 0.18s ease;
      }
      .agy-boot-tactical-btn:hover {
        background: linear-gradient(90deg, #06b6d4 0%, #2dd4bf 55%, #34d399 100%);
        color: #02181c;
        border-color: #99f6e4;
        box-shadow: 0 0 30px rgba(45, 212, 191, 0.65);
        transform: translateY(-1px);
      }
      .agy-boot-tactical-btn.agy-boot-btn-primary {
        background: linear-gradient(90deg, #0891b2 0%, #06b6d4 30%, #2dd4bf 70%, #34d399 100%);
        border-color: rgba(167, 243, 208, 0.85);
        color: #021c22;
        box-shadow: 0 0 28px rgba(45, 212, 191, 0.52), 0 0 54px rgba(6, 182, 212, 0.28);
      }
      .agy-boot-tactical-btn.agy-boot-btn-primary:hover {
        filter: brightness(1.08);
        box-shadow: 0 0 36px rgba(94, 234, 212, 0.78), 0 0 64px rgba(6, 182, 212, 0.42);
      }
      .agy-boot-id-card {
        margin-top: 26px;
        width: 360px;
        max-width: 88vw;
        padding: 16px 20px;
        border-radius: 10px;
        background: linear-gradient(155deg, rgba(6, 44, 54, 0.72) 0%, rgba(2, 14, 20, 0.88) 100%);
        border: 1px solid rgba(45, 212, 191, 0.52);
        box-shadow: 0 0 30px rgba(6, 182, 212, 0.22), inset 0 1px 0 rgba(167, 243, 208, 0.32);
        display: flex;
        flex-direction: column;
        gap: 11px;
        font-size: 11px;
        letter-spacing: 0.14em;
      }
      .agy-boot-welcome-pill {
        margin-top: 12px;
        background: linear-gradient(160deg, rgba(6, 40, 48, 0.88) 0%, rgba(2, 16, 22, 0.94) 100%);
        color: #f0fdfa;
        border: 1.5px solid #2dd4bf;
        border-radius: 10px;
        padding: 9px 34px;
        font-size: 17px;
        font-weight: 800;
        letter-spacing: 0.30em;
        text-shadow: 0 0 16px rgba(94, 234, 212, 0.8);
        box-shadow: 0 0 30px rgba(45, 212, 191, 0.50), inset 0 0 16px rgba(34, 211, 238, 0.18);
      }
      .agy-eq-bars {
        display: inline-flex;
        align-items: flex-end;
        gap: 2px;
        height: 10px;
      }
      .agy-eq-bars i {
        display: block;
        width: 2px;
        height: 10px;
        background: #22d3ee;
        transform-origin: bottom;
        animation: agyEqBounce 0.8s ease-in-out infinite;
      }
      .agy-eq-bars i:nth-child(2) { animation-delay: 0.2s; background: #2dd4bf; }
      .agy-eq-bars i:nth-child(3) { animation-delay: 0.4s; background: #34d399; }

      /* Konohagakure / Naruto Boot Theme Override */
      #agy-boot-overlay[data-boot-profile="konoha"] {
        background: #0a0402;
        color: #fffbeb;
      }
      #agy-boot-video {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        opacity: 0;
        transition: opacity 0.25s ease;
        pointer-events: none;
        z-index: 0;
      }
      .agy-boot-konoha-bg {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center center;
        opacity: 0.48;
        pointer-events: none;
        z-index: 0;
      }
      .agy-boot-konoha-vignette {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle at 50% 48%, rgba(16, 7, 3, 0.14) 0%, rgba(10, 4, 2, 0.52) 74%, rgba(4, 2, 1, 0.80) 100%);
        pointer-events: none;
        z-index: 1;
      }
      #agy-boot-overlay[data-boot-profile="konoha"] #agy-boot-stars,
      #agy-boot-overlay[data-boot-profile="konoha"] #agy-boot-sweep,
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-corner,
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-live-dot,
      #agy-boot-overlay[data-boot-profile="konoha"] #agy-boot-top-stage,
      #agy-boot-overlay[data-boot-profile="konoha"] #agy-boot-eq {
        display: none !important;
      }
      #agy-boot-overlay[data-boot-profile="konoha"] #agy-boot-hud-top {
        top: 18px;
        left: 26px;
        right: 26px;
        padding-bottom: 0;
        border-bottom: none;
      }
      #agy-boot-overlay[data-boot-profile="konoha"] #agy-boot-hud-bottom {
        bottom: 16px;
        left: 26px;
        right: 26px;
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-konoha-brand,
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-title {
        font-family: 'AgyBrushDisplay', 'AgyBrushText', cursive;
        color: #fffbeb;
        text-shadow: 0 3px 16px rgba(0, 0, 0, 0.92), 0 0 24px rgba(249, 115, 22, 0.45);
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-sub,
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-konoha-skip {
        font-family: 'AgyBrushText', cursive;
        letter-spacing: 0.10em;
        color: rgba(254, 243, 199, 0.90);
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.90);
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-konoha-bot-mid {
        flex-direction: column-reverse !important;
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-tactical-btn {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        border-radius: 6px;
        padding: 8px 18px;
        font-family: 'AgyBrushDisplay', 'AgyBrushText', cursive;
        font-size: 17px;
        font-weight: 400;
        letter-spacing: 0.08em;
        color: #fef08a !important;
        text-shadow: 0 2px 14px rgba(0, 0, 0, 0.95), 0 0 18px rgba(249, 115, 22, 0.65);
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-tactical-btn.agy-boot-btn-primary {
        background: transparent !important;
        box-shadow: none !important;
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-tactical-btn:hover,
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-tactical-btn.agy-boot-btn-primary:hover {
        background: rgba(249, 115, 22, 0.14) !important;
        color: #ffffff !important;
        text-shadow: 0 2px 14px rgba(0, 0, 0, 0.95), 0 0 22px rgba(250, 204, 21, 0.85);
        transform: translateY(-1px);
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-boot-id-card {
        margin-top: 16px;
        width: 348px;
        padding: 11px 18px;
        gap: 7px;
        border-radius: 6px;
        background: rgba(16, 10, 6, 0.28);
        border: 1px solid rgba(254, 243, 199, 0.16);
        box-shadow: none;
        font-size: 11.5px;
        letter-spacing: 0.08em;
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-eq-bars i {
        background: #f97316;
      }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-eq-bars i:nth-child(2) { background: #facc15; }
      #agy-boot-overlay[data-boot-profile="konoha"] .agy-eq-bars i:nth-child(3) { background: #ef4444; }

      /* Keep transparent scrollers on GPU composited-scrolling layers */
      .agy-shell .overflow-y-auto {
        will-change: scroll-position;
      }
      .agy-sheet,
      .agy-inset-shell,
      .browser-hole-opaque,
      [data-main-content-body="true"],
      [data-side-panel-body="true"],
      [class*="agy-inset-shell"],
      [class*="--shell-canvas"],
      .agy-shell div.absolute.bottom-0.pointer-events-none,
      .agy-shell [class*="z-50"] .pointer-events-none.right-full {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      /* Split-pane tiling mode ([data-split-panes]): clear native solid --background gradient & --shell-canvas spandrels */
      .agy-shell [data-tiling-pane]:not([data-has-browser-hole="true"]),
      [data-split-panes] .agy-sheet[data-sheet-inset] [data-tiling-pane]:not([data-has-browser-hole="true"]),
      [data-split-panes] .agy-sheet[data-sheet-inset] [data-tiling-pane] > [data-pane-id]:not([data-has-browser-hole="true"]),
      [data-split-panes] .agy-sheet[data-sheet-inset] [data-tiling-pane]:not([data-has-browser-hole="true"]) > [data-pane-id] > :first-child:not([data-has-browser-hole="true"]) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      [data-split-panes] .agy-sheet[data-sheet-inset] [data-tiling-pane]:not([data-has-browser-hole="true"])::after {
        box-shadow: inset 0 0 0 0.5px ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.14)"} !important;
      }
      [data-split-panes] .agy-sheet[data-sheet-inset] [data-testid="tiling-splitter"] > [data-splitter-band] {
        background: transparent !important;
        background-color: transparent !important;
      }
      [data-split-panes] .agy-sheet[data-sheet-inset] [data-main-content-body] > [data-testid="bottom-terminal-panel"] {
        background-color: rgba(${overlayRgb}, 0.86) !important;
      }
      /* Browser split-pane hole cutout: clip live stage, sketch veil, and ::after outside [data-browser-hole] */
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] #agy-live-stage,
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] #agy-sketch-veil {
        clip-path: var(--agy-hole-clip, none) !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"]::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background-image: ${bgLayers};
        background-size: cover;
        background-position: ${bgPosition};
        background-repeat: no-repeat;
        clip-path: var(--agy-hole-clip, none);
        will-change: transform;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] > :not(#agy-live-stage):not(#agy-sketch-veil):not([data-has-browser-hole="true"]):not([data-browser-hole]:not([data-browser-hole="false"])):not(.settings-modal-container),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] .browser-hole-opaque:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-pane-id]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-tiling-pane]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-main-content-header]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-side-panel-strip]:not([data-has-browser-hole="true"]) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] :is([data-main-content-body], [data-side-panel-body]):not([data-has-browser-hole="true"]) {
        box-shadow: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-split-sash] {
        background: rgba(192, 132, 252, 0.20) !important;
        background-image: none !important;
      }
    `
			: `
      .agy-shell {
        background: #111113 !important;
      }
    `;

		const defaultCornerSvg =
			"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath d='M2 20 L2 6 Q2 2 6 2 L20 2' stroke='%23fbbf24' stroke-width='1.5' fill='none' opacity='0.65'/%3E%3Ccircle cx='6' cy='6' r='2' fill='%23fbbf24' opacity='0.75'/%3E%3C/svg%3E";
		const cornerFiligreeUrl = bubbleTheme.cornerSvg || defaultCornerSvg;

		const bubbleIsTallCharacter =
			!bubbleTheme.isOrnament ||
			bubbleTheme.stickerLeft !== undefined ||
			Number(bubbleTheme.stickerH || 0) >= 48 ||
			Math.abs(Number(bubbleTheme.stickerTop || 0)) >= 32;
		const bubbleAlignOrigin =
			bubbleTheme.stickerLeft !== undefined ? "bottom left" : "bottom right";
		const bubblePosRule =
			bubbleTheme.stickerLeft !== undefined
				? `left: ${bubbleTheme.stickerLeft}px;`
				: `right: ${bubbleTheme.stickerRight}px;`;
		const bubblePadTop = bubbleIsTallCharacter
			? Math.max(44, Math.abs(Number(bubbleTheme.stickerTop || 0)) + 8)
			: 18;
		const bubbleStickerCss = bubbleTheme.sticker
			? `
      .group\\/user-input-step {
        padding-top: ${bubbleIsTallCharacter ? 12 : bubblePadTop}px !important;
      }
      ${
				bubbleIsTallCharacter
					? `
      .agy-shell .agy-user-bubble-frame {
        margin-top: ${bubblePadTop - 8}px !important;
      }
      `
					: ""
			}
      .agy-user-bubble-frame::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop}px;
        ${bubblePosRule}
        width: ${bubbleTheme.stickerW}px;
        height: ${bubbleTheme.stickerH}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: ${bubbleIsTallCharacter ? "bottom center" : "center"};
        background-repeat: no-repeat;
        ${bubbleIsTallCharacter ? "filter: drop-shadow(0 3px 7px rgba(0, 0, 0, 0.72));" : ""}
        z-index: 25;
        pointer-events: none;
        transition: transform 0.2s ease;
      }
    `
			: `
      .agy-user-bubble-frame::before { display: none !important; }
    `;

		const mascotCfg = resolveMascotConfig(st, bubbleTheme, mainTheme);
		const isDuoWhipActive =
			st.inputStyle !== "minimal" &&
			Boolean(mascotCfg.isDuoWhip) &&
			Boolean(MASCOT_SPRITES.shin_idle && MASCOT_SPRITES.agy_idle);
		const showInputSticker =
			!isDuoWhipActive &&
			st.inputStyle !== "minimal" &&
			Boolean(mascotCfg.compUrl);
		const inputStickerCss = isDuoWhipActive
			? `
      .surface-composer {
        margin-top: 12px !important;
        overflow: visible !important;
      }
      .surface-composer:has(> #agy-composer-duo) {
        margin-top: 84px !important;
      }
      .surface-composer::before { display: none !important; }
      .surface-composer::after {
        ${
					bubbleTheme.isOrnament && !bubbleTheme.garlandBorder
						? `content: ""; position: absolute; bottom: 3px; left: 4px; width: 16px; height: 16px; background-image: url("${cornerFiligreeUrl}"); background-size: contain; background-repeat: no-repeat; transform: rotate(180deg); z-index: 25; pointer-events: none; opacity: 0.78;`
						: "display: none !important;"
				}
      }
      .surface-composer:has(> #agy-composer-duo) .agy-garland-left-corner,
      .surface-composer:has(> #agy-composer-duo) .agy-garland-right-hat {
        display: none !important;
      }
    `
			: showInputSticker
				? mascotCfg.compIsOrnament
					? `
      .surface-composer {
        margin-top: 16px !important;
        overflow: visible !important;
      }
      .surface-composer::before {
        content: "";
        position: absolute;
        top: ${mascotCfg.compTop}px;
        right: ${mascotCfg.compRight}px;
        width: ${mascotCfg.compW + 8}px;
        height: ${mascotCfg.compH + 2}px;
        background-image: url("${mascotCfg.compUrl}");
        background-size: contain;
        background-position: center;
        background-repeat: no-repeat;
        z-index: 30;
        pointer-events: none;
      }
      .surface-composer::after {
        content: "";
        position: absolute;
        bottom: ${bubbleTheme.cornerRound ? "-4px" : "3px"};
        left: ${bubbleTheme.cornerRound ? "-4px" : "4px"};
        width: ${bubbleTheme.cornerRound ? "24px" : "16px"};
        height: ${bubbleTheme.cornerRound ? "24px" : "16px"};
        background-image: url("${cornerFiligreeUrl}");
        background-size: contain;
        background-repeat: no-repeat;
        transform: ${bubbleTheme.cornerRound ? "none" : "rotate(180deg)"};
        ${bubbleTheme.cornerRound ? "filter: drop-shadow(0 0 6px rgba(249, 115, 22, 0.72));" : ""}
        z-index: 32;
        pointer-events: none;
        opacity: ${bubbleTheme.cornerRound ? "0.95" : "0.78"};
      }
    `
					: `
      .surface-composer {
        margin-top: ${Math.max(28, Math.abs(mascotCfg.compTop) - 8)}px !important;
        overflow: visible !important;
      }
      .surface-composer::before {
        content: "";
        position: absolute;
        top: ${mascotCfg.compTop}px;
        right: ${mascotCfg.compRight}px;
        width: ${mascotCfg.compW}px;
        height: ${mascotCfg.compH}px;
        background-image: url("${mascotCfg.compUrl}");
        background-size: contain;
        background-position: bottom center;
        background-repeat: no-repeat;
        filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.72)) drop-shadow(0 0 2px rgba(255, 255, 255, 0.24));
        z-index: 30;
        pointer-events: none;
      }
      .surface-composer::after {
        ${
					bubbleTheme.isOrnament && !bubbleTheme.garlandBorder
						? `content: ""; position: absolute; bottom: 3px; left: 4px; width: 16px; height: 16px; background-image: url("${cornerFiligreeUrl}"); background-size: contain; background-repeat: no-repeat; transform: rotate(180deg); z-index: 25; pointer-events: none; opacity: 0.78;`
						: "display: none !important;"
				}
      }
    `
				: `
      .surface-composer::before,
      .surface-composer::after { display: none !important; }
    `;

		const aiStickerCss = mascotCfg.aiUrl
			? `
      .agy-shell [data-testid="agent-response"] {
        position: relative !important;
        overflow: visible !important;
        margin-top: ${Math.max(24, Math.abs(mascotCfg.aiTop) - 12)}px !important;
        padding: 20px 16px 12px 16px !important;
      }
      .agy-shell [data-testid="agent-response"]::before {
        content: "";
        position: absolute;
        top: ${mascotCfg.aiTop}px;
        left: ${mascotCfg.aiLeft}px;
        width: ${mascotCfg.aiW}px;
        height: ${mascotCfg.aiH}px;
        background-image: url("${mascotCfg.aiUrl}");
        background-size: contain;
        background-position: bottom left;
        background-repeat: no-repeat;
        filter: drop-shadow(0 3px 7px rgba(0, 0, 0, 0.72)) drop-shadow(0 0 2px rgba(255, 255, 255, 0.24));
        z-index: 25;
        pointer-events: none;
      }
    `
			: `
      .agy-shell [data-testid="agent-response"]::before { display: none !important; }
    `;

		const workingStickerCss = mascotCfg.workUrl
			? `
      .agy-shell [data-testid="agent-loading"] {
        position: relative !important;
        overflow: visible !important;
        margin-top: ${Math.max(24, Math.abs(mascotCfg.workTop || 0) - 2)}px !important;
      }
      .agy-shell [data-testid="agent-loading"]::before {
        content: "";
        position: absolute;
        top: ${mascotCfg.workTop}px;
        left: ${mascotCfg.workLeft}px;
        width: ${mascotCfg.workW}px;
        height: ${mascotCfg.workH}px;
        background-image: url("${mascotCfg.workUrl}");
        background-size: contain;
        background-position: bottom left;
        background-repeat: no-repeat;
        filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.72)) drop-shadow(0 0 2px rgba(255, 255, 255, 0.25));
        z-index: 25;
        pointer-events: none;
      }
    `
			: `
      .agy-shell [data-testid="agent-loading"]::before { display: none !important; }
    `;

		const inputCardBg =
			st.inputStyle === "glass"
				? bubbleTheme.inputGlassBg || "rgba(20, 15, 13, 0.52)"
				: st.inputStyle === "double_gold"
					? "linear-gradient(145deg, rgba(44, 28, 20, 0.90) 0%, rgba(24, 15, 12, 0.92) 100%)"
					: bubbleTheme.inputCardBg || "rgba(28, 19, 16, 0.88)";

		const inputOuterBorder =
			st.inputStyle === "double_gold"
				? "linear-gradient(135deg, #f59e0b 0%, rgba(217, 119, 6, 0.35) 50%, #fbbf24 100%)"
				: bubbleTheme.frameBg;

		const sidebarBg = mainTheme.sidebarBg || "rgba(14, 10, 8, 0.68)";
		const sidebarHoverBg =
			mainTheme.sidebarHoverBg || "rgba(255, 255, 255, 0.08)";
		const btnBg = mainTheme.btnBg || "rgba(48, 30, 22, 0.62)";
		const modalBg = mainTheme.modalBg || "rgba(14, 12, 12, 0.96)";
		const innerBubbleBorder = bubbleTheme.isScroll
			? "2px solid #78350f"
			: bubbleTheme.innerBorder || "1px solid rgba(255, 255, 255, 0.06)";

		const sidebarEnhanceCss = mainTheme.sidebarEnhanceText
			? `
      .agy-shell .bg-sidebar a,
      .agy-shell .bg-sidebar span,
      .agy-shell .bg-sidebar button {
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.88);
      }
      .agy-shell .bg-sidebar .text-muted-foreground,
      .agy-shell .bg-sidebar .text-secondary-foreground {
        color: rgba(241, 245, 249, 0.92) !important;
      }
    `
			: "";

		const aiCardCss = mainTheme.aiCardBg
			? `
      /* Translucent reading card for AI responses (zero live backdrop-filter for max 120fps scroll) */
      .agy-shell [data-testid="agent-response"] {
        background: ${mainTheme.aiCardBg} !important;
        backdrop-filter: none !important;
        border: 1px solid ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.1)"} !important;
        border-radius: 14px !important;
        padding: 12px 16px !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28) !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-main-content-body="true"] h1,
      .agy-shell [data-main-content-body="true"] h2 {
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85);
      }
    `
			: "";

		const useUnifiedGlass = Boolean(
			st.wpEnabled && wpUrl && mainTheme.unifiedGlass,
		);
		if (useUnifiedGlass && typeof syncShellMetrics === "function") {
			syncShellMetrics();
		}
		if (useUnifiedGlass) {
			syncPrebakedGlass(
				wpUrl,
				overlayRgb,
				overlayAlpha,
				mainTheme.headerBg || "",
				mainTheme.headerBlur || "3px",
			);
		} else {
			syncPrebakedGlass(null);
		}

		const sidePanelCss = st.wpEnabled
			? `
      body:not([data-has-browser-hole="true"]) .agy-shell [data-side-panel-body="true"]:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) {
        background: ${mainTheme.aiCardBg || `rgba(${overlayRgb}, 0.72)`} !important;
        backdrop-filter: none !important;
        border-left: 1px solid ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.14)"} !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04) !important;
      }
      body:not([data-has-browser-hole="true"]) .agy-shell [data-side-panel-body="true"]:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) pre {
        background: rgba(${overlayRgb}, 0.56) !important;
        border: 1px solid ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.14)"} !important;
        border-radius: 10px !important;
      }
      .agy-shell [data-side-panel-body="true"] :is(h1, h2, h3, h4) {
        text-shadow: 0 1px 6px rgba(0, 0, 0, 0.85);
      }
      /* Keep muted/secondary text & placeholders readable over frosted dark surfaces and wallpapers */
      body.dark .agy-shell,
      body.dark-theme .agy-shell,
      body.theme-dark .agy-shell {
        --muted: rgba(255, 255, 255, 0.09);
        --color-muted: rgba(255, 255, 255, 0.09);
        --muted-foreground: #cbd5e1;
        --color-muted-foreground: #cbd5e1;
        --secondary-foreground: #e2e8f0;
        --color-secondary-foreground: #e2e8f0;
        --placeholder: rgba(203, 213, 225, 0.72);
        --border: rgba(255, 255, 255, 0.13);
        --color-border: rgba(255, 255, 255, 0.13);
      }
      /* Frosted dark backdrop for Customizations/Plugins, Bundles, Automations, and Feeds sub-views */
      .agy-shell [data-main-content-body="true"] > div.flex-1.min-h-0 > .bg-background:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))),
      .agy-shell [data-main-content-body="true"] .bg-background:has([data-testid="customizations-marketplace"]),
      .agy-shell [data-main-content-body="true"] .bg-background:has([data-testid="plugins-tabs"]),
      .agy-shell [data-testid="plugin-detail"],
      .agy-shell [data-testid="bundles-page"],
      .agy-shell [data-testid="bundle-detail"],
      .agy-shell [data-testid="sidecars-view"],
      .agy-shell [data-testid="feeds-view"],
      .agy-shell div:has(> div > [data-testid="automation-detail-page"]) {
        background: linear-gradient(180deg, rgba(${overlayRgb}, 0.84) 0%, rgba(${overlayRgb}, 0.90) 100%) !important;
        background-color: rgba(${overlayRgb}, 0.86) !important;
      }
      /* Opaque sticky headers prevent scrolled cards or diffs from bleeding behind header text */
      .agy-shell [data-main-content-body="true"] .sticky.top-0.bg-background,
      .agy-shell [data-side-panel-body="true"] .sticky.top-0.bg-background {
        background: rgb(${overlayRgb}) !important;
        background-color: rgb(${overlayRgb}) !important;
        border-bottom: 1px solid ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.14)"} !important;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.52) !important;
      }
      /* Crisp frosted cards, search fields, and tab pills on sub-views & Home suggestions */
      .agy-shell [data-testid="customization-card"],
      .agy-shell [data-testid^="bundle-card-"],
      .agy-shell [data-testid="suggested-actions-section"] {
        background: rgba(${overlayRgb}, 0.64) !important;
        border: 1px solid ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.10)"} !important;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.28) !important;
      }
      .agy-shell [data-testid="suggested-actions-section"] {
        border-radius: 12px !important;
        padding: 4px !important;
      }
      .agy-shell [data-testid="customization-card"]:hover,
      .agy-shell [data-testid^="bundle-card-"]:hover {
        background: rgba(${overlayRgb}, 0.84) !important;
        border-color: ${mainTheme.borderColor || "rgba(255, 255, 255, 0.22)"} !important;
      }
      .agy-shell .agy-field.bg-muted {
        background: rgba(${overlayRgb}, 0.74) !important;
        border-color: ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.16)"} !important;
      }
      .agy-shell [data-testid="plugins-tabs"] {
        background: rgba(${overlayRgb}, 0.68) !important;
        border-color: ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.14)"} !important;
      }
      .agy-shell [data-testid="featured-carousel"] .agy-spotlight-card {
        background: rgba(${overlayRgb}, 0.90) !important;
        border-color: ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.16)"} !important;
      }
      .agy-shell #agy-subview-exit-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        height: 32px !important;
        padding: 0 12px !important;
        border-radius: 8px !important;
        border: 1px solid ${mainTheme.aiCardBorder || "rgba(255, 255, 255, 0.16)"} !important;
        background: rgba(${overlayRgb}, 0.78) !important;
        color: #f8fafc !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        line-height: 1 !important;
        cursor: pointer !important;
        white-space: nowrap !important;
        user-select: none !important;
        backdrop-filter: none !important;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35) !important;
        transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease !important;
      }
      .agy-shell #agy-subview-exit-btn:hover {
        background: rgba(239, 68, 68, 0.24) !important;
        border-color: rgba(248, 113, 113, 0.62) !important;
        color: #ffffff !important;
      }
      .agy-shell #agy-subview-exit-btn.agy-subview-exit-floating {
        position: absolute !important;
        top: 16px !important;
        right: 20px !important;
        z-index: 30 !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.48) !important;
      }
      .agy-shell [data-testid="customizations-marketplace"] h2,
      .agy-shell [data-testid="plugin-detail"] h1,
      .agy-shell [data-testid="plugin-detail"] h2,
      .agy-shell [data-testid="bundles-page"] h1,
      .agy-shell [data-testid="sidecars-view"] h1,
      .agy-shell [data-testid="feeds-view"] h1 {
        text-shadow: 0 1px 8px rgba(0, 0, 0, 0.75);
      }
    `
			: "";

		const headerCss = mainTheme.headerBg
			? `
      ${
				useUnifiedGlass
					? `
      .agy-shell {
        position: relative !important;
      }
      .agy-shell > div:not(#agy-live-stage):not(#agy-sketch-veil):not(#agy-hero-greeting):first-of-type {
        position: relative !important;
        z-index: 3 !important;
      }
      .agy-shell > div:not(#agy-live-stage):not(#agy-sketch-veil):not(#agy-hero-greeting) {
        position: relative !important;
        z-index: 2 !important;
      }
      .agy-shell::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background-color: ${mainTheme.headerBg};
        background-image: var(--agy-l-glass-bg, none);
        background-size: cover;
        background-position: ${bgPosition};
        background-repeat: no-repeat;
        backdrop-filter: none !important;
        will-change: transform;
        clip-path: polygon(
          0 0,
          100% 0,
          100% var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) 100%,
          0 100%
        );
      }
      .agy-shell [class*="@container/titlebar"] {
        background: transparent !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${mainTheme.headerBorder || "rgba(192, 132, 252, 0.14)"} !important;
      }
      [data-split-panes] .agy-sheet[data-sheet-inset] [data-tiling-pane]:not([data-tiling-pane="top"]) [class*="@container/titlebar"] {
        background: ${mainTheme.headerBg} !important;
        backdrop-filter: none !important;
      }
      `
					: `
      .agy-shell [class*="@container/titlebar"] {
        background: ${mainTheme.headerBg} !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${mainTheme.headerBorder || "rgba(192, 132, 252, 0.15)"} !important;
      }
      `
			}
      .agy-shell [class*="@container/titlebar"] [data-testid="breadcrumb-segment"],
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] button,
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] span {
        color: rgba(248, 250, 252, 0.96) !important;
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95), 0 0 8px rgba(0, 0, 0, 0.72);
      }
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] button.border {
        background: rgba(6, 11, 24, 0.36) !important;
        border-color: rgba(255, 255, 255, 0.16) !important;
      }
      .agy-shell [data-testid="title-menu-bar-item"] {
        color: rgba(241, 245, 249, 0.92) !important;
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.92);
      }
      .agy-shell .agy-inset-shell > div.absolute.left-0.top-0 button:not([disabled]),
      .agy-shell .agy-inset-shell > div.absolute.right-0.top-0 button:not([disabled]) {
        color: rgba(248, 250, 252, 0.96) !important;
        filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.85));
      }
      .agy-shell .agy-inset-shell > div.absolute.left-0.top-0 > div > div:has([data-testid="sidebar-toggle"]) {
        background: rgba(12, 10, 20, 0.46) !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        border-radius: 9999px !important;
        padding: 1px 6px !important;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.36) !important;
      }
    `
			: "";

		const sidebarOuterCss = useUnifiedGlass
			? `
      .agy-shell aside,
      .agy-shell [data-sidebar="true"],
      .agy-shell .bg-sidebar {
        background: transparent !important;
        backdrop-filter: none !important;
      }
    `
			: `
      .agy-shell aside,
      .agy-shell [data-sidebar="true"],
      .agy-shell .bg-sidebar {
        background: ${sidebarBg} !important;
        backdrop-filter: none !important;
      }
    `;

		styleEl.textContent = `
      ${wpCss}
      ${sidebarOuterCss}
      .agy-shell .bg-sidebar .bg-sidebar,
      .agy-shell [data-sidebar="true"] .bg-sidebar,
      .agy-shell .bg-sidebar [class*="group/headerbtn"],
      .agy-shell .bg-sidebar [class*="group/section-header"],
      .agy-shell .bg-sidebar .bg-background:not(input):not(textarea):not(select):not(.agy-dialog):not(.agy-sidebar-raised):not([data-testid="conversation-row-sidebar"]),
      .agy-shell [data-sidebar-scroll-container="true"] .bg-background:not(input):not(textarea):not(select):not(.agy-dialog):not(.agy-sidebar-raised):not([data-testid="conversation-row-sidebar"]) {
        background: transparent !important;
        backdrop-filter: none !important;
      }
      .agy-shell .bg-sidebar .agy-sidebar-raised.bg-background {
        background: rgba(${overlayRgb}, 0.48) !important;
        background-color: rgba(${overlayRgb}, 0.48) !important;
      }
      .agy-shell .bg-sidebar .agy-sidebar-raised.bg-background:hover {
        background: ${sidebarHoverBg} !important;
        background-color: ${sidebarHoverBg} !important;
      }
      .agy-shell .bg-sidebar [data-testid="conversation-row-sidebar"].bg-background {
        background: ${sidebarHoverBg} !important;
        background-color: ${sidebarHoverBg} !important;
      }
      .agy-shell .bg-sidebar .agy-scrolled > .w-full.relative > .bg-sidebar[style*="position: sticky"] {
        opacity: 0 !important;
        pointer-events: none !important;
        transition: opacity 0.14s ease !important;
      }
      .agy-shell .bg-sidebar [class*="group/headerbtn"]:hover,
      .agy-shell .bg-sidebar a:hover,
      .agy-shell .bg-sidebar #agy-custom-theme-sidebar-btn:hover {
        background: ${sidebarHoverBg} !important;
      }
      ${sidebarEnhanceCss}
      ${aiCardCss}
      ${sidePanelCss}
      ${headerCss}

      .agy-button-custom.border.border-border {
        ${
					mainTheme.auroraBorder
						? `
        background-color: transparent !important;
        background-image: linear-gradient(${btnBg}, ${btnBg}), ${mainTheme.frameBg} !important;
        background-origin: border-box !important;
        background-clip: padding-box, border-box !important;
        border: 2px solid transparent !important;
        box-shadow: 0 0 14px ${mainTheme.glow}, 0 0 26px ${mainTheme.secondaryGlow || mainTheme.glow}, 0 2px 10px rgba(0, 0, 0, 0.38) !important;
        transition: box-shadow 0.16s ease, filter 0.16s ease !important;
        `
						: `
        background: ${btnBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3) !important;
        `
				}
      }

      ${
				mainTheme.auroraBorder
					? `
      .agy-button-custom.border.border-border:hover {
        filter: brightness(1.12);
        box-shadow: 0 0 18px ${mainTheme.glow}, 0 0 32px ${mainTheme.secondaryGlow || mainTheme.glow}, 0 4px 14px rgba(0, 0, 0, 0.45) !important;
      }
      `
					: ""
			}

      .agy-user-bubble-frame {
        background: ${bubbleTheme.frameBg} !important;
        border-radius: ${bubbleTheme.isScroll ? "6px" : "14px"} !important;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45), 0 0 ${bubbleTheme.auroraBorder ? "16px" : "12px"} ${bubbleTheme.glow}${bubbleTheme.auroraBorder ? `, 0 0 26px ${bubbleTheme.secondaryGlow || bubbleTheme.glow}` : ""} !important;
        position: relative !important;
        overflow: visible !important;
        padding: ${bubbleTheme.auroraBorder ? "2px" : "1.2px"} !important;
      }

      .agy-user-bubble-frame::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: ${bubbleTheme.isOrnament ? "16px" : "14px"};
        height: ${bubbleTheme.isOrnament ? "16px" : "14px"};
        background-image: url("${cornerFiligreeUrl}");
        background-size: contain;
        background-repeat: no-repeat;
        pointer-events: none;
        opacity: ${bubbleTheme.isOrnament ? "0.85" : "0.65"};
      }

      .agy-user-bubble {
        background: ${bubbleTheme.bg} !important;
        border-radius: ${bubbleTheme.isScroll ? "5px" : "13px"} !important;
        padding: 8px 16px !important;
        color: ${bubbleTheme.textColor} !important;
        border: ${innerBubbleBorder} !important;
        overflow: visible !important;
        font-weight: 450 !important;
      }

      .agy-user-bubble * {
        color: ${bubbleTheme.textColor} !important;
      }

      .surface-composer {
        background: ${inputOuterBorder} !important;
        border-radius: 16px !important;
        padding: ${bubbleTheme.auroraBorder ? "2.2px" : "1.5px"} !important;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.52), 0 0 ${bubbleTheme.auroraBorder ? "18px" : "16px"} ${bubbleTheme.glow}${bubbleTheme.auroraBorder ? `, 0 0 34px ${bubbleTheme.secondaryGlow || bubbleTheme.glow}` : ""} !important;
        position: relative !important;
      }

      .surface-composer-card {
        background: ${inputCardBg} !important;
        backdrop-filter: none !important;
        border-radius: ${bubbleTheme.auroraBorder ? "14px" : "14.5px"} !important;
        border: ${bubbleTheme.auroraBorder ? "1px solid rgba(255, 255, 255, 0.14)" : bubbleTheme.innerBorder || "1px solid rgba(255, 255, 255, 0.07)"} !important;
      }

      .agy-overlay[role="menu"],
      .agy-overlay[role="listbox"],
      .agy-overlay.surface-glass {
        ${
					mainTheme.auroraBorder
						? `
        background-color: transparent !important;
        background-image: linear-gradient(155deg, rgba(14, 12, 26, 0.95) 0%, rgba(9, 9, 18, 0.97) 100%), ${mainTheme.frameBg} !important;
        background-origin: border-box !important;
        background-clip: padding-box, border-box !important;
        border: 2px solid transparent !important;
        border-radius: 14px !important;
        padding: 6px !important;
        backdrop-filter: none !important;
        box-shadow: 0 14px 38px rgba(0, 0, 0, 0.72), 0 0 18px ${mainTheme.glow}, 0 0 34px ${mainTheme.secondaryGlow || mainTheme.glow} !important;
        `
						: `
        background: rgba(${overlayRgb}, 0.95) !important;
        border: 1px solid ${mainTheme.borderColor} !important;
        border-radius: 12px !important;
        backdrop-filter: none !important;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.68), 0 0 16px ${mainTheme.glow} !important;
        `
				}
      }

      .agy-overlay[role="menu"] .overflow-y-auto,
      .agy-overlay[role="listbox"] .overflow-y-auto {
        backdrop-filter: none !important;
      }

      .agy-overlay[role="menu"] .text-muted-foreground.font-medium {
        color: ${mainTheme.primary} !important;
        font-weight: 600 !important;
        letter-spacing: 0.03em;
      }

      .agy-overlay .agy-overlay-item {
        border-radius: 8px !important;
        padding: 4.5px 8px !important;
        transition: background 0.12s ease, box-shadow 0.12s ease, color 0.12s ease !important;
      }

      .agy-overlay .agy-overlay-item.text-foreground {
        background: ${mainTheme.auroraBorder ? "rgba(34, 211, 238, 0.11)" : "rgba(255, 255, 255, 0.07)"} !important;
        box-shadow: inset 0 0 0 1px ${mainTheme.auroraBorder ? "rgba(251, 191, 36, 0.34)" : mainTheme.borderColor} !important;
      }

      .agy-overlay .agy-overlay-item[data-highlighted],
      .agy-overlay .agy-overlay-item:hover,
      .agy-overlay .agy-overlay-item:focus-visible {
        background: ${mainTheme.auroraBorder ? "linear-gradient(90deg, rgba(34, 211, 238, 0.24) 0%, rgba(192, 132, 252, 0.22) 60%, rgba(244, 114, 182, 0.15) 100%)" : sidebarHoverBg} !important;
        color: #ffffff !important;
        box-shadow: inset 0 0 0 1px ${mainTheme.auroraBorder ? "rgba(34, 211, 238, 0.48)" : mainTheme.borderColor}, 0 0 12px ${mainTheme.glow} !important;
      }

      .agy-overlay .agy-overlay-item .bg-secondary.rounded-full {
        background: ${mainTheme.auroraBorder ? "rgba(34, 211, 238, 0.14)" : "rgba(255, 255, 255, 0.09)"} !important;
        border: 1px solid ${mainTheme.auroraBorder ? "rgba(34, 211, 238, 0.32)" : mainTheme.borderColor} !important;
        color: #e0f2fe !important;
        opacity: 1 !important;
      }

      .agy-overlay [role="separator"] {
        background: ${mainTheme.auroraBorder ? "linear-gradient(90deg, transparent 0%, rgba(34, 211, 238, 0.5) 25%, rgba(232, 121, 249, 0.5) 75%, transparent 100%)" : mainTheme.borderColor} !important;
        height: 1px !important;
        margin: 5px 2px !important;
      }

      .agy-overlay .agy-overlay-item span.rounded-full.border {
        ${
					mainTheme.auroraBorder
						? `
        background-color: transparent !important;
        background-image: linear-gradient(rgba(16, 12, 28, 0.94), rgba(16, 12, 28, 0.94)), ${mainTheme.frameBg} !important;
        background-origin: border-box !important;
        background-clip: padding-box, border-box !important;
        border: 1.5px solid transparent !important;
        color: #f8fafc !important;
        font-weight: 600 !important;
        padding: 2px 10px !important;
        box-shadow: 0 0 10px ${mainTheme.secondaryGlow || mainTheme.glow} !important;
        `
						: `
        border-color: ${mainTheme.borderColor} !important;
        background: rgba(255, 255, 255, 0.06) !important;
        `
				}
      }

      .surface-composer [data-testid="project-selector-trigger"],
      .surface-composer [data-testid="branch-pill-trigger"],
      .surface-composer [aria-label="Select Environment"],
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"] {
        background: rgba(8, 10, 24, 0.80) !important;
        color: #f8fafc !important;
        border: 1px solid rgba(255, 255, 255, 0.16) !important;
        border-radius: 9999px !important;
        font-weight: 500 !important;
        box-shadow: 0 1px 6px rgba(0, 0, 0, 0.35) !important;
        margin: 1px 2px !important;
        transition: background-color 0.15s ease, border-color 0.15s ease !important;
      }
      .surface-composer [data-testid="branch-pill-trigger"],
      .surface-composer [aria-label="Select Environment"],
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button:not([data-testid="project-selector-trigger"]),
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"]:not([data-testid="project-selector-trigger"]) {
        padding-left: 8px !important;
        padding-right: 7px !important;
        gap: 4px !important;
      }
      .surface-composer [data-testid="project-selector-trigger"]:hover,
      .surface-composer [data-testid="branch-pill-trigger"]:hover,
      .surface-composer [aria-label="Select Environment"]:hover,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button:hover,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"]:hover {
        background: rgba(16, 18, 42, 0.94) !important;
        border-color: ${mainTheme.borderColor} !important;
        color: #ffffff !important;
      }
      .surface-composer [data-testid="project-selector-trigger"] *,
      .surface-composer [data-testid="branch-pill-trigger"] *,
      .surface-composer [aria-label="Select Environment"] *,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button *,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"] * {
        color: #f8fafc !important;
      }
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] .ml-auto > * {
        background: rgba(8, 10, 24, 0.74) !important;
        color: #f8fafc !important;
        border-radius: 9999px !important;
        padding: 2px 8px !important;
      }

      ${bubbleStickerCss}
      ${inputStickerCss}
      ${aiStickerCss}
      ${workingStickerCss}

      @keyframes agyShinHop {
        0% { transform: translateY(0) scale(1) rotate(0deg); }
        35% { transform: translateY(-8px) scale(1.07) rotate(-4deg); }
        70% { transform: translateY(1px) scale(0.98) rotate(2deg); }
        100% { transform: translateY(0) scale(1) rotate(0deg); }
      }
      @keyframes agySpeechPop {
        0% { opacity: 0; transform: translateY(6px) scale(0.92); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes agyDuoFloat {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-2.5px); }
      }
      @keyframes agyDuoPanic {
        0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
        25% { transform: translate3d(-1.5px, -2px, 0) rotate(-1.5deg); }
        50% { transform: translate3d(1.5px, 0.5px, 0) rotate(1.5deg); }
        75% { transform: translate3d(-1px, -3px, 0) rotate(-1deg); }
      }
      @keyframes agyDuoShinSnap {
        0% { transform: translate3d(0, 0, 0) rotate(0deg); }
        22% { transform: translate3d(4px, -2px, 0) rotate(5deg); }
        42% { transform: translate3d(-6px, -3px, 0) rotate(-6deg); }
        75% { transform: translate3d(-1px, 0px, 0) rotate(-1deg); }
        100% { transform: translate3d(0, 0, 0) rotate(0deg); }
      }
      #agy-composer-duo {
        position: absolute;
        left: 0;
        right: 0;
        bottom: calc(100% + 1px);
        height: 132px;
        pointer-events: none;
        z-index: 38;
        overflow: visible;
      }
      #agy-duo-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 4;
      }
      #agy-duo-left,
      #agy-duo-right {
        position: absolute;
        bottom: 0;
        padding: 0;
        margin: 0;
        background: transparent;
        border: none;
        cursor: pointer;
        pointer-events: auto;
        z-index: 3;
        outline: none;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        transform-origin: bottom center;
        will-change: transform;
      }
      #agy-duo-left {
        left: 14px;
        width: 68px;
        height: 86px;
      }
      #agy-duo-right {
        right: 14px;
        width: 90px;
        height: 94px;
      }
      .agy-duo-sprite {
        width: 100%;
        height: 100%;
        background-size: contain;
        background-repeat: no-repeat;
        pointer-events: none;
        filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.78)) drop-shadow(0 0 2px rgba(255, 255, 255, 0.22));
      }
      #agy-duo-left .agy-duo-sprite {
        background-position: bottom center;
        background-image: url("${MASCOT_SPRITES.agy_idle || ""}");
        animation: agyDuoFloat 2.6s ease-in-out infinite;
      }
      #agy-duo-right .agy-duo-sprite {
        background-position: bottom right;
        background-image: url("${MASCOT_SPRITES.shin_idle || ""}");
        animation: agyDuoFloat 3.1s ease-in-out infinite 0.4s;
      }
      #agy-composer-duo[data-state="active"] #agy-duo-left .agy-duo-sprite,
      #agy-composer-duo.agy-duo-whipping #agy-duo-left .agy-duo-sprite {
        background-image: url("${MASCOT_SPRITES.agy_panic || MASCOT_SPRITES.agy_idle || ""}");
        animation: agyDuoPanic 0.34s linear infinite;
      }
      #agy-composer-duo.agy-duo-whipping #agy-duo-right .agy-duo-sprite {
        background-image: url("${MASCOT_SPRITES.shin_crack || MASCOT_SPRITES.shin_idle || ""}");
        animation: agyDuoShinSnap 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      #agy-composer-duo.agy-duo-impact #agy-duo-left {
        transform: translate3d(-8px, -3px, 0) scaleX(0.91) scaleY(1.06) rotate(-11deg);
        transition: transform 0.06s cubic-bezier(0.2, 0.9, 0.3, 1);
      }
      #agy-duo-left.agy-duo-hop {
        animation: agyShinHop 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #agy-duo-right.agy-duo-hop {
        animation: agyShinHop 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .agy-duo-speech {
        position: absolute;
        bottom: calc(100% + 6px);
        width: max-content;
        max-width: 220px;
        padding: 6px 12px;
        border-radius: 12px;
        background: rgba(11, 15, 28, 0.94);
        border: 1.2px solid rgba(56, 189, 248, 0.56);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.65), 0 0 14px rgba(34, 211, 238, 0.25);
        color: #f8fafc;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.35;
        white-space: nowrap;
        pointer-events: auto;
        cursor: pointer;
        z-index: 44;
        display: none;
      }
      #agy-duo-right-speech {
        right: 2px;
      }
      #agy-duo-left-speech {
        left: 2px;
        white-space: normal;
        max-width: 230px;
      }
      .agy-duo-speech::after {
        content: "";
        position: absolute;
        bottom: -6px;
        width: 9px;
        height: 9px;
        background: rgba(11, 15, 28, 0.94);
        border-right: 1.2px solid rgba(56, 189, 248, 0.56);
        border-bottom: 1.2px solid rgba(56, 189, 248, 0.56);
        transform: rotate(45deg);
      }
      #agy-duo-right-speech::after { right: 24px; }
      #agy-duo-left-speech::after { left: 22px; }
      .agy-duo-speech.agy-speech-open {
        display: block;
        animation: agySpeechPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .surface-composer.agy-mascot-pop::before {
        animation: agyShinHop 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #agy-composer-mascot-hit,
      .agy-composer-mascot-hit {
        position: absolute;
        top: ${mascotCfg.compTop}px;
        right: ${mascotCfg.compRight}px;
        width: ${mascotCfg.compW}px;
        height: ${mascotCfg.compH}px;
        background: transparent;
        border: none;
        padding: 0;
        margin: 0;
        cursor: pointer;
        z-index: 36;
        outline: none;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }
      #agy-composer-speech,
      .agy-composer-speech {
        position: absolute;
        bottom: calc(100% + 10px);
        right: -2px;
        width: max-content;
        max-width: 268px;
        padding: 8px 13px;
        border-radius: 14px;
        background: ${mainTheme.modalBg || "rgba(11, 12, 26, 0.96)"};
        border: 1.2px solid ${mainTheme.borderColor || "rgba(192, 132, 252, 0.45)"};
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.65), 0 0 16px ${mainTheme.glow || "rgba(192, 132, 252, 0.28)"};
        color: #f8fafc;
        font-size: 12.5px;
        font-weight: 500;
        line-height: 1.4;
        text-align: left;
        white-space: normal;
        pointer-events: auto;
        cursor: pointer;
        z-index: 42;
        display: none;
      }
      #agy-composer-speech.agy-speech-open,
      .agy-composer-speech.agy-speech-open {
        display: block;
        animation: agySpeechPop 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      #agy-composer-speech::after,
      .agy-composer-speech::after {
        content: "";
        position: absolute;
        right: 26px;
        bottom: -6px;
        width: 10px;
        height: 10px;
        background: ${mainTheme.modalBg || "rgba(11, 12, 26, 0.96)"};
        border-right: 1.2px solid ${mainTheme.borderColor || "rgba(192, 132, 252, 0.45)"};
        border-bottom: 1.2px solid ${mainTheme.borderColor || "rgba(192, 132, 252, 0.45)"};
        transform: rotate(45deg);
      }
      ${
				mascotCfg.centerUrl && st.inputStyle !== "minimal" && !isDuoWhipActive
					? `
      .surface-composer {
        margin-top: ${Math.max(46, Math.abs(mascotCfg.centerTop) - 6)}px !important;
      }
      @keyframes agyNarutoPatrol {
        0% { transform: translate3d(0%, 0, 0); }
        50% { transform: translate3d(100%, 0, 0); }
        100% { transform: translate3d(0%, 0, 0); }
      }
      @keyframes agyNarutoStep {
        from { transform: translate3d(0px, 0, 0); }
        to { transform: translate3d(-${mascotCfg.centerW * mascotCfg.centerFrames}px, 0, 0); }
      }
      @keyframes agyNarutoFlip {
        0%, 49.99% { transform: scaleX(1); }
        50%, 100% { transform: scaleX(-1); }
      }
      .agy-composer-center-patrol {
        position: absolute;
        top: ${mascotCfg.centerTop}px;
        ${
					mascotCfg.centerWalk
						? `left: 34px; right: 128px; min-width: ${mascotCfg.centerW}px;`
						: `left: 38%; width: ${mascotCfg.centerW}px; transform: translateX(-50%);`
				}
        height: ${mascotCfg.centerH}px;
        contain: layout style;
        pointer-events: none;
        z-index: 35;
      }
      .agy-composer-walker-mover {
        position: relative;
        height: 100%;
        pointer-events: none;
        ${
					mascotCfg.centerWalk
						? `width: calc(100% - ${mascotCfg.centerW}px); min-width: 1px; will-change: transform; animation: agyNarutoPatrol 14s linear infinite;`
						: "width: 100%;"
				}
      }
      .agy-composer-center-mascot {
        position: relative;
        width: ${mascotCfg.centerW}px;
        height: ${mascotCfg.centerH}px;
        background-color: transparent;
        ${
					mascotCfg.centerWalk
						? ""
						: `background-image: url("${mascotCfg.centerUrl}"); background-size: contain; background-position: bottom center; background-repeat: no-repeat; filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.72));`
				}
        border: none;
        padding: 0;
        margin: 0;
        cursor: pointer;
        pointer-events: auto;
        outline: none;
        transition: transform 0.16s ease;
      }
      .agy-naruto-viewport {
        display: block;
        width: ${mascotCfg.centerW}px;
        height: ${mascotCfg.centerH}px;
        overflow: hidden;
        contain: strict;
        transform-origin: 50% 100%;
        will-change: transform;
        animation: agyNarutoFlip 14s linear infinite;
      }
      .agy-naruto-sprite {
        display: block;
        width: ${mascotCfg.centerW * mascotCfg.centerFrames}px;
        height: ${mascotCfg.centerH}px;
        background-image: url("${mascotCfg.centerUrl}");
        background-size: 100% 100%;
        background-position: 0px 0px;
        background-repeat: no-repeat;
        will-change: transform;
        animation: agyNarutoStep 0.68s steps(${mascotCfg.centerFrames}, end) infinite;
      }
      .agy-composer-center-mascot:hover {
        transform: translateY(-3px);
      }
      .agy-composer-center-patrol:has(.agy-composer-center-mascot:hover) .agy-composer-walker-mover,
      .agy-composer-center-patrol:has(.agy-composer-center-mascot:hover) .agy-naruto-viewport,
      .agy-composer-center-patrol:has(.agy-composer-center-mascot:hover) .agy-naruto-sprite,
      .agy-composer-center-patrol:has(.agy-composer-center-speech.agy-speech-open) .agy-composer-walker-mover,
      .agy-composer-center-patrol:has(.agy-composer-center-speech.agy-speech-open) .agy-naruto-viewport,
      .agy-composer-center-patrol:has(.agy-composer-center-speech.agy-speech-open) .agy-naruto-sprite,
      body.agy-win-hidden .agy-composer-walker-mover,
      body.agy-win-hidden .agy-naruto-viewport,
      body.agy-win-hidden .agy-naruto-sprite {
        animation-play-state: paused !important;
      }
      .agy-composer-center-speech {
        position: absolute;
        bottom: calc(100% + 8px);
        left: 50%;
        transform: translateX(-50%);
        width: max-content;
        max-width: 260px;
        padding: 7px 12px;
        border-radius: 12px;
        background: ${mainTheme.modalBg || "rgba(12, 9, 9, 0.96)"};
        border: 1.2px solid ${mainTheme.borderColor || "rgba(249, 115, 22, 0.5)"};
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.65);
        color: #fffbeb;
        font-size: 12px;
        line-height: 1.38;
        white-space: normal;
        display: none;
        pointer-events: none;
        z-index: 44;
      }
      .agy-composer-center-speech.agy-speech-open {
        display: block;
      }
      @media (max-width: 560px) {
        .agy-composer-center-patrol {
          left: ${mascotCfg.centerWalk ? "14px" : "38%"};
          right: ${mascotCfg.centerWalk ? "92px" : "auto"};
        }
      }
      `
					: ""
			}

      @media (max-width: 640px) {
        .agy-user-bubble-frame::before {
          transform: scale(0.78);
          transform-origin: ${bubbleAlignOrigin};
        }
        .surface-composer::before,
        #agy-composer-mascot-hit,
        .agy-composer-mascot-hit {
          transform: scale(0.78);
          transform-origin: bottom right;
        }
        .agy-shell [data-testid="agent-response"]::before,
        .agy-shell [data-testid="agent-loading"]::before {
          transform: scale(0.78);
          transform-origin: bottom left;
        }
        #agy-duo-left {
          transform: scale(0.8);
          transform-origin: bottom left;
        }
        #agy-duo-right {
          transform: scale(0.8);
          transform-origin: bottom right;
        }
      }

      .settings-modal-container {
        background: ${modalBg} !important;
        border: 1px solid ${mainTheme.borderColor} !important;
        box-shadow: 0 12px 48px rgba(0, 0, 0, 0.75), 0 0 24px ${mainTheme.glow} !important;
        backdrop-filter: none !important;
      }

      #agy-custom-theme-modal-dialog {
        background: ${modalBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.9), 0 0 32px ${mainTheme.glow} !important;
      }
      #agy-custom-theme-modal-header {
        background: ${mainTheme.modalHeaderBg || "rgba(18, 18, 40, 0.90)"} !important;
      }
      #agy-custom-theme-badge {
        color: ${mainTheme.primary} !important;
        border-color: ${mainTheme.borderColor} !important;
        background: ${mainTheme.glow} !important;
      }
      #agy-custom-theme-sidebar-btn svg {
        color: ${mainTheme.primary} !important;
      }

      ${
				bubbleTheme.garlandBorder || mainTheme.garlandBorder
					? `
      #agy-composer-garland,
      .agy-composer-garland {
        position: absolute;
        inset: -14px -11px -7px -11px;
        pointer-events: none;
        z-index: 28;
        overflow: visible;
      }
      .agy-garland-top-vine {
        position: absolute;
        left: 22px;
        right: 22px;
        top: 2px;
        height: 28px;
        background-image: url("${bubbleTheme.garlandTop || ""}");
        background-size: 160px 28px;
        background-repeat: repeat-x;
        background-position: left top;
      }
      .agy-garland-side-left,
      .agy-garland-side-right {
        position: absolute;
        top: 26px;
        bottom: 6px;
        width: 24px;
        background-image: url("${bubbleTheme.garlandSide || ""}");
        background-size: 24px 86px;
        background-repeat: repeat-y;
        background-position: center top;
      }
      .agy-garland-side-left { left: -2px; }
      .agy-garland-side-right { right: -2px; transform: scaleX(-1); }
      .agy-garland-left-corner {
        position: absolute;
        left: -6px;
        top: -10px;
        width: 48px;
        height: 48px;
        background-image: url("${bubbleTheme.garlandLeftCorner || ""}");
        background-size: contain;
        background-repeat: no-repeat;
        filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.65));
      }
      .agy-garland-center {
        position: absolute;
        left: 50%;
        top: -8px;
        width: 112px;
        height: 42px;
        transform: translateX(-50%);
        background-image: url("${bubbleTheme.garlandCenter || ""}");
        background-size: contain;
        background-repeat: no-repeat;
        filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.65));
      }
      .agy-garland-right-hat {
        position: absolute;
        right: 84px;
        top: -6px;
        width: 42px;
        height: 36px;
        background-image: url("${bubbleTheme.garlandRightHat || ""}");
        background-size: contain;
        background-repeat: no-repeat;
        filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.65));
      }
      `
					: ""
			}
    `;

		syncLiveStage(st);
		syncHeroGreeting();
		syncComposerMascotInteractive(st);
		syncComposerCenterMascot(st);
		syncComposerDuoMascot(st);
		syncComposerGarland(st);
		syncTitleBarOverlay(st);
		scheduleTitleBarSync(st);

		if (
			overrides.themeName &&
			overrides.themeName !== prevTheme &&
			st.irisEnabled
		) {
			triggerSketchIrisReveal(false);
		}
	}

	function syncTitleBarOverlay(stOverride) {
		const st = stOverride || getState();
		if (
			window.electronNative &&
			typeof window.electronNative.setTitleBarOverlay === "function"
		) {
			try {
				window.electronNative.setTitleBarOverlay({
					color: st.wpEnabled ? "#00000000" : "#111114",
					symbolColor: "#f8fafc",
				});
			} catch (e) {}
		}
	}

	function clearTitleBarTimers() {
		if (Array.isArray(window.__AGY_TBO_TIMERS__)) {
			window.__AGY_TBO_TIMERS__.forEach((id) => clearTimeout(id));
		}
		window.__AGY_TBO_TIMERS__ = [];
	}

	function scheduleTitleBarSync(stOverride) {
		clearTitleBarTimers();
		const st = stOverride || getState();
		syncTitleBarOverlay(st);
		[300, 900, 2000, 4000, 7000].forEach((ms) => {
			window.__AGY_TBO_TIMERS__.push(
				setTimeout(() => syncTitleBarOverlay(), ms),
			);
		});
	}

	function resolvePrimaryComposer() {
		const composers = Array.from(
			document.querySelectorAll(".surface-composer"),
		);
		if (composers.length <= 1) return composers[0] || null;
		const focused = composers.find((c) => {
			const pane = c.closest("[data-pane-id]");
			return pane && !pane.hasAttribute("data-pane-unfocused");
		});
		return focused || composers[0];
	}

	function isAntigravityAgentBusy() {
		const duoWrap = document.getElementById("agy-composer-duo");
		const composer =
			(duoWrap ? duoWrap.closest(".surface-composer") : null) ||
			resolvePrimaryComposer();
		if (
			composer &&
			composer.querySelector('[data-testid="input-cancel-button"]')
		) {
			return true;
		}
		const paneScope =
			(composer && composer.closest("[data-pane-id]")) ||
			document.querySelector('[data-main-content-body="true"]');
		if (paneScope && paneScope.querySelector('[data-testid="agent-loading"]')) {
			return true;
		}
		return false;
	}

	function stopDuoWhipLoop() {
		if (duoRafId) {
			cancelAnimationFrame(duoRafId);
			duoRafId = 0;
		}
		duoLastFrameTs = 0;
	}

	function drawDuoRestCord(ctx, cssW, cssH, nowMs) {
		const wrap = document.getElementById("agy-composer-duo");
		const canvas = document.getElementById("agy-duo-canvas");
		const rightEl = wrap ? wrap.querySelector("#agy-duo-right") : null;
		const cRect = canvas ? canvas.getBoundingClientRect() : null;
		const rRect = rightEl ? rightEl.getBoundingClientRect() : null;
		const imgW = rRect && rRect.height > 0 ? rRect.height * 0.7786 : 73;
		const tipX =
			rRect && cRect && cRect.width > 0
				? rRect.right - cRect.left - imgW + 2
				: cssW - 14 - 73 + 2;
		const tipY =
			rRect && cRect && cRect.height > 0
				? rRect.top - cRect.top + rRect.height * 0.843
				: 38 + 79;
		const sway = Math.sin(nowMs * 0.002) * 2.0;
		const slackLen = Math.min(210, Math.max(85, cssW * 0.3));
		const endX = tipX - slackLen;
		const rimY = cssH - 2;

		ctx.lineCap = "round";
		ctx.lineJoin = "round";
		ctx.shadowColor = "rgba(56, 189, 248, 0.68)";
		ctx.shadowBlur = 7;
		ctx.strokeStyle = "rgba(103, 232, 249, 0.85)";
		ctx.lineWidth = 2.8;
		ctx.beginPath();
		ctx.moveTo(tipX, tipY);
		ctx.bezierCurveTo(
			tipX - 24,
			rimY + 1,
			tipX - slackLen * 0.55,
			rimY - 1 + sway * 0.5,
			endX,
			rimY - 2 + sway * 0.4,
		);
		ctx.stroke();

		ctx.shadowBlur = 0;
		ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
		ctx.lineWidth = 1.4;
		ctx.stroke();
	}

	function spawnDuoTears(eyeLX, eyeRX, eyeY, pairs, speedScale = 1) {
		for (let i = 0; i < pairs; i++) {
			if (duoTearParticles.length >= 56) break;
			// Left eye sprays left-outward
			duoTearParticles.push({
				x: eyeLX + (Math.random() - 0.5) * 4,
				y: eyeY + (Math.random() - 0.5) * 3,
				vx: -(1.2 + Math.random() * 2.6) * speedScale,
				vy: -(1.4 + Math.random() * 2.4) * speedScale,
				r: 2.0 + Math.random() * 2.2,
				a: 0.95,
				bounced: false,
			});
			if (duoTearParticles.length >= 56) break;
			// Right eye sprays right-outward
			duoTearParticles.push({
				x: eyeRX + (Math.random() - 0.5) * 4,
				y: eyeY + (Math.random() - 0.5) * 3,
				vx: (1.2 + Math.random() * 2.6) * speedScale,
				vy: -(1.4 + Math.random() * 2.4) * speedScale,
				r: 2.0 + Math.random() * 2.2,
				a: 0.95,
				bounced: false,
			});
		}
	}

	function drawDuoWaterfallTears(ctx, cssW, cssH, nowMs, crying, impactHit) {
		const wrap = document.getElementById("agy-composer-duo");
		const canvas = document.getElementById("agy-duo-canvas");
		const leftEl = wrap ? wrap.querySelector("#agy-duo-left") : null;
		const cRect = canvas ? canvas.getBoundingClientRect() : null;
		const lRect = leftEl ? leftEl.getBoundingClientRect() : null;

		const lLeft =
			lRect && cRect && cRect.width > 0 ? lRect.left - cRect.left : 14;
		const lTop =
			lRect && cRect && cRect.height > 0 ? lRect.top - cRect.top : 46;
		const lW = lRect && lRect.width > 0 ? lRect.width : 68;
		const lH = lRect && lRect.height > 0 ? lRect.height : 86;
		const eyeLX = lLeft + lW * 0.36;
		const eyeRX = lLeft + lW * 0.69;
		const eyeY = lTop + lH * 0.43;
		const rimY = cssH - 2;

		if (crying) {
			const pulse = Math.sin(nowMs * 0.018) * 3.5;
			const boost = impactHit ? 1.35 : 1.0;

			// Twin anime waterfall tear arcs gushing sideways onto the composer border
			[
				{ sx: eyeLX, dir: -1, spread: 24 * boost + pulse },
				{ sx: eyeRX, dir: 1, spread: 24 * boost - pulse },
			].forEach((s) => {
				const ctrlX = s.sx + s.dir * s.spread * 0.65;
				const ctrlY = eyeY - 12 * boost;
				const landX = Math.max(4, Math.min(cssW - 4, s.sx + s.dir * s.spread));

				ctx.lineCap = "round";
				ctx.shadowColor = "rgba(56, 189, 248, 0.85)";
				ctx.shadowBlur = 8;
				ctx.strokeStyle = "rgba(125, 211, 252, 0.78)";
				ctx.lineWidth = impactHit ? 5.2 : 4.2;
				ctx.beginPath();
				ctx.moveTo(s.sx, eyeY);
				ctx.quadraticCurveTo(ctrlX, ctrlY, landX, rimY);
				ctx.stroke();

				ctx.shadowBlur = 0;
				ctx.strokeStyle = "rgba(240, 249, 255, 0.94)";
				ctx.lineWidth = 1.8;
				ctx.stroke();

				// Rim splash ripple where each waterfall hits the bar
				const splashW = 5 + ((nowMs * 0.04 + (s.dir > 0 ? 4 : 0)) % 7);
				ctx.strokeStyle = "rgba(186, 230, 253, 0.72)";
				ctx.lineWidth = 1.4;
				ctx.beginPath();
				ctx.ellipse(landX, rimY - 1, splashW, 2.2, 0, Math.PI, Math.PI * 2);
				ctx.stroke();
			});

			// Continuous flying teardrops while crying + massive burst on whip slap
			if (impactHit && !duoCryBurstFired) {
				duoCryBurstFired = true;
				spawnDuoTears(eyeLX, eyeRX, eyeY, 10, 1.55);
			} else if (Math.random() < 0.78) {
				spawnDuoTears(eyeLX, eyeRX, eyeY, 1, 1.0);
			}
		}

		// Simulate & render flying teardrop droplets
		if (duoTearParticles.length > 0) {
			const next = [];
			for (let i = 0; i < duoTearParticles.length; i++) {
				const pt = duoTearParticles[i];
				pt.vy += 0.34;
				pt.x += pt.vx;
				pt.y += pt.vy;
				if (pt.y >= rimY - 1) {
					if (!pt.bounced && Math.abs(pt.vy) > 1.8) {
						pt.y = rimY - 1.5;
						pt.vy = -Math.abs(pt.vy) * 0.36;
						pt.vx *= 0.8;
						pt.bounced = true;
					} else {
						pt.y = rimY - 1;
						pt.vy = 0;
						pt.vx *= 0.85;
						pt.a -= 0.14;
					}
				} else {
					pt.a -= 0.022;
				}
				if (pt.a <= 0.04 || pt.x < -10 || pt.x > cssW + 10) continue;
				next.push(pt);

				ctx.save();
				ctx.globalAlpha = Math.max(0, Math.min(1, pt.a));
				ctx.fillStyle = "rgba(125, 211, 252, 0.92)";
				ctx.beginPath();
				ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
				ctx.beginPath();
				ctx.arc(
					pt.x - pt.r * 0.28,
					pt.y - pt.r * 0.28,
					pt.r * 0.42,
					0,
					Math.PI * 2,
				);
				ctx.fill();
				ctx.restore();
			}
			duoTearParticles = next;
		}
	}

	function drawDuoWhipFrame(canvas, nowMs, crying, impactHit) {
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const cssW = Math.max(1, Math.round(canvas.clientWidth || 0));
		const cssH = Math.max(1, Math.round(canvas.clientHeight || 132));
		if (cssW < 180) {
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			return;
		}
		const targetW = Math.round(cssW * dpr);
		const targetH = Math.round(cssH * dpr);
		if (canvas.width !== targetW || canvas.height !== targetH) {
			canvas.width = targetW;
			canvas.height = targetH;
		}

		ctx.save();
		ctx.scale(dpr, dpr);
		ctx.clearRect(0, 0, cssW, cssH);

		if (!duoShotActive) {
			drawDuoRestCord(ctx, cssW, cssH, nowMs);
			drawDuoWaterfallTears(ctx, cssW, cssH, nowMs, crying, impactHit);
			ctx.restore();
			return;
		}

		const elapsed = nowMs - duoShotStartTs;
		if (elapsed >= DUO_WHIP_WINDOW_MS) {
			duoShotActive = false;
			drawDuoRestCord(ctx, cssW, cssH, nowMs);
			drawDuoWaterfallTears(ctx, cssW, cssH, nowMs, crying, impactHit);
			ctx.restore();
			return;
		}

		const wrap = document.getElementById("agy-composer-duo");
		const leftEl = wrap ? wrap.querySelector("#agy-duo-left") : null;
		const rightEl = wrap ? wrap.querySelector("#agy-duo-right") : null;
		const cRect = canvas.getBoundingClientRect();
		const lRect = leftEl ? leftEl.getBoundingClientRect() : null;
		const rRect = rightEl ? rightEl.getBoundingClientRect() : null;

		const tipX =
			rRect && cRect.width > 0 ? rRect.left - cRect.left + 2 : cssW - 103;
		const tipY =
			rRect && cRect.height > 0
				? rRect.top - cRect.top + rRect.height * 0.175
				: 54;
		// Aim directly onto Antigravity's cheek/right flank from live DOM rect
		const targetX =
			lRect && cRect.width > 0
				? lRect.left - cRect.left + lRect.width * 0.72
				: 62;
		const targetY =
			lRect && cRect.height > 0
				? lRect.top - cRect.top + lRect.height * 0.5
				: 84;
		const span = Math.max(60, tipX - targetX);

		ctx.lineCap = "round";
		ctx.lineJoin = "round";

		if (elapsed < 110) {
			// 0..110ms: Quick wind-up behind Shin's raised hand
			const u = elapsed / 110;
			const curlX = tipX - span * (0.12 + 0.12 * Math.sin(u * Math.PI));
			const curlY = tipY - 22 * u;
			ctx.shadowColor = "rgba(34, 211, 238, 0.85)";
			ctx.shadowBlur = 9;
			ctx.strokeStyle = "rgba(103, 232, 249, 0.92)";
			ctx.lineWidth = 3.2;
			ctx.beginPath();
			ctx.moveTo(tipX, tipY);
			ctx.bezierCurveTo(
				tipX - 30,
				tipY - 34 * u,
				curlX + 36,
				curlY + 34,
				curlX,
				curlY + 12,
			);
			ctx.stroke();
			ctx.shadowBlur = 0;
			ctx.strokeStyle = "#ffffff";
			ctx.lineWidth = 1.6;
			ctx.stroke();
		} else if (elapsed < 760) {
			// 110..760ms: Ultra-fast 80ms snap + full-contact SLAP ONTO Antigravity
			const rawK = Math.min(1, (elapsed - 110) / 80);
			const k = 1 - Math.pow(1 - rawK, 3);
			const endX = tipX - span * k;
			const endY = tipY + (targetY - tipY) * k;
			const trailFade =
				elapsed < 520 ? 1 : Math.max(0, 1 - (elapsed - 520) / 240);

			[
				{
					dy1: -56,
					dy2: -26,
					lw: 3.4,
					a: 0.5 * trailFade,
					rgb: "34, 211, 238",
				},
				{
					dy1: -34,
					dy2: -14,
					lw: 4.2,
					a: 0.82 * trailFade,
					rgb: "125, 211, 252",
				},
				{
					dy1: -14,
					dy2: -4,
					lw: 2.4,
					a: 0.98 * trailFade,
					rgb: "255, 255, 255",
				},
			].forEach((arc) => {
				ctx.beginPath();
				ctx.moveTo(tipX, tipY);
				ctx.bezierCurveTo(
					tipX - span * 0.28,
					Math.max(6, tipY + arc.dy1),
					endX + span * 0.24,
					Math.max(10, endY + arc.dy2),
					endX,
					endY,
				);
				ctx.shadowColor = "rgba(34, 211, 238, 0.9)";
				ctx.shadowBlur = 11;
				ctx.strokeStyle = `rgba(${arc.rgb}, ${arc.a.toFixed(3)})`;
				ctx.lineWidth = arc.lw;
				ctx.stroke();
			});

			ctx.beginPath();
			ctx.moveTo(tipX, tipY);
			ctx.quadraticCurveTo(
				tipX - span * 0.42,
				Math.max(8, tipY - 20 + 22 * k),
				endX,
				endY,
			);
			ctx.shadowColor = "rgba(34, 211, 238, 0.98)";
			ctx.shadowBlur = 14;
			ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0.45, trailFade).toFixed(2)})`;
			ctx.lineWidth = 2.6;
			ctx.stroke();

			// Direct slap burst & golden-white sparks right on Antigravity (elapsed >= 185ms)
			if (elapsed >= 185) {
				const s = Math.min(1, (elapsed - 185) / 520);
				const sAlpha = Math.max(0, 1 - s);
				const radius = 10 + s * 24;

				ctx.beginPath();
				ctx.arc(targetX, targetY, 6 + s * 10, 0, Math.PI * 2);
				ctx.fillStyle = `rgba(255, 255, 255, ${(sAlpha * 0.68).toFixed(2)})`;
				ctx.fill();

				ctx.shadowBlur = 14;
				ctx.shadowColor = "rgba(250, 204, 21, 0.98)";
				for (let i = 0; i < 12; i++) {
					const ang = (i / 12) * Math.PI * 2 + 0.15;
					const r0 = radius * 0.26;
					const r1 = radius * (i % 2 === 0 ? 1.22 : 0.82);
					ctx.strokeStyle =
						i % 2 === 0
							? `rgba(255, 255, 255, ${sAlpha.toFixed(2)})`
							: `rgba(250, 204, 21, ${sAlpha.toFixed(2)})`;
					ctx.lineWidth = 2.4;
					ctx.beginPath();
					ctx.moveTo(
						targetX + Math.cos(ang) * r0,
						targetY + Math.sin(ang) * r0,
					);
					ctx.lineTo(
						targetX + Math.cos(ang) * r1,
						targetY + Math.sin(ang) * r1,
					);
					ctx.stroke();
				}
			}
		} else {
			// 760..1050ms: Drop smoothly down onto the composer rim to rest
			const r = (elapsed - 760) / (DUO_WHIP_WINDOW_MS - 760);
			const restEndX = tipX - Math.min(210, Math.max(85, cssW * 0.3));
			const endX = targetX + (restEndX - targetX) * Math.pow(r, 0.7);
			const endY = targetY + (cssH - 3 - targetY) * r;
			const alpha = Math.max(0.55, 0.95 - r * 0.2);

			ctx.shadowColor = "rgba(34, 211, 238, 0.72)";
			ctx.shadowBlur = 7;
			ctx.strokeStyle = `rgba(103, 232, 249, ${alpha.toFixed(2)})`;
			ctx.lineWidth = 2.8;
			ctx.beginPath();
			ctx.moveTo(tipX, tipY);
			ctx.bezierCurveTo(
				tipX - span * 0.24,
				tipY + (cssH - 12 - tipY) * r,
				endX + span * 0.14,
				endY - 10 * (1 - r),
				endX,
				endY,
			);
			ctx.stroke();
			ctx.shadowBlur = 0;
			ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(2)})`;
			ctx.lineWidth = 1.4;
			ctx.stroke();
		}

		drawDuoWaterfallTears(ctx, cssW, cssH, nowMs, crying, impactHit);
		ctx.restore();
	}

	function triggerSingleWhipShot({
		fromUser = false,
		cycleQuote = false,
	} = {}) {
		const wrap = document.getElementById("agy-composer-duo");
		if (!wrap) return;
		const nowWall = Date.now();
		if (!fromUser && nowWall - duoLastTriggerWallTs < 1500) {
			return;
		}
		duoLastTriggerWallTs = nowWall;
		duoShotStartTs = performance.now();
		duoShotActive = true;
		duoCryBurstFired = false;
		duoLastFrameTs = 0;
		if (getState().whipSoundEnabled) {
			playUiTone("whip-crack");
		}

		const rightBubble = wrap.querySelector("#agy-duo-right-speech");
		if (rightBubble) {
			if (cycleQuote) {
				duoShinQuoteIdx = (duoShinQuoteIdx + 1) % DUO_SHIN_ACTIVE_QUOTES.length;
			}
			rightBubble.textContent =
				DUO_SHIN_ACTIVE_QUOTES[duoShinQuoteIdx % DUO_SHIN_ACTIVE_QUOTES.length];
			rightBubble.classList.remove("agy-speech-open");
			void rightBubble.offsetWidth;
			rightBubble.classList.add("agy-speech-open");
			clearTimeout(duoShinSpeechTimer);
			duoShinSpeechTimer = setTimeout(() => {
				if (!duoShotActive) {
					rightBubble.classList.remove("agy-speech-open");
				}
			}, 2400);
		}
	}

	function startDuoWhipLoop() {
		if (duoRafId) return;
		const frame = (ts) => {
			duoRafId = 0;
			const wrap = document.getElementById("agy-composer-duo");
			const canvas = document.getElementById("agy-duo-canvas");
			if (!wrap || !canvas || document.hidden) return;

			const nowMs = performance.now();
			const busy = isAntigravityAgentBusy();
			const wantState = busy ? "active" : "idle";
			if (wrap.dataset.state !== wantState) {
				const prevBusy = duoLastBusy;
				wrap.dataset.state = wantState;
				duoLastBusy = busy;
				if (busy && prevBusy === false) {
					triggerSingleWhipShot({ fromUser: false });
				} else if (!busy) {
					const rightBubble = wrap.querySelector("#agy-duo-right-speech");
					if (rightBubble && !duoShotActive) {
						rightBubble.classList.remove("agy-speech-open");
					}
				}
			}

			const elapsed = duoShotActive ? nowMs - duoShotStartTs : 9999;
			if (duoShotActive && elapsed >= DUO_WHIP_WINDOW_MS) {
				duoShotActive = false;
			}
			const inWhipWindow = duoShotActive;
			const impactHit = inWhipWindow && elapsed >= 185 && elapsed <= 620;
			const crying = busy || inWhipWindow;
			wrap.classList.toggle("agy-duo-whipping", inWhipWindow);
			wrap.classList.toggle("agy-duo-impact", impactHit);
			const minInterval =
				inWhipWindow || crying || duoTearParticles.length > 0 ? 16 : 48;
			if (ts - duoLastFrameTs >= minInterval) {
				duoLastFrameTs = ts;
				drawDuoWhipFrame(canvas, nowMs, crying, impactHit);
			}
			duoRafId = requestAnimationFrame(frame);
		};
		duoRafId = requestAnimationFrame(frame);
	}

	function syncComposerDuoMascot(stOverride) {
		const st = stOverride || getState();
		const active =
			st.inputStyle !== "minimal" &&
			st.mascotPack === "shin_whip_agy" &&
			Boolean(MASCOT_SPRITES.shin_idle && MASCOT_SPRITES.agy_idle);
		const composer = resolvePrimaryComposer();
		const existing = document.getElementById("agy-composer-duo");

		if (!composer || !active) {
			stopDuoWhipLoop();
			duoLastBusy = null;
			if (existing) existing.remove();
			return;
		}

		let wrap = existing;
		if (!wrap || wrap.parentElement !== composer) {
			if (wrap) wrap.remove();
			wrap = document.createElement("div");
			wrap.id = "agy-composer-duo";
			wrap.dataset.state = "idle";
			wrap.innerHTML = `
        <canvas id="agy-duo-canvas" aria-hidden="true"></canvas>
        <button id="agy-duo-left" type="button" aria-label="Antigravity Chibi">
          <div class="agy-duo-sprite"></div>
          <div id="agy-duo-left-speech" class="agy-duo-speech"></div>
        </button>
        <button id="agy-duo-right" type="button" aria-label="Cu Shin cầm roi">
          <div class="agy-duo-sprite"></div>
          <div id="agy-duo-right-speech" class="agy-duo-speech"></div>
        </button>
      `;
			composer.appendChild(wrap);

			const leftBtn = wrap.querySelector("#agy-duo-left");
			const rightBtn = wrap.querySelector("#agy-duo-right");
			const leftBubble = wrap.querySelector("#agy-duo-left-speech");
			const rightBubble = wrap.querySelector("#agy-duo-right-speech");

			rightBtn.addEventListener("click", (e) => {
				e.preventDefault();
				e.stopPropagation();
				triggerSingleWhipShot({ fromUser: true, cycleQuote: true });

				rightBtn.classList.remove("agy-duo-hop");
				void rightBtn.offsetWidth;
				rightBtn.classList.add("agy-duo-hop");
			});

			leftBtn.addEventListener("click", (e) => {
				e.preventDefault();
				e.stopPropagation();
				playUiTone("chibi-boing");
				duoAgyQuoteIdx = (duoAgyQuoteIdx + 1) % DUO_AGY_QUOTES.length;
				leftBubble.textContent = DUO_AGY_QUOTES[duoAgyQuoteIdx];
				leftBubble.classList.remove("agy-speech-open");
				void leftBubble.offsetWidth;
				leftBubble.classList.add("agy-speech-open");

				leftBtn.classList.remove("agy-duo-hop");
				void leftBtn.offsetWidth;
				leftBtn.classList.add("agy-duo-hop");

				clearTimeout(duoAgySpeechTimer);
				duoAgySpeechTimer = setTimeout(() => {
					leftBubble.classList.remove("agy-speech-open");
				}, 4200);
			});

			[leftBubble, rightBubble].forEach((b) => {
				b.addEventListener("click", (e) => {
					e.preventDefault();
					e.stopPropagation();
					b.classList.remove("agy-speech-open");
				});
			});
		}

		const busy = isAntigravityAgentBusy();
		duoLastBusy = busy;
		wrap.dataset.state = busy ? "active" : "idle";
		startDuoWhipLoop();
	}

	function syncComposerMascotInteractive(stOverride) {
		const st = stOverride || getState();
		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const bubbleTheme = THEMES[st.bubbleName] || mainTheme;
		if (mainTheme.bootProfile === "konoha") ensureKonohaFontStyle();
		const mascotCfg = resolveMascotConfig(st, bubbleTheme);
		const isShinActive =
			!mascotCfg.isDuoWhip &&
			st.inputStyle !== "minimal" &&
			Boolean(mascotCfg.compUrl) &&
			(st.mascotPack === "shinchan" ||
				st.bubbleName === "Shinchan Live" ||
				(Boolean(bubbleTheme.composerSticker) && !mascotCfg.compIsOrnament));

		const composers = Array.from(
			document.querySelectorAll(".surface-composer"),
		);
		const existingHits = Array.from(
			document.querySelectorAll(
				".agy-composer-mascot-hit, #agy-composer-mascot-hit",
			),
		);
		if (!isShinActive || composers.length === 0) {
			existingHits.forEach((el) => el.remove());
			return;
		}

		const composerSet = new Set(composers);
		existingHits.forEach((el) => {
			if (
				!composerSet.has(el.parentElement) ||
				!el.classList.contains("agy-composer-mascot-hit")
			) {
				el.remove();
			}
		});

		for (const composer of composers) {
			const hasHit = Array.from(composer.children).some(
				(child) =>
					child.classList &&
					child.classList.contains("agy-composer-mascot-hit"),
			);
			if (hasHit) continue;

			const hit = document.createElement("button");
			hit.className = "agy-composer-mascot-hit";
			hit.type = "button";
			hit.setAttribute("aria-label", "Cu Shin");
			const bubble = document.createElement("div");
			bubble.className = "agy-composer-speech";
			hit.appendChild(bubble);
			composer.appendChild(hit);

			let localSpeechTimer = 0;
			let localHopTimer = 0;

			hit.addEventListener("click", (e) => {
				e.preventDefault();
				e.stopPropagation();
				shinQuoteIdx = (shinQuoteIdx + 1) % SHIN_QUOTES.length;
				bubble.textContent = SHIN_QUOTES[shinQuoteIdx];
				bubble.classList.remove("agy-speech-open");
				void bubble.offsetWidth;
				bubble.classList.add("agy-speech-open");

				composer.classList.remove("agy-mascot-pop");
				void composer.offsetWidth;
				composer.classList.add("agy-mascot-pop");
				clearTimeout(localHopTimer);
				localHopTimer = setTimeout(() => {
					composer.classList.remove("agy-mascot-pop");
				}, 460);

				clearTimeout(localSpeechTimer);
				localSpeechTimer = setTimeout(() => {
					bubble.classList.remove("agy-speech-open");
				}, 5000);
			});

			bubble.addEventListener("click", (e) => {
				e.preventDefault();
				e.stopPropagation();
				clearTimeout(localSpeechTimer);
				bubble.classList.remove("agy-speech-open");
			});
		}
	}

	let narutoQuoteIdx = -1;

	function syncComposerCenterMascot(stOverride) {
		const st = stOverride || getState();
		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const bubbleTheme = THEMES[st.bubbleName] || mainTheme;
		if (mainTheme.bootProfile === "konoha") ensureKonohaFontStyle();
		const mascotCfg = resolveMascotConfig(st, bubbleTheme, mainTheme);
		const active =
			!mascotCfg.isDuoWhip &&
			st.inputStyle !== "minimal" &&
			Boolean(mascotCfg.centerUrl);
		const composers = Array.from(
			document.querySelectorAll(".surface-composer"),
		);
		document
			.querySelectorAll(".surface-composer > .agy-composer-center-mascot")
			.forEach((el) => el.remove());
		const existing = Array.from(
			document.querySelectorAll(".agy-composer-center-patrol"),
		);
		if (!active || composers.length === 0) {
			existing.forEach((el) => el.remove());
			return;
		}
		const expectedWalk = mascotCfg.centerWalk ? "2" : "0";
		const composerSet = new Set(composers);
		existing.forEach((el) => {
			if (
				!composerSet.has(el.parentElement) ||
				el.dataset.walk !== expectedWalk ||
				el.dataset.src !== mascotCfg.centerUrl
			) {
				el.remove();
			}
		});
		for (const composer of composers) {
			const hasEl = Array.from(composer.children).some(
				(c) =>
					c.classList && c.classList.contains("agy-composer-center-patrol"),
			);
			if (hasEl) continue;
			const patrol = document.createElement("div");
			patrol.className = "agy-composer-center-patrol";
			patrol.dataset.walk = expectedWalk;
			patrol.dataset.src = mascotCfg.centerUrl;
			const mover = document.createElement("div");
			mover.className = "agy-composer-walker-mover";
			const btn = document.createElement("button");
			btn.type = "button";
			btn.className = "agy-composer-center-mascot";
			btn.setAttribute("aria-label", "Naruto Chibi");
			if (mascotCfg.centerWalk) {
				const vp = document.createElement("span");
				vp.className = "agy-naruto-viewport";
				vp.setAttribute("aria-hidden", "true");
				const sprite = document.createElement("span");
				sprite.className = "agy-naruto-sprite";
				sprite.setAttribute("aria-hidden", "true");
				vp.appendChild(sprite);
				btn.appendChild(vp);
			}
			const bubble = document.createElement("div");
			bubble.className = "agy-composer-center-speech";
			btn.appendChild(bubble);
			mover.appendChild(btn);
			patrol.appendChild(mover);
			composer.appendChild(patrol);
			let hideTimer = 0;
			btn.addEventListener("click", (e) => {
				e.preventDefault();
				e.stopPropagation();
				narutoQuoteIdx = (narutoQuoteIdx + 1) % NARUTO_QUOTES.length;
				bubble.textContent = NARUTO_QUOTES[narutoQuoteIdx];
				bubble.classList.add("agy-speech-open");
				const stClick = getState();
				playUiTone("konoha-dattebayo", {
					rawKey: true,
					force: Boolean(stClick.uiSoundEnabled || stClick.bootSound),
				});
				clearTimeout(hideTimer);
				hideTimer = setTimeout(
					() => bubble.classList.remove("agy-speech-open"),
					4200,
				);
			});
		}
	}

	function syncComposerGarland(stOverride) {
		const st = stOverride || getState();
		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const bubbleTheme = THEMES[st.bubbleName] || mainTheme;
		if (mainTheme.bootProfile === "konoha") ensureKonohaFontStyle();
		const active =
			st.inputStyle !== "minimal" &&
			Boolean(bubbleTheme.garlandBorder || mainTheme.garlandBorder) &&
			Boolean(bubbleTheme.garlandTop);

		const composers = Array.from(
			document.querySelectorAll(".surface-composer"),
		);
		const existingGarlands = Array.from(
			document.querySelectorAll(".agy-composer-garland, #agy-composer-garland"),
		);
		if (!active || composers.length === 0) {
			existingGarlands.forEach((el) => el.remove());
			return;
		}

		const composerSet = new Set(composers);
		existingGarlands.forEach((el) => {
			if (
				!composerSet.has(el.parentElement) ||
				!el.classList.contains("agy-composer-garland")
			) {
				el.remove();
			}
		});

		for (const composer of composers) {
			const hasGarland = Array.from(composer.children).some(
				(child) =>
					child.classList && child.classList.contains("agy-composer-garland"),
			);
			if (hasGarland) continue;

			const el = document.createElement("div");
			el.className = "agy-composer-garland";
			el.setAttribute("aria-hidden", "true");
			el.innerHTML = `
      <div class="agy-garland-top-vine"></div>
      <div class="agy-garland-side-left"></div>
      <div class="agy-garland-side-right"></div>
      <div class="agy-garland-left-corner"></div>
      <div class="agy-garland-center"></div>
      <div class="agy-garland-right-hat"></div>
    `;
			composer.appendChild(el);
		}
	}

	function cleanupRuntime() {
		clearTitleBarTimers();
		clearBootTimers();
		stopBootClip(0.03, false);
		releaseBootVideo();
		detachBootUnlock();
		clearTimeout(shinSpeechTimer);
		clearTimeout(shinHopTimer);
		clearTimeout(duoShinSpeechTimer);
		clearTimeout(duoAgySpeechTimer);
		shinSpeechTimer = 0;
		shinHopTimer = 0;
		duoShinSpeechTimer = 0;
		duoAgySpeechTimer = 0;
		duoLastBusy = null;
		duoShotStartTs = 0;
		duoShotActive = false;
		duoCryBurstFired = false;
		duoTearParticles = [];
		stopDuoWhipLoop();
		stopParticleEngine();
		stopBlinkEngine();
		if (irisRaf) {
			cancelAnimationFrame(irisRaf);
			irisRaf = 0;
		}
		if (pendingTickTimer) {
			clearTimeout(pendingTickTimer);
			pendingTickTimer = 0;
		}
		if (window.__AGY_TICK_RAF__) {
			cancelAnimationFrame(window.__AGY_TICK_RAF__);
			window.__AGY_TICK_RAF__ = 0;
		}
		if (window.__AGY_SHELL_RO__) {
			try {
				window.__AGY_SHELL_RO__.disconnect();
			} catch (e) {}
			window.__AGY_SHELL_RO__ = null;
		}
		if (window.__AGY_MODAL_OBSERVER__) {
			try {
				window.__AGY_MODAL_OBSERVER__.disconnect();
			} catch (e) {}
			window.__AGY_MODAL_OBSERVER__ = null;
		}
		if (window.__AGY_MODEL_OBSERVER__) {
			try {
				window.__AGY_MODEL_OBSERVER__.disconnect();
			} catch (e) {}
			window.__AGY_MODEL_OBSERVER__ = null;
		}
		window.__AGY_MODEL_TRIGGER_EL__ = null;
		window.__AGY_SIDEBAR_EL__ = null;
		window.__AGY_SIDE_EL__ = null;
		window.__AGY_HOLE_EL__ = null;
		if (window.__AGY_SCROLL_AC__) {
			try {
				window.__AGY_SCROLL_AC__.abort();
			} catch (e) {}
			window.__AGY_SCROLL_AC__ = null;
		}
	}

	function removeCustomTheme() {
		cleanupRuntime();
		[
			"antigravity-custom-theme-active",
			"agy-custom-theme-sidebar-btn",
			"agy-custom-theme-settings-btn",
			"agy-custom-theme-modal-backdrop",
			"agy-live-stage",
			"agy-sketch-veil",
			"agy-hero-greeting",
			"agy-boot-overlay",
			"agy-composer-mascot-hit",
			"agy-composer-duo",
			"agy-composer-garland",
			"agy-subview-exit-btn",
		].forEach((id) => {
			const el = document.getElementById(id);
			if (el) el.remove();
		});
		document
			.querySelectorAll(
				".agy-composer-mascot-hit, #agy-composer-mascot-hit, .agy-composer-garland, #agy-composer-garland, .agy-composer-center-patrol, .agy-composer-center-mascot",
			)
			.forEach((el) => el.remove());
		const shell = document.querySelector(".agy-shell");
		if (shell) {
			delete shell.dataset.agyHoleActive;
			delete shell.dataset.agySideGlass;
			shell.style.removeProperty("--agy-hole-clip");
			shell.style.removeProperty("--agy-l-glass-bg");
		}
		if (
			window.electronNative &&
			typeof window.electronNative.setTitleBarOverlay === "function"
		) {
			try {
				window.electronNative.setTitleBarOverlay({
					color: "#111114",
					symbolColor: "#f8fafc",
				});
			} catch (e) {}
		}
	}

	window.__AGY_LIVE_CLEANUP__ = cleanupRuntime;
	window.__ANTIGRAVITY_APPLY_CUSTOM_THEME__ = applyTheme;
	window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__ = removeCustomTheme;
	window.__ANTIGRAVITY_OPEN_THEME_MODAL__ = openCustomThemeModal;
	window.__ANTIGRAVITY_REPLAY_BOOT__ = () => runBootSequence({ force: true });
	window.__ANTIGRAVITY_TRIGGER_IRIS__ = () => triggerSketchIrisReveal(true);
	window.__ANTIGRAVITY_TEST_UI_SOUND__ = (kind) =>
		playUiTone(kind, { force: true });

	function openCustomThemeModal() {
		let backdrop = document.getElementById("agy-custom-theme-modal-backdrop");
		if (!backdrop) {
			backdrop = document.createElement("div");
			backdrop.id = "agy-custom-theme-modal-backdrop";
			backdrop.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 99990;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 28px;
        background: rgba(3, 5, 14, 0.80);
      `;

			backdrop.innerHTML = `
        <div id="agy-custom-theme-modal-dialog" style="background: rgba(11, 12, 26, 0.97); border: 1.2px solid rgba(192, 132, 252, 0.38); border-radius: 18px; width: 100%; max-width: 920px; height: 88vh; max-height: 880px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.9), 0 0 32px rgba(192, 132, 252, 0.25); font-family: system-ui, -apple-system, sans-serif;">
          <div id="agy-custom-theme-modal-header" style="display: flex; justify-content: space-between; align-items: center; padding: 18px 26px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); background: rgba(18, 18, 40, 0.90);">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="font-size: 17px; font-weight: 600; color: #f4f4f5; letter-spacing: -0.2px;">Custom Theme & Live Motion Studio</span>
              <span id="agy-custom-theme-badge" style="font-size: 11.5px; padding: 2.5px 9px; border-radius: 9999px; background: rgba(192, 132, 252, 0.2); color: #c084fc; font-weight: 500; border: 1px solid rgba(192, 132, 252, 0.35);">${THEME_KEYS.length} Presets • 60fps Live</span>
            </div>
            <button id="agy-theme-modal-close-btn" type="button" style="background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); color: #d4d4d8; cursor: pointer; width: 30px; height: 30px; border-radius: 8px; font-size: 15px; display: flex; align-items: center; justify-content: center;">✕</button>
          </div>
          <div id="agy-theme-modal-body" style="flex: 1; overflow-y: auto; height: 100%;"></div>
        </div>
      `;

			document.body.appendChild(backdrop);

			backdrop.addEventListener("click", (e) => {
				if (e.target === backdrop) backdrop.style.display = "none";
			});
			backdrop
				.querySelector("#agy-theme-modal-close-btn")
				.addEventListener("click", () => {
					backdrop.style.display = "none";
				});
			window.addEventListener("keydown", (e) => {
				if (e.key === "Escape" && backdrop.style.display !== "none") {
					backdrop.style.display = "none";
				}
			});
		}

		backdrop.style.display = "flex";
		const body = backdrop.querySelector("#agy-theme-modal-body");
		renderThemePanels(body);
	}

	function renderThemePanels(container) {
		const st = getState();
		const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
		const escHtml = (str) =>
			String(str || "")
				.replace(/&/g, "&amp;")
				.replace(/"/g, "&quot;")
				.replace(/</g, "&lt;");

		container.innerHTML = `
      <div id="agy-theme-scroll-container" style="padding: 22px 30px 48px 30px; max-width: 880px; margin: 0 auto; color: #f4f4f5;">

        <!-- Card 1: Wallpaper, Live Video & Dimming -->
        <div style="border: 1px solid ${mainTheme.borderColor}; background: ${mainTheme.cardBg || "rgba(15, 16, 34, 0.82)"}; border-radius: 12px; padding: 16px 20px; margin-bottom: 18px; display: flex; flex-direction: column; gap: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div>
              <div style="font-size: 14.5px; font-weight: 600; color: #f4f4f5; margin-bottom: 2px;">Wallpaper, Live Video & Dimming</div>
              <div style="font-size: 12px; color: #a1a1aa;">Supports 2K WebP/PNG or looping .mp4/.webm live wallpaper at 60fps.</div>
            </div>
            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 10px;">
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: #d4d4d8; cursor: pointer;">
                <input id="agy-wp-toggle" type="checkbox" ${st.wpEnabled ? "checked" : ""} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
                Backdrop
              </label>
              <input id="agy-dim-slider" type="range" min="12" max="92" value="${st.dimming}" style="width: 115px; cursor: pointer; accent-color: #ffffff; height: 5px;" />
              <span id="agy-dim-val" style="font-size: 12.5px; color: #cbd5e1; min-width: 34px; text-align: right;">${st.dimming}%</span>
              <label style="padding: 5px 11px; border-radius: 8px; background: rgba(255, 255, 255, 0.08); border: 1px solid ${mainTheme.borderColor}; color: #f4f4f5; font-size: 12px; cursor: pointer;">
                Upload Image
                <input id="agy-wp-upload" type="file" accept="image/*" style="display: none;" />
              </label>
              <label style="padding: 5px 11px; border-radius: 8px; background: rgba(192, 132, 252, 0.18); border: 1px solid ${mainTheme.borderColor}; color: #f5d0fe; font-size: 12px; cursor: pointer;">
                Upload Video (.mp4/.webm)
                <input id="agy-vid-upload" type="file" accept="video/mp4,video/webm" style="display: none;" />
              </label>
              ${st.hasCustomVideo ? `<button id="agy-clear-vid-btn" type="button" style="padding: 5px 10px; border-radius: 8px; background: rgba(245, 158, 11, 0.16); border: 1px solid rgba(245, 158, 11, 0.4); color: #fde68a; font-size: 12px; cursor: pointer;">Clear Video</button>` : ""}
              <button id="agy-reset-btn" type="button" style="padding: 5px 11px; border-radius: 8px; background: rgba(239, 68, 68, 0.14); border: 1px solid rgba(239, 68, 68, 0.35); color: #fca5a5; font-size: 12px; cursor: pointer;">
                Reset
              </button>
            </div>
          </div>
        </div>

        <!-- Card 2: Live Motion, Boot Intro & Hero Greeting (TikTok Pack) -->
        <div style="border: 1px solid ${mainTheme.borderColor}; background: ${mainTheme.cardBg || "rgba(15, 16, 34, 0.82)"}; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; display: flex; flex-direction: column; gap: 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div>
              <div style="font-size: 14.5px; font-weight: 600; color: #f4f4f5;">Boot OS, Sketch-to-Iris & Live Particles</div>
              <div style="font-size: 12px; color: #a1a1aa;">6-stage Sci-Fi authorization boot, Sobel wireframe iris reveal, eye-blink & snowfall.</div>
            </div>
            <div style="display: flex; gap: 8px;">
              <button id="agy-replay-boot-btn" type="button" style="padding: 6px 13px; border-radius: 8px; background: linear-gradient(135deg, #a855f7 0%, #38bdf8 100%); border: none; color: #ffffff; font-size: 12px; font-weight: 600; cursor: pointer;">
                ▶ Replay Boot Intro
              </button>
              <button id="agy-test-iris-btn" type="button" style="padding: 6px 12px; border-radius: 8px; background: rgba(56, 189, 248, 0.16); border: 1px solid rgba(56, 189, 248, 0.38); color: #e0f2fe; font-size: 12px; cursor: pointer;">
                ✨ Test Sketch-to-Iris
              </button>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
            <label style="display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #cbd5e1;">
              <span>Boot Intro khi mở App</span>
              <select id="agy-boot-mode-sel" style="background: rgba(8, 10, 22, 0.9); color: #f8fafc; border: 1px solid rgba(255,255,255,0.16); border-radius: 7px; padding: 6px 8px; font-size: 12px;">
                <option value="interactive" ${st.bootMode === "interactive" ? "selected" : ""}>Interactive (Bấm Enter / Click)</option>
                <option value="auto" ${st.bootMode === "auto" ? "selected" : ""}>Auto-Play (Tự chạy mượt)</option>
                <option value="off" ${st.bootMode === "off" ? "selected" : ""}>Off (Tắt Boot Intro)</option>
              </select>
            </label>
            <label style="display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #cbd5e1;">
              <span>Hiệu ứng Hạt 60fps</span>
              <select id="agy-particles-sel" style="background: rgba(8, 10, 22, 0.9); color: #f8fafc; border: 1px solid rgba(255,255,255,0.16); border-radius: 7px; padding: 6px 8px; font-size: 12px;">
                <option value="snow" ${st.particles === "snow" ? "selected" : ""}>Snow & Starlight (Tuyết rơi)</option>
                <option value="stars" ${st.particles === "stars" ? "selected" : ""}>Cosmic Stars (Sao bay)</option>
                <option value="off" ${st.particles === "off" ? "selected" : ""}>Off (Tắt hạt)</option>
              </select>
            </label>
            <label style="display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #cbd5e1;">
              <span>Mascot 2 Vị Trí (AI Card + Chat Box)</span>
              <select id="agy-mascot-pack-sel" style="background: rgba(8, 10, 22, 0.9); color: #f8fafc; border: 1px solid rgba(255,255,255,0.16); border-radius: 7px; padding: 6px 8px; font-size: 12px;">
                <option value="preset" ${st.mascotPack === "preset" ? "selected" : ""}>Theo Theme Preset</option>
                <option value="shin_whip_agy" ${st.mascotPack === "shin_whip_agy" ? "selected" : ""}>Cu Shin Quất Roi × Antigravity (Chibi HD)</option>
                <option value="shinchan" ${st.mascotPack === "shinchan" ? "selected" : ""}>Cu Shin HD (Ảnh 3 AI + Ảnh 4 Chat Box)</option>
                <option value="off" ${st.mascotPack === "off" ? "selected" : ""}>Off (Tắt Mascot)</option>
              </select>
            </label>
            <div style="display: flex; flex-direction: column; justify-content: center; gap: 5px; font-size: 12px; color: #d4d4d8; padding-top: 12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input id="agy-duo-whip-chk" type="checkbox" ${st.mascotPack === "shin_whip_agy" ? "checked" : ""} style="accent-color:${mainTheme.primary};" />
                Cu Shin Quất Roi × Antigravity
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input id="agy-whip-sound-chk" type="checkbox" ${st.whipSoundEnabled !== false ? "checked" : ""} style="accent-color:${mainTheme.primary};" />
                Tiếng quất roi khi gửi tin
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input id="agy-motion-chk" type="checkbox" ${st.motionEnabled ? "checked" : ""} style="accent-color:${mainTheme.primary};" />
                Live Breathing & Eye-Blink
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input id="agy-iris-chk" type="checkbox" ${st.irisEnabled ? "checked" : ""} style="accent-color:${mainTheme.primary};" />
                Sketch-to-Iris khi đổi Theme
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input id="agy-ui-sound-chk" type="checkbox" ${st.uiSoundEnabled ? "checked" : ""} style="accent-color:${mainTheme.primary};" />
                Âm thanh UI (Khung chat & Chọn Model)
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input id="agy-boot-sound-chk" type="checkbox" ${st.bootSound ? "checked" : ""} style="accent-color:${mainTheme.primary};" />
                Âm thanh &amp; Giọng nói Boot Intro
              </label>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 2.4fr; gap: 10px;">
            <label style="display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #cbd5e1;">
              <span>Operator Name</span>
              <input id="agy-op-name-inp" type="text" value="${escHtml(st.operatorName)}" style="background: rgba(8, 10, 22, 0.9); color: #f8fafc; border: 1px solid rgba(255,255,255,0.16); border-radius: 7px; padding: 6px 9px; font-size: 12px;" />
            </label>
            <label style="display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #cbd5e1;">
              <span>UID</span>
              <input id="agy-op-uid-inp" type="text" value="${escHtml(st.operatorUid)}" style="background: rgba(8, 10, 22, 0.9); color: #f8fafc; border: 1px solid rgba(255,255,255,0.16); border-radius: 7px; padding: 6px 9px; font-size: 12px;" />
            </label>
            <label style="display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #cbd5e1;">
              <span>Câu chào màn hình chính (để trống nếu muốn ẩn)</span>
              <input id="agy-greeting-inp" type="text" value="${escHtml(st.greetingText)}" style="background: rgba(8, 10, 22, 0.9); color: #f8fafc; border: 1px solid rgba(255,255,255,0.16); border-radius: 7px; padding: 6px 9px; font-size: 12px;" />
            </label>
          </div>
        </div>

        <!-- Theme Presets -->
        <div style="margin-bottom: 26px;">
          <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">Theme Presets (${THEME_KEYS.length})</div>
          <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 12px;">Complete animated backdrop, unified L-glass, ornaments, and particle profile.</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            ${THEME_KEYS.map((name) => {
							const th = THEMES[name];
							const isSelected = name === st.themeName;
							const thumbBg = th.wallpaper
								? `linear-gradient(180deg, rgba(0,0,0,0.12), rgba(10,11,24,0.86)), url('${th.wallpaper}')`
								: th.pureBg || th.bg;
							const thumbOrnamentStyle = th.isOrnament
								? "right: 10px; bottom: 8px; width: 76px; height: 24px; background-position: center;"
								: "right: 12px; bottom: 4px; width: 42px; height: 38px; background-position: bottom center;";
							return `
                <div class="agy-preset-card" data-name="${name}" style="border-radius: 12px; border: ${isSelected ? "1.5px solid #f4f4f5" : "1px solid rgba(255, 255, 255, 0.12)"}; background: rgba(12, 13, 26, 0.85); overflow: hidden; cursor: pointer; display: flex; flex-direction: column;">
                  <div style="height: 76px; width: 100%; background-image: ${thumbBg}; background-size: cover; background-position: ${th.bgPosition || "center"}; position: relative; display: flex; align-items: flex-end; padding: 8px 14px;">
                    ${th.sticker ? `<div style="position: absolute; ${thumbOrnamentStyle} background-image: url('${th.sticker}'); background-size: contain; background-repeat: no-repeat; pointer-events: none;"></div>` : ""}
                    <span style="font-size: 13.5px; font-weight: 600; color: #fff; text-shadow: 0 1px 6px rgba(0,0,0,0.9);">${name}</span>
                  </div>
                  <div style="padding: 10px 14px; display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 12px; color: #a1a1aa;">${th.concept || ""}</span>
                    <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ""}</div>
                  </div>
                </div>
              `;
						}).join("")}
          </div>
        </div>

        <!-- User Chat Bubble -->
        <div style="margin-bottom: 26px;">
          <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">User Chat Bubble</div>
          <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 12px;">Mix and match bubble frame & ornament independently from the active wallpaper.</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            ${THEME_KEYS.map((name) => {
							const th = THEMES[name];
							const isSelected = name === st.bubbleName;
							const stickerTop = th.isOrnament
								? Math.round((th.stickerTop || 0) * 0.85)
								: Math.round((th.stickerTop || 0) * 0.74);
							const stickerW = Math.round((th.stickerW || 0) * 0.78);
							const stickerH = th.isOrnament
								? Math.round((th.stickerH || 0) * 0.8)
								: Math.round((th.stickerH || 0) * 0.78);
							return `
                <div class="agy-bubble-card" data-name="${name}" style="position: relative; border-radius: 12px; border: ${isSelected ? "1.5px solid #f4f4f5" : "1px solid rgba(255, 255, 255, 0.12)"}; background: ${isSelected ? "rgba(42, 28, 74, 0.55)" : "rgba(12, 13, 26, 0.78)"}; padding: 22px 18px 14px 18px; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; min-height: 108px;">
                  <div style="display: flex; justify-content: center; align-items: center; width: 100%; margin-top: 4px; margin-bottom: 10px;">
                    <div style="position: relative; width: 192px; height: 44px; padding: 1.2px; border-radius: 12px; background: ${th.frameBg}; box-shadow: 0 4px 14px rgba(0,0,0,0.45), 0 0 10px ${th.glow};">
                      <div style="position: relative; width: 100%; height: 100%; background: ${th.bg}; border: ${th.innerBorder || "1px solid " + th.borderColor}; border-radius: 11px; display: flex; align-items: center; padding: 0 16px;">
                        ${th.sticker ? `<div style="position: absolute; top: ${stickerTop}px; right: 8px; width: ${stickerW}px; height: ${stickerH}px; background-image: url('${th.sticker}'); background-size: contain; background-position: center; background-repeat: no-repeat; pointer-events: none;"></div>` : ""}
                        <span style="font-size: 13.5px; font-weight: 500; color: ${th.textColor};">Sensei ✨</span>
                      </div>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 13.5px; font-weight: 500; color: #e4e4e7;">${name}</span>
                    <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ""}</div>
                  </div>
                </div>
              `;
						}).join("")}
          </div>
        </div>

        <!-- Composer Style -->
        <div>
          <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">Composer Style</div>
          <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 12px;">Customize the chat input frame without affecting keyboard shortcuts or attachments.</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            ${Object.entries(INPUT_STYLES)
							.map(([key, item]) => {
								const isSelected = key === st.inputStyle;
								const activeBubbleTh = THEMES[st.bubbleName] || mainTheme;
								const previewMascot = resolveMascotConfig(st, activeBubbleTh);
								const previewIsDuo = Boolean(
									previewMascot.isDuoWhip &&
										MASCOT_SPRITES.shin_crack &&
										MASCOT_SPRITES.agy_panic,
								);
								const previewStickerStyle = previewMascot.compIsOrnament
									? "top: -12px; right: 10px; width: 72px; height: 22px; background-position: center;"
									: "top: -30px; right: 10px; width: 34px; height: 42px; background-position: bottom center;";
								const previewInnerBg =
									key === "glass"
										? activeBubbleTh.inputGlassBg || "rgba(12, 14, 30, 0.55)"
										: activeBubbleTh.inputCardBg || "rgba(13, 15, 32, 0.92)";
								const previewDuoHtml =
									key !== "minimal" && previewIsDuo
										? `
                      <div style="position:absolute; left:10px; top:-28px; width:28px; height:34px; background-image:url('${MASCOT_SPRITES.agy_panic}'); background-size:contain; background-repeat:no-repeat; background-position:bottom center; pointer-events:none;"></div>
                      <div style="position:absolute; left:36px; right:44px; top:-16px; height:16px; border-top:1.5px dashed rgba(103,232,249,0.75); border-radius:50% 50% 0 0; pointer-events:none;"></div>
                      <div style="position:absolute; right:10px; top:-30px; width:34px; height:36px; background-image:url('${MASCOT_SPRITES.shin_crack}'); background-size:contain; background-repeat:no-repeat; background-position:bottom right; pointer-events:none;"></div>
                    `
										: "";
								return `
                <div class="agy-input-card" data-style="${key}" style="border-radius: 12px; border: ${isSelected ? "1.5px solid #f4f4f5" : "1px solid rgba(255, 255, 255, 0.12)"}; background: ${isSelected ? "rgba(42, 28, 74, 0.55)" : "rgba(12, 13, 26, 0.78)"}; padding: 16px 18px; cursor: pointer; display: flex; flex-direction: column; gap: 12px;">
                  <div class="agy-input-preview-outer" style="position: relative; margin-top: ${key !== "minimal" && (previewIsDuo || (previewMascot.compUrl && !previewMascot.compIsOrnament)) ? "24px" : "8px"}; padding: 1.5px; border-radius: 10px; background: ${key === "double_gold" ? "linear-gradient(135deg, #f59e0b, #fbbf24)" : activeBubbleTh.frameBg};">
                    ${previewDuoHtml}
                    <div class="agy-input-preview-sticker" style="position: absolute; ${previewStickerStyle} background-image: url('${previewMascot.compUrl || ""}'); background-size: contain; background-repeat: no-repeat; display: ${key !== "minimal" && !previewIsDuo && previewMascot.compUrl ? "block" : "none"}; pointer-events: none;"></div>
                    <div class="agy-input-preview-inner" style="background: ${previewInnerBg}; border-radius: 9px; padding: 8px 12px; font-size: 12px; color: #a1a1aa; display: flex; justify-content: space-between; align-items: center;">
                      <span>Ask anything, @ to mention...</span>
                      <span class="agy-input-preview-turbo" style="color: ${activeBubbleTh.primary}; font-size: 11px;">Send →</span>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <div style="font-size: 13.5px; font-weight: 500; color: #e4e4e7;">${item.label}</div>
                      <div style="font-size: 11.5px; color: #a1a1aa;">${item.desc}</div>
                    </div>
                    <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ""}</div>
                  </div>
                </div>
              `;
							})
							.join("")}
          </div>
        </div>

      </div>
    `;

		const slider = container.querySelector("#agy-dim-slider");
		const valLabel = container.querySelector("#agy-dim-val");
		slider.addEventListener("input", (e) => {
			const v = parseInt(e.target.value, 10);
			valLabel.textContent = v + "%";
			applyTheme({ dimming: v });
		});

		container
			.querySelector("#agy-wp-toggle")
			.addEventListener("change", (e) => {
				applyTheme({ wpEnabled: e.target.checked });
			});

		container
			.querySelector("#agy-wp-upload")
			.addEventListener("change", async (e) => {
				const file = e.target.files && e.target.files[0];
				if (!file) return;
				await clearCustomVideoBlob();
				const reader = new FileReader();
				reader.onload = () => {
					applyTheme({
						customWp: reader.result,
						hasCustomVideo: false,
						wpEnabled: true,
					});
					renderThemePanels(container);
				};
				reader.readAsDataURL(file);
			});

		container
			.querySelector("#agy-vid-upload")
			.addEventListener("change", async (e) => {
				const file = e.target.files && e.target.files[0];
				if (!file) return;
				if (activeVideoObjectUrl) {
					try {
						URL.revokeObjectURL(activeVideoObjectUrl);
					} catch (_) {}
				}
				activeVideoObjectUrl = URL.createObjectURL(file);
				await saveCustomVideoBlob(file).catch(() => {});
				applyTheme({ hasCustomVideo: true, wpEnabled: true });
				renderThemePanels(container);
			});

		const clearVidBtn = container.querySelector("#agy-clear-vid-btn");
		if (clearVidBtn) {
			clearVidBtn.addEventListener("click", async () => {
				await clearCustomVideoBlob();
				applyTheme({ hasCustomVideo: false });
				renderThemePanels(container);
			});
		}

		container
			.querySelector("#agy-replay-boot-btn")
			.addEventListener("click", () => {
				runBootSequence({ force: true });
			});

		container
			.querySelector("#agy-test-iris-btn")
			.addEventListener("click", () => {
				const backdrop = document.getElementById(
					"agy-custom-theme-modal-backdrop",
				);
				if (backdrop) backdrop.style.display = "none";
				triggerSketchIrisReveal(true);
			});

		container
			.querySelector("#agy-boot-mode-sel")
			.addEventListener("change", (e) => {
				applyTheme({ bootMode: e.target.value });
			});

		container
			.querySelector("#agy-particles-sel")
			.addEventListener("change", (e) => {
				applyTheme({ particles: e.target.value });
			});

		container
			.querySelector("#agy-mascot-pack-sel")
			.addEventListener("change", (e) => {
				applyTheme({ mascotPack: e.target.value });
				renderThemePanels(container);
			});

		container
			.querySelector("#agy-duo-whip-chk")
			.addEventListener("change", (e) => {
				applyTheme({
					mascotPack: e.target.checked ? "shin_whip_agy" : "preset",
				});
				renderThemePanels(container);
			});

		container
			.querySelector("#agy-whip-sound-chk")
			.addEventListener("change", (e) => {
				applyTheme({ whipSoundEnabled: e.target.checked });
			});

		container
			.querySelector("#agy-motion-chk")
			.addEventListener("change", (e) => {
				applyTheme({
					motionEnabled: e.target.checked,
					blinkEnabled: e.target.checked,
				});
			});

		container.querySelector("#agy-iris-chk").addEventListener("change", (e) => {
			applyTheme({ irisEnabled: e.target.checked });
		});

		container
			.querySelector("#agy-ui-sound-chk")
			.addEventListener("change", (e) => {
				applyTheme({ uiSoundEnabled: e.target.checked });
				if (e.target.checked) playUiTone("model-select");
			});

		container
			.querySelector("#agy-boot-sound-chk")
			.addEventListener("change", (e) => {
				applyTheme({ bootSound: e.target.checked });
				if (!e.target.checked) stopBootClip(0.04, false);
			});

		container
			.querySelector("#agy-op-name-inp")
			.addEventListener("change", (e) => {
				applyTheme({ operatorName: e.target.value.trim() || "SENSEI" });
			});

		container
			.querySelector("#agy-op-uid-inp")
			.addEventListener("change", (e) => {
				applyTheme({ operatorUid: e.target.value.trim() || "0042" });
			});

		container
			.querySelector("#agy-greeting-inp")
			.addEventListener("input", (e) => {
				applyTheme({ greetingText: e.target.value });
			});

		container
			.querySelector("#agy-reset-btn")
			.addEventListener("click", async () => {
				await clearCustomVideoBlob();
				[
					STORAGE_CUSTOM_WP,
					STORAGE_THEME,
					STORAGE_BUBBLE,
					STORAGE_INPUT,
					STORAGE_DIMMING,
					STORAGE_WP_ENABLED,
					STORAGE_PARTICLES,
					STORAGE_MOTION,
					STORAGE_BLINK,
					STORAGE_IRIS,
					STORAGE_BOOT_MODE,
					STORAGE_UI_SOUND,
					STORAGE_WHIP_SOUND,
					STORAGE_HAS_VIDEO,
					STORAGE_MASCOT,
				].forEach((k) => localStorage.removeItem(k));
				applyTheme({
					themeName: DEFAULT_THEME_KEY,
					bubbleName: DEFAULT_THEME_KEY,
					inputStyle: "sync",
					dimming: DEFAULT_THEME_KEY === "Tawa Winter Live" ? 30 : 69,
					wpEnabled: true,
					customWp: "",
					hasCustomVideo: false,
					particles: "snow",
					motionEnabled: true,
					blinkEnabled: true,
					uiSoundEnabled: true,
					mascotPack: "shinchan",
				});
				renderThemePanels(container);
			});

		container.querySelectorAll(".agy-preset-card").forEach((card) => {
			card.addEventListener("click", async () => {
				const name = card.dataset.name;
				await clearCustomVideoBlob();
				applyTheme({
					themeName: name,
					bubbleName: name,
					customWp: "",
					hasCustomVideo: false,
				});
				renderThemePanels(container);
			});
		});

		container.querySelectorAll(".agy-bubble-card").forEach((card) => {
			card.addEventListener("click", () => {
				applyTheme({ bubbleName: card.dataset.name });
				renderThemePanels(container);
			});
		});

		container.querySelectorAll(".agy-input-card").forEach((card) => {
			card.addEventListener("click", () => {
				applyTheme({ inputStyle: card.dataset.style });
				renderThemePanels(container);
			});
		});
	}

	function injectMainSidebarButton() {
		if (document.getElementById("agy-custom-theme-sidebar-btn")) return;

		const sidebar = document.querySelector(".bg-sidebar");
		if (!sidebar) return;

		const pluginsBtn = sidebar.querySelector('[data-testid="plugins-button"]');
		const spans = Array.from(sidebar.querySelectorAll("span"));
		const customSpan =
			pluginsBtn ||
			spans.find((s) => {
				const txt = s.textContent?.trim();
				return txt === "Customizations" || txt === "Plugins";
			}) ||
			sidebar.querySelector('[data-testid="automations-button"]') ||
			sidebar.querySelector('[data-testid="settings-button"]');
		if (!customSpan) return;

		const navList = sidebar.querySelector(
			'[data-testid="sidebar-navigation-items"]',
		);
		let row = null;
		if (navList && navList.contains(customSpan)) {
			let cur = customSpan;
			while (cur && cur.parentElement && cur.parentElement !== navList) {
				cur = cur.parentElement;
			}
			if (cur && cur.parentElement === navList) {
				row = cur;
			}
		}
		if (!row) {
			row =
				customSpan.closest(".group\\/plugin-row") ||
				customSpan.closest(".group.relative.flex.w-full.items-center") ||
				customSpan.closest(
					'a, button, div[role="button"], .group\\/headerbtn',
				) ||
				customSpan.parentElement;
		}
		if (!row || !row.parentNode) return;

		const btn = document.createElement("button");
		btn.id = "agy-custom-theme-sidebar-btn";
		btn.type = "button";
		btn.className =
			"w-full flex items-center gap-2 px-2.5 py-1.5 text-sm font-normal text-foreground hover:bg-sidebar-muted rounded-lg transition-colors cursor-pointer select-none";
		btn.style.cssText =
			"text-align: left; background: transparent; border: none; color: rgba(241, 245, 249, 0.92);";
		btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
      <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">Custom theme</span>
    `;

		row.parentNode.insertBefore(btn, row.nextSibling);

		btn.addEventListener("click", (e) => {
			e.preventDefault();
			window.__ANTIGRAVITY_OPEN_THEME_MODAL__();
		});
	}

	const AGY_SUBVIEW_RE =
		/^\/(customizations|plugins|sidecars|feeds|automations)(\/|$)/;

	function trackLastMainRoute() {
		const path = window.location.pathname || "/";
		if (!AGY_SUBVIEW_RE.test(path)) {
			const full = path + window.location.search + window.location.hash;
			window.__AGY_LAST_MAIN_ROUTE__ = full;
			try {
				sessionStorage.setItem("agy_last_main_route_v1", full);
			} catch (e) {}
		}
	}

	function exitCustomSubview() {
		let target = window.__AGY_LAST_MAIN_ROUTE__ || "";
		if (!target) {
			try {
				target = sessionStorage.getItem("agy_last_main_route_v1") || "";
			} catch (e) {}
		}
		if (!target || AGY_SUBVIEW_RE.test(target.split("?")[0])) {
			const convLink = document.querySelector('.bg-sidebar a[href^="/c/"]');
			target = convLink ? convLink.getAttribute("href") || "/" : "/";
		}
		try {
			window.history.pushState({}, "", target);
			window.dispatchEvent(
				new PopStateEvent("popstate", { state: window.history.state }),
			);
			return;
		} catch (e) {}
		const backBtn = document.querySelector('[aria-label="Go Back"]');
		if (backBtn && !backBtn.disabled) backBtn.click();
	}

	function injectSubviewExitButton() {
		trackLastMainRoute();
		const path = window.location.pathname || "/";
		const existing = document.getElementById("agy-subview-exit-btn");
		if (!AGY_SUBVIEW_RE.test(path)) {
			if (existing) existing.remove();
			return;
		}
		const mainBody = document.querySelector('[data-main-content-body="true"]');
		if (!mainBody) {
			if (existing) existing.remove();
			return;
		}
		const tabs = mainBody.querySelector('[data-testid="plugins-tabs"]');
		const stickyHeaderRow =
			tabs?.parentElement ||
			mainBody.querySelector(".sticky.top-0 h1")?.closest(".justify-between");
		const subviewRoot = mainBody.querySelector(
			'[data-testid="plugin-detail"], [data-testid="bundles-page"], [data-testid="bundle-detail"], [data-testid="sidecars-view"], [data-testid="feeds-view"]',
		);
		const mountHost = stickyHeaderRow || subviewRoot;
		if (!mountHost) {
			if (existing) existing.remove();
			return;
		}
		const isFloating = !stickyHeaderRow;
		if (existing) {
			const sameHost =
				existing.parentElement === mountHost &&
				existing.classList.contains("agy-subview-exit-floating") === isFloating;
			if (sameHost) return;
			existing.remove();
		}

		const btn = document.createElement("button");
		btn.id = "agy-subview-exit-btn";
		btn.type = "button";
		btn.className = isFloating ? "agy-subview-exit-floating" : "";
		btn.setAttribute("aria-label", "Exit view and return to conversation");
		btn.title = "Close & return to conversation";
		btn.innerHTML =
			'<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg><span>Close</span>';
		if (isFloating && getComputedStyle(mountHost).position === "static") {
			mountHost.style.position = "relative";
		}
		btn.addEventListener("click", (e) => {
			e.preventDefault();
			e.stopPropagation();
			exitCustomSubview();
		});
		mountHost.appendChild(btn);
	}

	function injectSettingsModalButton() {
		const modal = document.querySelector(".settings-modal-container");
		if (!modal || document.getElementById("agy-custom-theme-settings-btn"))
			return;

		const headers = Array.from(modal.querySelectorAll("h2, h3"));
		const appearanceHeader = headers.find(
			(h) => h.textContent?.trim() === "Appearance",
		);
		if (!appearanceHeader) return;

		let targetContainer = appearanceHeader.parentElement;
		while (
			targetContainer &&
			!targetContainer.className.includes("justify-between") &&
			targetContainer !== modal
		) {
			targetContainer = targetContainer.parentElement;
		}

		if (!targetContainer || !targetContainer.parentNode) return;

		Array.from(targetContainer.parentNode.children).forEach((child) => {
			if (child.id === "agy-custom-theme-settings-btn") child.remove();
		});

		const btn = document.createElement("button");
		btn.id = "agy-custom-theme-settings-btn";
		btn.type = "button";
		btn.className =
			"select-none rounded px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer text-white";
		btn.style.cssText =
			"background: linear-gradient(135deg, #a855f7 0%, #38bdf8 100%); border: 1px solid rgba(192, 132, 252, 0.45); box-shadow: 0 2px 10px rgba(168, 85, 247, 0.3); margin-top: 8px; margin-bottom: 8px; display: inline-flex; align-items: center; gap: 6px;";
		btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
      <span>Open Custom Theme Studio</span>
    `;

		targetContainer.parentNode.insertBefore(btn, targetContainer.nextSibling);
		btn.addEventListener("click", () =>
			window.__ANTIGRAVITY_OPEN_THEME_MODAL__(),
		);
	}

	function hookSidebarScroll() {
		if (!window.__AGY_SCROLL_AC__) return;
		const scrollers = document.querySelectorAll(
			".agy-shell .bg-sidebar .overflow-y-auto",
		);
		scrollers.forEach((sc) => {
			if (sc.dataset.agyScrollBound) return;
			sc.dataset.agyScrollBound = "1";
			const sync = () => sc.classList.toggle("agy-scrolled", sc.scrollTop > 2);
			sync();
			sc.addEventListener("scroll", sync, {
				passive: true,
				signal: window.__AGY_SCROLL_AC__.signal,
			});
		});
	}

	/** Return el rect only if el and its shell ancestors are visibly laid out inside shellRect. */
	function isShellTargetVisible(
		el,
		shell,
		shellRect,
		minSize = 24,
		margin = 8,
	) {
		if (!el) return null;
		let cur = el;
		for (let depth = 0; cur && cur !== shell && depth < 12; depth++) {
			const cs = getComputedStyle(cur);
			if (
				cs.display === "none" ||
				cs.visibility === "hidden" ||
				parseFloat(cs.opacity) <= 0.01
			) {
				return null;
			}
			const cr = cur.getBoundingClientRect();
			if (cr.width < 2 || cr.height < 2) return null;
			cur = cur.parentElement;
		}
		const rect = el.getBoundingClientRect();
		if (
			rect.width <= minSize ||
			rect.height <= minSize ||
			rect.left >= shellRect.right - margin ||
			rect.right <= shellRect.left + margin ||
			rect.top >= shellRect.bottom - margin ||
			rect.bottom <= shellRect.top + margin
		) {
			return null;
		}
		return rect;
	}

	/** Observe el and any collapsible/clipped ancestor wrappers inside shell at most once per node. */
	function observeShellChain(ro, shell, el) {
		if (!ro || !el) return;
		if (!ro.__observed) ro.__observed = new WeakSet();
		let cur = el;
		for (let depth = 0; cur && cur !== shell && depth < 8; depth++) {
			if (
				depth === 0 ||
				(cur.style && (cur.style.width || cur.style.overflow === "hidden")) ||
				getComputedStyle(cur).overflow === "hidden"
			) {
				if (!ro.__observed.has(cur)) {
					try {
						ro.observe(cur);
						ro.__observed.add(cur);
					} catch (e) {}
				}
			}
			cur = cur.parentElement;
		}
	}

	function clearSideGlassVars(shell) {
		delete shell.dataset.agySideGlass;
		shell.style.removeProperty("--agy-side-l");
		shell.style.removeProperty("--agy-side-t");
		shell.style.removeProperty("--agy-side-r");
		shell.style.removeProperty("--agy-side-b");
	}

	function syncShellMetrics() {
		const shell = document.querySelector(".agy-shell");
		if (!shell) return;
		const split = shell.querySelector('[data-testid="sidebar-split"]');
		const sidebarPane = split ? split.firstElementChild : null;
		const titleBar = shell.querySelector('[class*="@container/titlebar"]');
		const sw = sidebarPane
			? Math.round(sidebarPane.getBoundingClientRect().width)
			: 0;
		const shellRect = shell.getBoundingClientRect();
		const hdrBottom = titleBar
			? Math.round(titleBar.getBoundingClientRect().bottom - shellRect.top)
			: 35;
		shell.style.setProperty("--agy-sidebar-w", sw + "px");
		shell.style.setProperty("--agy-hdr-h", hdrBottom + "px");

		const ro = window.__AGY_SHELL_RO__;
		if (ro && sidebarPane && window.__AGY_SIDEBAR_EL__ !== sidebarPane) {
			observeShellChain(ro, shell, sidebarPane);
			window.__AGY_SIDEBAR_EL__ = sidebarPane;
		}

		const hasHoleAttr =
			document.body.getAttribute("data-has-browser-hole") === "true";
		const holeEl = hasHoleAttr
			? shell.querySelector(
					'[data-browser-hole]:not([data-browser-hole="false"])',
				)
			: null;
		if (holeEl) {
			if (ro && window.__AGY_HOLE_EL__ !== holeEl) {
				observeShellChain(ro, shell, holeEl);
				window.__AGY_HOLE_EL__ = holeEl;
			}
			const hRect = isShellTargetVisible(holeEl, shell, shellRect, 1, 2);
			if (hRect) {
				const l = Math.max(0, Math.round(hRect.left - shellRect.left));
				const t = Math.max(0, Math.round(hRect.top - shellRect.top));
				const r = Math.max(l, Math.round(hRect.right - shellRect.left));
				const b = Math.max(t, Math.round(hRect.bottom - shellRect.top));
				shell.style.setProperty(
					"--agy-hole-clip",
					`polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px)`,
				);
				shell.dataset.agyHoleActive = "1";
				clearSideGlassVars(shell);
				return;
			}
		} else {
			window.__AGY_HOLE_EL__ = null;
		}
		delete shell.dataset.agyHoleActive;
		shell.style.removeProperty("--agy-hole-clip");

		const sideBody = shell.querySelector('[data-side-panel-body="true"]');
		if (sideBody) {
			if (ro && window.__AGY_SIDE_EL__ !== sideBody) {
				observeShellChain(ro, shell, sideBody);
				window.__AGY_SIDE_EL__ = sideBody;
			}
			const sRect =
				sideBody.children.length > 0
					? isShellTargetVisible(sideBody, shell, shellRect, 24, 8)
					: null;
			if (sRect) {
				const sl = Math.max(sw, Math.round(sRect.left - shellRect.left));
				const stTop = Math.max(
					hdrBottom,
					Math.round(sRect.top - shellRect.top),
				);
				const sr = Math.min(
					Math.round(shellRect.width),
					Math.max(sl, Math.round(sRect.right - shellRect.left)),
				);
				const sb = Math.min(
					Math.round(shellRect.height),
					Math.max(stTop, Math.round(sRect.bottom - shellRect.top)),
				);
				if (sr - sl > 20 && sb - stTop > 20) {
					shell.style.setProperty("--agy-side-l", sl + "px");
					shell.style.setProperty("--agy-side-t", stTop + "px");
					shell.style.setProperty("--agy-side-r", sr + "px");
					shell.style.setProperty("--agy-side-b", sb + "px");
					shell.dataset.agySideGlass = "1";
					return;
				}
			}
		} else {
			window.__AGY_SIDE_EL__ = null;
		}
		clearSideGlassVars(shell);
	}

	function hookShellMetrics(forceLayout = false) {
		const shell = document.querySelector(".agy-shell");
		if (!shell) return;
		if (!document.getElementById("agy-live-stage") && getState().wpEnabled) {
			syncLiveStage();
		}
		if (!window.__AGY_BOOT_CHECKED__) {
			window.__AGY_BOOT_CHECKED__ = true;
			setTimeout(() => runBootSequence({ force: false }), 120);
		}
		if (!shell.dataset.agyTboMounted) {
			shell.dataset.agyTboMounted = "1";
			scheduleTitleBarSync();
		}
		const sidebarPane = shell.querySelector(
			'[data-testid="sidebar-split"]',
		)?.firstElementChild;
		const sideBody = shell.querySelector('[data-side-panel-body="true"]');
		if (!window.__AGY_SHELL_RO__ && typeof ResizeObserver !== "undefined") {
			const ro = new ResizeObserver(syncShellMetrics);
			ro.__observed = new WeakSet();
			ro.observe(shell);
			ro.__observed.add(shell);
			window.__AGY_SHELL_RO__ = ro;
		}
		const ro = window.__AGY_SHELL_RO__;
		if (ro && sidebarPane && window.__AGY_SIDEBAR_EL__ !== sidebarPane) {
			observeShellChain(ro, shell, sidebarPane);
			window.__AGY_SIDEBAR_EL__ = sidebarPane;
		}
		if (ro && sideBody && window.__AGY_SIDE_EL__ !== sideBody) {
			observeShellChain(ro, shell, sideBody);
			window.__AGY_SIDE_EL__ = sideBody;
		}
		const hasHole =
			document.body.getAttribute("data-has-browser-hole") === "true";
		const sw = sidebarPane
			? Math.round(sidebarPane.getBoundingClientRect().width)
			: 0;
		const hasSide = Boolean(
			sideBody &&
				sideBody.children.length > 0 &&
				getComputedStyle(sideBody).visibility !== "hidden" &&
				sideBody.getBoundingClientRect().left < window.innerWidth - 8,
		);
		const layoutKey = `${window.innerWidth}x${window.innerHeight}|${sw}|${hasHole ? 1 : 0}|${hasSide ? 1 : 0}`;
		if (forceLayout || window.__AGY_LAST_LAYOUT_KEY__ !== layoutKey) {
			window.__AGY_LAST_LAYOUT_KEY__ = layoutKey;
			syncShellMetrics();
		}
	}

	let lastTickRunTs = 0;
	let pendingTickTimer = 0;

	function tick(forceLayout = false) {
		lastTickRunTs = performance.now();
		injectMainSidebarButton();
		injectSettingsModalButton();
		injectSubviewExitButton();
		hookSidebarScroll();
		hookShellMetrics(forceLayout);
		syncHeroGreeting();
		syncComposerMascotInteractive();
		syncComposerCenterMascot();
		syncComposerDuoMascot();
		syncComposerGarland();
		syncModelLabelObserver();
	}

	function scheduleTick(mutations) {
		const hasAttrMutation =
			Array.isArray(mutations) &&
			mutations.some((m) => m.type === "attributes");
		if (hasAttrMutation) {
			if (pendingTickTimer) {
				clearTimeout(pendingTickTimer);
				pendingTickTimer = 0;
			}
			if (!window.__AGY_TICK_RAF__) {
				window.__AGY_TICK_RAF__ = requestAnimationFrame(() => {
					window.__AGY_TICK_RAF__ = 0;
					tick(true);
				});
			}
			return;
		}
		if (window.__AGY_TICK_RAF__ || pendingTickTimer) return;
		const elapsed = performance.now() - lastTickRunTs;
		const delay = elapsed >= 180 ? 0 : Math.round(180 - elapsed);
		if (delay <= 0) {
			window.__AGY_TICK_RAF__ = requestAnimationFrame(() => {
				window.__AGY_TICK_RAF__ = 0;
				tick(false);
			});
		} else {
			pendingTickTimer = setTimeout(() => {
				pendingTickTimer = 0;
				if (!window.__AGY_TICK_RAF__) {
					window.__AGY_TICK_RAF__ = requestAnimationFrame(() => {
						window.__AGY_TICK_RAF__ = 0;
						tick(false);
					});
				}
			}, delay);
		}
	}

	function mountEngine() {
		if (!document.body || !document.head) return;
		window.__AGY_SCROLL_AC__ = new AbortController();
		hookUiInteractionSounds();
		window.addEventListener("load", () => scheduleTitleBarSync(), {
			signal: window.__AGY_SCROLL_AC__.signal,
		});
		window.addEventListener("focus", () => syncTitleBarOverlay(), {
			signal: window.__AGY_SCROLL_AC__.signal,
		});
		document.body.classList.toggle("agy-win-hidden", document.hidden);
		document.addEventListener(
			"visibilitychange",
			() => {
				document.body.classList.toggle("agy-win-hidden", document.hidden);
				const vid = document.getElementById("agy-live-video");
				if (!document.hidden) {
					syncTitleBarOverlay();
					if (vid && getState().hasCustomVideo) vid.play().catch(() => {});
					if (getState().mascotPack === "shin_whip_agy") {
						syncComposerDuoMascot();
					}
				} else {
					if (vid) vid.pause();
					stopDuoWhipLoop();
				}
			},
			{ signal: window.__AGY_SCROLL_AC__.signal },
		);

		document
			.querySelectorAll("[data-agy-scroll-bound]")
			.forEach((el) => delete el.dataset.agyScrollBound);
		document
			.querySelectorAll("[data-agy-tbo-mounted]")
			.forEach((el) => delete el.dataset.agyTboMounted);
		const staleBackdrop = document.getElementById(
			"agy-custom-theme-modal-backdrop",
		);
		if (staleBackdrop) staleBackdrop.remove();
		const staleSidebarBtn = document.getElementById(
			"agy-custom-theme-sidebar-btn",
		);
		if (staleSidebarBtn) staleSidebarBtn.remove();
		const staleSettingsBtn = document.getElementById(
			"agy-custom-theme-settings-btn",
		);
		if (staleSettingsBtn) staleSettingsBtn.remove();
		document
			.querySelectorAll(
				".agy-composer-mascot-hit, #agy-composer-mascot-hit, .agy-composer-garland, #agy-composer-garland, .agy-composer-center-patrol, .agy-composer-center-mascot",
			)
			.forEach((el) => el.remove());
		const staleDuo = document.getElementById("agy-composer-duo");
		if (staleDuo) staleDuo.remove();
		const staleExitBtn = document.getElementById("agy-subview-exit-btn");
		if (staleExitBtn) staleExitBtn.remove();

		window.__AGY_HOLE_EL__ = null;
		window.__AGY_SIDEBAR_EL__ = null;
		window.__AGY_SIDE_EL__ = null;
		applyTheme();

		window.__AGY_MODAL_OBSERVER__ = new MutationObserver(scheduleTick);
		window.__AGY_MODAL_OBSERVER__.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: [
				"data-has-browser-hole",
				"data-browser-hole",
				"data-pane-unfocused",
				"data-split-panes",
			],
		});
		tick();
	}

	if (document.body && document.head) {
		mountEngine();
	} else {
		window.addEventListener("DOMContentLoaded", mountEngine, { once: true });
	}

	return "Antigravity Custom Theme & Live Motion Engine Ready!";
})();
