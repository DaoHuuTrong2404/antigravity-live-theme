# Antigravity Live Theme v2.0 — 10 Animated Themes & Boot OS

Bộ giao diện động **60fps Zero-Lag** cho **Google Antigravity IDE / Manager** (kèm chuẩn **AI Agent Skill `SKILL.md`**):
- **10 Presets Tích Hợp Sẵn:** `Gilded Kintsugi`, `Tawa Winter Live`, `Naruto Kurama`, `Twilight Alley`, `Jade Horizon`, `Aero Obsidian`, `Christmas Lantern`, `Shinchan Live`, `WLOP Cosmic`, và `Midnight Obsidian`.
- **6-Stage Sci-Fi & Konoha Boot OS:** Màn hình khởi động xác thực 6 bước (`Authorization` → `Identity Check` → `Permission Stream` → `Orbital Verify` → `Welcome`) + **video boot `.mp4` (Range HTTP Media Server cục bộ)** + âm thanh SFX tích hợp + nút `SKIP ›` (`Esc`).
- **1px Sobel Sketch-to-Iris Reveal:** Tự động tách nét vẽ phác thảo 1px thời gian thực từ bất kỳ ảnh/video nào rồi bung vòng tròn `mask-image` mượt mà mở ra không gian làm việc.
- **Live2D Eye-Blink, Chibi Stickers & Font Việt Hóa:** Nhân vật chớp mắt tự nhiên, sticker động góc chat/composer, font Sedgwick Ave Việt hóa nhúng sẵn (`woff2`), tuyết rơi 3 lớp, hỗ trợ tải thẳng video nền `.mp4` / `.webm` (lưu trong `IndexedDB`, tự động về `0% GPU` khi thu nhỏ cửa sổ).
- **Zero Live Blur (Cuộn code mượt 120fps) & Split-Browser Safe:** Không dùng `backdrop-filter: blur()` gây tụt FPS trên Electron; tự động cắt lỗ trong suốt khi mở trình duyệt chia đôi màn hình.

---

## Ảnh chụp thực tế (Live Screenshots)

| 1. Xác minh danh tính (Boot Stage 2) | 2. Phác thảo viền 1px → Bung vòng tròn Iris |
| :---: | :---: |
| ![Boot Identity](docs/screenshots/boot_identity.png) | ![Sketch to Iris](docs/screenshots/sketch_iris.png) |

| 3. Màn hình chính (Tuyết rơi 60fps + Chớp mắt Live2D) | 4. Bảng điều khiển Custom Theme & Motion Studio |
| :---: | :---: |
| ![Live Workspace](docs/screenshots/live_workspace.png) | ![Theme Studio](docs/screenshots/theme_studio.png) |

---

## Yêu cầu duy nhất (Prerequisites)

- **Windows 10 / 11** (hoặc macOS / Linux) đã cài **Antigravity**.
- **Node.js >= 22** (kiểm tra bằng `node -v`; nếu chưa có thì tải bản LTS tại https://nodejs.org — *không cần `npm install`, không cần Python vì gói đã build sẵn `dist/theme_payload.js`*).

---

## Cách cài đặt 1 chạm cho Windows (Khuyên dùng)

### Cách A — Tải ZIP hoặc Clone rồi bấm đúp 1 file duy nhất
1. Tải bản **`antigravity-live-theme-v2.0.zip`** trong mục **Releases** (hoặc clone repo):
   ```powershell
   git clone https://github.com/DaoHuuTrong2404/antigravity-live-theme.git
   cd antigravity-live-theme
   ```
2. Giải nén rồi bấm đúp trực tiếp vào file **`CAI-DAT-1-CHAM.bat`** (hoặc chạy lệnh bên dưới trong PowerShell):
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\install-win.ps1 -Relaunch
   ```
   **Script sẽ tự động làm hết 100%:**
   - Chép bộ theme & skill (kèm đủ 67 assets, SFX, font và video boot) vào `~/.gemini/config/skills/antigravity-custom-theme` (xóa thư mục tải về cũng không mất theme).
   - Tự động gắn cờ mở cổng CDP (`--remote-debugging-port=0 --remote-allow-origins=*`) vào các shortcut Antigravity (Desktop, Start Menu, Taskbar).
   - Đăng ký daemon chạy ngầm (kèm local HTTP Range media server `127.0.0.1` cho `.mp4`) cùng Windows Task Scheduler / Startup.
   - Tự tắt tiến trình Antigravity chạy ngầm dưới khay hệ thống (System Tray) và mở lại Antigravity kèm theme mới ngay lập tức!

### Cách B — Cài trên macOS / Linux
```bash
git clone https://github.com/DaoHuuTrong2404/antigravity-live-theme.git ~/.gemini/config/skills/antigravity-custom-theme
cd ~/.gemini/config/skills/antigravity-custom-theme
bash scripts/install-unix.sh
# Mở lại Antigravity kèm cờ: --remote-debugging-port=0 --remote-allow-origins=*
```

---

## Tùy chỉnh trực tiếp trong Antigravity

Sau khi cài xong, nhìn thanh bên trái của Antigravity (ngay dưới mục `Customizations`) sẽ có nút **`✨ Custom theme`**:
- Chuyển tức thì giữa **10 Presets**: `Tawa Winter Live`, `Gilded Kintsugi`, `Naruto Kurama`, `Twilight Alley`, `Jade Horizon`, `Aero Obsidian`, `Christmas Lantern`, `Shinchan Live`, `WLOP Cosmic`, `Midnight Obsidian`.
- Đổi **Operator Name** (`SENSEI`), **UID** (`0042`), và **Câu chào giữa màn hình chính** (tự động highlight theo đúng `Operator Name`).
- Bấm **`Upload Video (.mp4/.webm)`** hoặc **`Upload Image`** để thay bất kỳ hình nền động Wallpaper Engine / TikTok nào của riêng bạn.
- Chuyển chế độ Boot Intro (`Interactive` | `Auto-Play` | `Off`), bật/tắt SFX UI & âm thanh boot, hoặc bấm **`▶ Replay Boot Intro`** / **`✨ Test Sketch-to-Iris`** để xem lại hiệu ứng bất cứ lúc nào.

---

## Gỡ cài đặt sạch sẽ 1 chạm (Uninstall)

Bấm đúp vào **`GO-CAI-DAT.bat`** (hoặc chạy `node scripts/uninstall.js`): tự động dừng daemon nền, gỡ tác vụ khởi động cùng Windows và trả giao diện Antigravity về mặc định ngay lập tức mà không đụng tới bất kỳ file hệ thống nào của Antigravity.

## Rebuild payload (Dành cho người tự thêm theme)

```powershell
python scripts/build_payload.py
node --check dist/theme_payload.js
```

## License

MIT
