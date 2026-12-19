#!/usr/bin/env python3
"""
Compile themes/themes.json + engine/core.js into dist/theme_payload.js.
Inlines local SVG and raster wallpaper assets (compressing >2560px rasters to WebP
when Pillow is available) so the CDP runtime payload stays self-contained.
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import mimetypes
import sys
import urllib.parse
from pathlib import Path

ASSET_KEYS = (
    "wallpaper",
    "wallpaperBlink",
    "bootArt",
    "bootVideo",
    "sticker",
    "cornerSvg",
    "aiSticker",
    "composerSticker",
    "composerMascot",
    "workingSticker",
    "garlandLeftCorner",
    "garlandCenter",
    "garlandRightHat",
    "garlandTop",
    "garlandSide",
)
PLACEHOLDER = "/*__THEMES_PLACEHOLDER__*/{}"
SFX_PLACEHOLDER = "/*__UI_SFX_PLACEHOLDER__*/{}"
MASCOT_SPRITE_PLACEHOLDER = "/*__MASCOT_SPRITES_PLACEHOLDER__*/{}"
KONOHA_FONTS_PLACEHOLDER = "/*__KONOHA_FONTS_PLACEHOLDER__*/{}"
MASCOT_SPRITE_MAX_DIM = 320
KONOHA_FONT_FILES = {
    "sedgwick_ave_vi": "assets/fonts/sedgwick_ave_vi.woff2",
    "sedgwick_ave_latin": "assets/fonts/sedgwick_ave_latin.woff2",
    "sedgwick_disp_vi": "assets/fonts/sedgwick_disp_vi.woff2",
    "sedgwick_disp_latin": "assets/fonts/sedgwick_disp_latin.woff2",
}
MASCOT_SPRITE_FILES = {
    "agy_idle": "assets/agy_chibi_idle.webp",
    "agy_panic": "assets/agy_chibi_panic.webp",
    "shin_idle": "assets/shin_whip_idle.webp",
    "shin_crack": "assets/shin_whip_crack.webp",
}
UI_SFX_FILES = {
    "chat-focus": "assets/sfx_chat_focus.mp3",
    "model-open": "assets/sfx_model_open.mp3",
    "model-select": "assets/sfx_model_select.mp3",
    "whip-crack": "assets/sfx_whip_crack.mp3",
    "boot-ignition": "assets/sfx_boot_ignition.mp3",
    "boot-auth": "assets/sfx_boot_auth.mp3",
    "boot-identity": "assets/sfx_boot_identity.mp3",
    "boot-confirm": "assets/sfx_boot_confirm.mp3",
    "boot-verified": "assets/sfx_boot_verified.mp3",
    "boot-welcome": "assets/sfx_boot_welcome.mp3",
    "konoha-boot-ignition": "assets/sfx_konoha_ignition.mp3",
    "konoha-boot-auth": "assets/sfx_konoha_auth.mp3",
    "konoha-boot-identity": "assets/sfx_konoha_identity.mp3",
    "konoha-boot-confirm": "assets/sfx_konoha_confirm.mp3",
    "konoha-boot-welcome": "assets/sfx_konoha_welcome.mp3",
    "konoha-dattebayo": "assets/sfx_konoha_dattebayo.mp3",
    "konoha-chat-focus": "assets/sfx_konoha_chat_focus.mp3",
    "konoha-model-open": "assets/sfx_konoha_model_open.mp3",
    "konoha-model-select": "assets/sfx_konoha_model_select.mp3",
}
DEFAULT_MAX_DIM = 3840
WEBP_QUALITY = 88


def encode_audio(audio_path: Path) -> str:
    raw = audio_path.read_bytes()
    mime, _ = mimetypes.guess_type(str(audio_path))
    if not mime:
        mime = "audio/mpeg"
    return f"data:{mime};base64,{base64.b64encode(raw).decode('ascii')}"


def encode_svg(svg_path: Path) -> str:
    svg_text = svg_path.read_text(encoding="utf-8")
    return "data:image/svg+xml," + urllib.parse.quote(svg_text)


def encode_raster(img_path: Path, max_dim: int) -> str:
    try:
        from PIL import Image, ImageOps
    except ImportError:
        raw = img_path.read_bytes()
        mime, _ = mimetypes.guess_type(str(img_path))
        if not mime:
            mime = "image/png"
        if len(raw) > 2 * 1024 * 1024:
            print(
                f"[build_payload] Warning: Pillow not installed; embedding raw {img_path.name} "
                f"({len(raw) // 1024} KB). Install Pillow to auto-compress to 2K WebP.",
                file=sys.stderr,
            )
        return f"data:{mime};base64,{base64.b64encode(raw).decode('ascii')}"

    with Image.open(img_path) as img:
        img = ImageOps.exif_transpose(img)
        has_alpha = img.mode in ("RGBA", "LA", "PA") or (
            img.mode == "P" and "transparency" in img.info
        )
        img = img.convert("RGBA" if has_alpha else "RGB")

        w, h = img.size
        longest = max(w, h)
        if max_dim > 0 and longest > max_dim:
            scale = max_dim / float(longest)
            new_size = (max(1, int(round(w * scale))), max(1, int(round(h * scale))))
            resample = getattr(getattr(Image, "Resampling", Image), "LANCZOS")
            img = img.resize(new_size, resample)

        # Keep existing small WebP bytes untouched if already within budget and not resized.
        if img_path.suffix.lower() == ".webp" and longest <= max_dim:
            raw = img_path.read_bytes()
            if len(raw) <= 1.2 * 1024 * 1024:
                return f"data:image/webp;base64,{base64.b64encode(raw).decode('ascii')}"

        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=WEBP_QUALITY, method=4)
        encoded = base64.b64encode(buf.getvalue()).decode("ascii")
        return f"data:image/webp;base64,{encoded}"


def resolve_asset_value(value: object, themes_dir: Path, max_dim: int) -> object:
    if not isinstance(value, str):
        return value
    trimmed = value.strip()
    if (
        not trimmed
        or trimmed.startswith("data:")
        or trimmed.startswith("http://")
        or trimmed.startswith("https://")
    ):
        return trimmed

    asset_path = Path(trimmed)
    if not asset_path.is_absolute():
        asset_path = (themes_dir / asset_path).resolve()
    if not asset_path.is_file():
        raise FileNotFoundError(
            f"Theme asset not found: {trimmed} (resolved: {asset_path})"
        )

    suffix = asset_path.suffix.lower()
    if suffix == ".svg":
        return encode_svg(asset_path)
    if suffix in (".mp4", ".webm"):
        raw_bytes = asset_path.read_bytes()
        if len(raw_bytes) > 512 * 1024:
            return trimmed.replace("\\", "/")
        mime = "video/mp4" if suffix == ".mp4" else "video/webm"
        return f"data:{mime};base64,{base64.b64encode(raw_bytes).decode('ascii')}"
    return encode_raster(asset_path, max_dim)


def build_payload(
    themes_path: Path, engine_path: Path, out_path: Path, max_dim: int
) -> None:
    if not themes_path.is_file():
        raise FileNotFoundError(f"themes.json not found: {themes_path}")
    if not engine_path.is_file():
        raise FileNotFoundError(f"core.js not found: {engine_path}")

    themes_raw = json.loads(themes_path.read_text(encoding="utf-8"))
    if not isinstance(themes_raw, dict) or not themes_raw:
        raise ValueError(
            "themes.json must be a non-empty JSON object keyed by theme name."
        )

    themes_dir = themes_path.parent
    resolved_themes: dict[str, dict] = {}
    for name, cfg in themes_raw.items():
        if not isinstance(cfg, dict):
            raise ValueError(f"Theme '{name}' must be a JSON object.")
        copied = dict(cfg)
        for key in ASSET_KEYS:
            if key in copied:
                copied[key] = resolve_asset_value(copied[key], themes_dir, max_dim)
        resolved_themes[name] = copied

    import re

    engine_src = engine_path.read_text(encoding="utf-8")
    pattern = re.compile(r"/\*__THEMES_PLACEHOLDER__\*/\s*\{\s*\}")
    matches = pattern.findall(engine_src)
    if len(matches) != 1:
        raise ValueError(
            f"Expected exactly 1 '/*__THEMES_PLACEHOLDER__*/{{}}' placeholder in {engine_path}, found {len(matches)}."
        )

    themes_json = json.dumps(resolved_themes, ensure_ascii=False)
    compiled = pattern.sub(lambda _: themes_json, engine_src, count=1)

    resolved_sfx: dict[str, str] = {}
    sfx_bytes = 0
    for sfx_key, rel_path in UI_SFX_FILES.items():
        sfx_path = (themes_dir / rel_path).resolve()
        if sfx_path.is_file():
            sfx_bytes += sfx_path.stat().st_size
            resolved_sfx[sfx_key] = encode_audio(sfx_path)

    sfx_pattern = re.compile(r"/\*__UI_SFX_PLACEHOLDER__\*/\s*\{\s*\}")
    sfx_matches = sfx_pattern.findall(compiled)
    if len(sfx_matches) > 1:
        raise ValueError(
            f"Expected at most 1 '/*__UI_SFX_PLACEHOLDER__*/{{}}' placeholder in {engine_path}, found {len(sfx_matches)}."
        )
    if len(sfx_matches) == 1:
        sfx_json = json.dumps(resolved_sfx, ensure_ascii=False)
        compiled = sfx_pattern.sub(lambda _: sfx_json, compiled, count=1)

    resolved_sprites: dict[str, str] = {}
    sprite_bytes = 0
    for sp_key, rel_path in MASCOT_SPRITE_FILES.items():
        sp_path = (themes_dir / rel_path).resolve()
        if sp_path.is_file():
            sprite_bytes += sp_path.stat().st_size
            resolved_sprites[sp_key] = encode_raster(sp_path, MASCOT_SPRITE_MAX_DIM)

    sprite_pattern = re.compile(r"/\*__MASCOT_SPRITES_PLACEHOLDER__\*/\s*\{\s*\}")
    sprite_matches = sprite_pattern.findall(compiled)
    if len(sprite_matches) > 1:
        raise ValueError(
            f"Expected at most 1 '/*__MASCOT_SPRITES_PLACEHOLDER__*/{{}}' placeholder in {engine_path}, found {len(sprite_matches)}."
        )
    if len(sprite_matches) == 1:
        sprite_json = json.dumps(resolved_sprites, ensure_ascii=False)
        compiled = sprite_pattern.sub(lambda _: sprite_json, compiled, count=1)

    resolved_fonts: dict[str, str] = {}
    font_bytes = 0
    for font_key, rel_path in KONOHA_FONT_FILES.items():
        font_path = (themes_dir / rel_path).resolve()
        if font_path.is_file():
            raw_font = font_path.read_bytes()
            font_bytes += len(raw_font)
            resolved_fonts[font_key] = (
                f"data:font/woff2;base64,{base64.b64encode(raw_font).decode('ascii')}"
            )

    font_pattern = re.compile(r"/\*__KONOHA_FONTS_PLACEHOLDER__\*/\s*\{\s*\}")
    font_matches = font_pattern.findall(compiled)
    if len(font_matches) > 1:
        raise ValueError(
            f"Expected at most 1 '/*__KONOHA_FONTS_PLACEHOLDER__*/{{}}' placeholder in {engine_path}, found {len(font_matches)}."
        )
    if len(font_matches) == 1:
        font_json = json.dumps(resolved_fonts, ensure_ascii=False)
        compiled = font_pattern.sub(lambda _: font_json, compiled, count=1)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.with_suffix(".tmp")
    tmp_path.write_text(compiled, encoding="utf-8")
    tmp_path.replace(out_path)

    size_kb = out_path.stat().st_size / 1024.0
    print(
        f"[build_payload] Built {out_path} ({size_kb:.1f} KB) with {len(resolved_themes)} theme(s): "
        + ", ".join(resolved_themes.keys())
        + f" | {len(resolved_sfx)} UI SFX ({sfx_bytes / 1024.0:.1f} KB raw)"
        + f" | {len(resolved_sprites)} mascot sprites ({sprite_bytes / 1024.0:.1f} KB raw)"
        + f" | {len(resolved_fonts)} fonts ({font_bytes / 1024.0:.1f} KB raw)"
    )


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(
        description="Compile themes.json + engine/core.js -> dist/theme_payload.js"
    )
    parser.add_argument(
        "--themes", type=Path, default=repo_root / "themes" / "themes.json"
    )
    parser.add_argument("--engine", type=Path, default=repo_root / "engine" / "core.js")
    parser.add_argument(
        "--out", type=Path, default=repo_root / "dist" / "theme_payload.js"
    )
    parser.add_argument("--max-dim", type=int, default=DEFAULT_MAX_DIM)
    args = parser.parse_args()

    build_payload(args.themes, args.engine, args.out, args.max_dim)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
