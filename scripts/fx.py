#!/usr/bin/env python3
"""Commercial-safe viral post-render & talking-head effects engine (Pillow + ffmpeg).

100% original MIT-compatible code, deterministic, zero numpy/cv2 required:
  python3 scripts/fx.py --list
  python3 scripts/fx.py orbit in.mp4 out.mp4 --start 1.0 --end 4.0
  python3 scripts/fx.py --cartoon --plan effects.json in.mp4 out.mp4
  python3 scripts/fx.py --cartoon --plan effects.json in.mp4 check.png --still 1.5,3.5
"""
import argparse
import json
import math
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

_BROLL_CACHE: dict[tuple[str, int, int], tuple[float, list[Image.Image]]] = {}

ROOT = Path(__file__).resolve().parent.parent
FONTS_DIR = ROOT / "fonts"
FONT_MAP = {
    "bold": "ArchivoBlack-Regular.ttf",
    "anton": "Anton-Regular.ttf",
    "ui": "Inter.ttf",
    "mont": "Montserrat.ttf",
    "serif": "InstrumentSerif-Italic.ttf",
    "didone": "PlayfairDisplay.ttf",
    "didonei": "PlayfairDisplay-Italic.ttf",
    "mono": "SpaceMono-Bold.ttf",
    "hand": "PermanentMarker-Regular.ttf",
}

EFFECT_META = {
    # Camera & Cutouts
    "locked-on": ("camera", "Smooth subject lock-on zoom + vignette focus"),
    "lean-in": ("camera", "Suspenseful ease-in push toward subject"),
    "slow-push": ("camera", "Gentle documentary push-in"),
    "speed-ramp": ("camera", "Dynamic zoom-punch ramp on transition"),
    "over-the-shoulder-zoom": ("camera", "Asymmetric corner zoom framing"),
    "orbit": ("camera", "Orbiting luminous nodes around upper frame"),
    "carousel-spin": ("camera", "3D perspective rotating card carousel"),
    "logo-pop": ("camera", "Pop-in floating brand/icon badges"),
    "rabbit-hole": ("camera", "Concentric tunnel rings pulling into center"),
    "dot-reveal": ("camera", "Halftone dot-grid transition reveal"),
    "match-cut": ("camera", "Crisp geometric match-cut reticle + flash"),
    # Behind-Head / Upper-Frame Typography & Worlds
    "backdrop-word": ("type", "Giant bold background word banner"),
    "spotlight": ("type", "Dramatic overhead spotlight beam + title"),
    "glitter-spotlight": ("type", "Spotlight beam + deterministic sparkle motes"),
    "red-collage": ("type", "Crimson documentary collage strip + bold word"),
    "pastel-word": ("type", "Soft pastel pill word card"),
    "huge-strike": ("type", "Bold headline with animated red strikethrough"),
    "crayon-write": ("type", "Handwritten marker/crayon callout + underline"),
    "fire-word": ("type", "Warm multi-layer ember glow headline + rising sparks"),
    "knockout-text": ("type", "High-contrast dark bar knockout headline"),
    "confetti-slam": ("type", "Slamming payoff title + deterministic confetti burst"),
    "led-sign": ("type", "Glowing LED dot-matrix ticker banner"),
    "cover-star": ("type", "Magazine cover frame + masthead + barcode"),
    # Glass Widgets, UI & Proof Cards
    "glass-widgets": ("ui", "3-tile frosted glass metric widget stack"),
    "liquid-glass-graph": ("ui", "Frosted glass animated trend line card"),
    "apple-toggles": ("ui", "Animated ON/OFF pill toggle switches"),
    "checklist": ("ui", "Animated checklist card with checkmarks"),
    "todo": ("ui", "Clean To-Do card with completed items"),
    "messages": ("ui", "Stacked iMessage-style blue/gray chat bubbles"),
    "comment-box": ("ui", "Social comment card with avatar & likes"),
    "tap": ("ui", "Interactive tap/follow pill with animated cursor"),
    "headline-wall": ("ui", "Layered angled news headline clippings"),
    "headline-box": ("ui", "Newspaper masthead + highlighted headline box"),
    "split-headline": ("ui", "Two-tone split headline banner"),
    "profile-wall": ("ui", "3-card creator/profile grid"),
    "place-in-grid": ("ui", "Framed 3x3 editorial grid with active cell"),
    "broll-split": ("ui", "Upper split-panel callout frame"),
    "phone-fan": ("ui", "3 fanned tilted mobile UI cards"),
    "fan-build": ("ui", "3 fanned tilted deal/proof cards"),
    "tier-list": ("ui", "S/A/B colored tier ranking card"),
    "the-bill": ("ui", "Paper receipt with serrated edge & itemized total"),
    "timeline": ("ui", "Animated milestone timeline bar with nodes"),
    "wave-trim": ("ui", "Audio waveform bars with trim bracket handles"),
    "select-resize": ("ui", "Selection bounding box with corner handles"),
    "tape-label": ("ui", "Torn-edge masking-tape pinned label"),
    "check-pills": ("ui", "Row of verified checkmark pills"),
    # Grades & Graphic Overlays
    "moody": ("grade", "Deep cinematic contrast + cool shadow grade"),
    "swipe": ("grade", "Directional swipe wipe bar"),
    "pause-point": ("grade", "Dimmed freeze/pause badge + focus ring"),
    "uninstall": ("grade", "System uninstall confirmation dialog"),
    "reel-frame": ("grade", "Camera viewfinder + REC timecode frame"),
    "shortcut-rain": ("grade", "Falling 3D-beveled keyboard keycaps"),
    "reject-stamp": ("grade", "Tilted double-border ink stamp slam"),
    "countdown-flip": ("grade", "Split-flap flip-clock countdown badge"),
    "scribble": ("grade", "Hand-drawn animated scribble ring"),
    "noise": ("grade", "Subtle deterministic film grain + vignette"),
    "lineup": ("grade", "Studio height-chart horizontal backdrop lines"),
}

ALIASES = {
    "the-noise": "noise", "the-lineup": "lineup", "bill": "the-bill", "to-do": "todo",
    "the-todo": "todo", "the-to-do": "todo", "the-tap": "tap", "follow": "tap",
    "comment": "comment-box", "pause": "pause-point", "pause-and-point": "pause-point",
    "backdrop": "backdrop-word", "stamp": "reject-stamp", "countdown": "countdown-flip",
    "cover": "cover-star", "rain": "shortcut-rain", "glass": "glass-widgets",
    "widgets": "glass-widgets", "collage": "red-collage", "split": "split-headline",
    "pastel": "pastel-word", "pills": "check-pills", "auto-edit": "timeline",
    "headline": "headline-box", "wall": "profile-wall", "tiers": "tier-list",
    "tier": "tier-list", "broll": "broll-split", "b-roll": "broll-split",
    "fan": "phone-fan", "dots": "dot-reveal", "headlines": "headline-wall",
    "tasks": "checklist", "liquid-glass": "liquid-glass-graph", "glass-graph": "liquid-glass-graph",
    "carousel": "carousel-spin", "match": "match-cut", "toggles": "apple-toggles",
    "led": "led-sign", "push": "slow-push", "push-in": "slow-push",
    "ots": "over-the-shoulder-zoom", "shoulder-zoom": "over-the-shoulder-zoom",
    "corner-zoom": "over-the-shoulder-zoom", "tape": "tape-label",
    "select": "select-resize", "resize": "select-resize", "trim": "wave-trim",
    "strike": "huge-strike", "crayon": "crayon-write", "deal": "fan-build",
    "imessage": "messages", "texts": "messages", "notifications": "messages",
    "grid": "place-in-grid", "profile-grid": "place-in-grid", "fire": "fire-word",
    "knockout": "knockout-text", "logos": "logo-pop", "logo-orbit": "logo-pop",
    "confetti": "confetti-slam", "ramp": "speed-ramp", "speed": "speed-ramp",
    "glitter": "glitter-spotlight",
}


def resolve_fx(name: str) -> str:
    key = ALIASES.get(name.strip().lower(), name.strip().lower())
    if key not in EFFECT_META:
        raise SystemExit(f"Unknown effect '{name}'. Run `python3 scripts/fx.py --list`.")
    return key


def clamp(v: float, a: float = 0.0, b: float = 1.0) -> float:
    return max(a, min(b, v))


def ease_out(u: float) -> float:
    u = clamp(u)
    return 1.0 - (1.0 - u) ** 3


def ease_in_out(u: float) -> float:
    u = clamp(u)
    return 4 * u * u * u if u < 0.5 else 1 - ((-2 * u + 2) ** 3) / 2


def spring_pop(u: float) -> float:
    u = clamp(u)
    if u in (0.0, 1.0):
        return u
    return 1.0 + math.exp(-7.0 * u) * (-math.cos(14.0 * u))


def det_rand(seed: int) -> float:
    x = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
    x ^= (x >> 15)
    x = (x * 2246822519) & 0xFFFFFFFF
    return ((x ^ (x >> 13)) & 0xFFFFFFFF) / 4294967295.0


def load_font(style: str, size: int) -> ImageFont.FreeTypeFont:
    for p in (FONTS_DIR / FONT_MAP.get(style, "Inter.ttf"), ROOT / "templates/public/fonts/Poppins-Bold.ttf", Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf")):
        if p.exists():
            return ImageFont.truetype(str(p), max(10, int(size)))
    return ImageFont.load_default()


def hex_rgba(h: str, alpha: int = 255) -> tuple[int, int, int, int]:
    s = h.lstrip("#")
    if len(s) == 3:
        s = "".join(c * 2 for c in s)
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), alpha)


def zoom_crop(im: Image.Image, scale: float, cx: float = 0.5, cy: float = 0.42) -> Image.Image:
    if abs(scale - 1.0) < 1e-3:
        return im
    w, h = im.size
    cw, ch = max(2, int(w / scale)), max(2, int(h / scale))
    x0 = int(clamp(cx * w - cw / 2, 0, w - cw))
    y0 = int(clamp(cy * h - ch / 2, 0, h - ch))
    return im.crop((x0, y0, x0 + cw, y0 + ch)).resize((w, h), Image.Resampling.BICUBIC)


def draw_vignette(w: int, h: int, strength: int = 120) -> Image.Image:
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for i in range(10):
        a = int(strength * ((i + 1) / 10) ** 2 * 0.28)
        pad = int(min(w, h) * 0.025 * (9 - i))
        d.rectangle([pad, pad, w - pad, h - pad], outline=(10, 8, 16, a), width=max(4, int(min(w, h) * 0.03)))
    return ov


def draw_shadow_card(ov: Image.Image, box: tuple[int, int, int, int], radius: int, fill: tuple, border: tuple | None = None, shadow: int = 14) -> None:
    x0, y0, x1, y1 = box
    sh = Image.new("RGBA", ov.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([x0, y0 + 10, x1, y1 + 10], radius=radius, fill=(0, 0, 0, 125))
    ov.alpha_composite(sh.filter(ImageFilter.GaussianBlur(shadow)))
    ImageDraw.Draw(ov).rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=fill, outline=border, width=2 if border else 0)


def draw_frosted_card(base: Image.Image, ov: Image.Image, box: tuple[int, int, int, int], radius: int, tint: tuple, border: tuple | None = None, mask_alpha: int = 255) -> None:
    """Real frosted-glass backdrop blur cropped from base behind the card."""
    x0, y0, x1, y1 = box
    draw_shadow_card(ov, box, radius, (0, 0, 0, 0), shadow=14)
    crop = base.crop((max(0, x0), max(0, y0), min(base.width, x1), min(base.height, y1))).filter(ImageFilter.GaussianBlur(14))
    glass = Image.new("RGBA", crop.size, tint)
    crop = Image.alpha_composite(crop.convert("RGBA"), glass)
    mask = Image.new("L", crop.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, crop.width - 1, crop.height - 1], radius=radius, fill=clamp_int(mask_alpha))
    ov.paste(crop, (max(0, x0), max(0, y0)), mask)
    if border:
        ImageDraw.Draw(ov).rounded_rectangle([x0, y0, x1, y1], radius=radius, outline=border, width=2)


def clamp_int(v: int) -> int:
    return max(0, min(255, int(v)))


def get_broll_frame(clip_path: str, rel_t: float, size: tuple[int, int], still_mode: bool) -> Image.Image | None:
    """Decode B-roll clip once into bounded RGB cache for video renders, or grab 1 frame in --still mode."""
    p = Path(clip_path)
    if not p.exists():
        return None
    tw, th = size
    if still_mode:
        with tempfile.TemporaryDirectory() as td:
            fp = Path(td) / "broll.png"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{max(0.0, rel_t):.3f}", "-i", str(p), "-frames:v", "1", str(fp)], check=False)
            return Image.open(fp).convert("RGBA").resize((tw, th), Image.Resampling.BICUBIC) if fp.exists() else None
    key = (str(p.resolve()), tw, th)
    if key not in _BROLL_CACHE:
        if len(_BROLL_CACHE) >= 2:
            _BROLL_CACHE.pop(next(iter(_BROLL_CACHE)))
        _, _, cfps, cdur = probe_video(p)
        n_max = max(1, min(int(round(min(cdur, 8.0) * cfps)), 240))
        proc = subprocess.Popen(
            ["ffmpeg", "-v", "error", "-i", str(p), "-vf", f"scale={tw}:{th}:force_original_aspect_ratio=increase,crop={tw}:{th}", "-frames:v", str(n_max), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
            stdout=subprocess.PIPE,
        )
        frames, fb = [], tw * th * 3
        while len(frames) < n_max:
            buf = proc.stdout.read(fb)
            if len(buf) < fb:
                break
            frames.append(Image.frombytes("RGB", (tw, th), buf))
        proc.stdout.close()
        proc.wait()
        _BROLL_CACHE[key] = (cfps, frames)
    cfps, frames = _BROLL_CACHE[key]
    if not frames:
        return None
    return frames[int(max(0.0, rel_t) * cfps) % len(frames)].convert("RGBA")


def paste_rotated(ov: Image.Image, card: Image.Image, cx: int, cy: int, deg: float) -> None:
    rot = card.rotate(deg, expand=True, resample=Image.Resampling.BICUBIC)
    ov.alpha_composite(rot, (cx - rot.width // 2, cy - rot.height // 2))


def render_camera(base: Image.Image, ov: Image.Image, name: str, u: float, in_p: float, alpha: float, anchor_y: float, accent: tuple, text: str) -> Image.Image | None:
    w, h = base.size
    if name in {"locked-on", "lean-in", "slow-push", "speed-ramp", "over-the-shoulder-zoom"}:
        cx = 0.62 if name == "over-the-shoulder-zoom" else 0.5
        cy = 0.36
        sc = (1.0 + 0.24 * math.sin(math.pi * ease_in_out(u))) if name == "speed-ramp" else \
             (1.0 + 0.10 * ease_in_out(u)) if name == "slow-push" else \
             (1.0 + 0.18 * ease_out(u)) if name == "lean-in" else \
             (1.0 + 0.15 * ease_out(min(1.0, u * 1.4)))
        out = zoom_crop(base, sc, cx=cx, cy=cy)
        if name == "locked-on":
            out.alpha_composite(draw_vignette(w, h, int(130 * alpha)))
        return out

    d = ImageDraw.Draw(ov)
    cx, cy = w // 2, int(h * anchor_y)
    if name in {"orbit", "carousel-spin", "logo-pop"}:
        cnt = 5 if name == "orbit" else 3
        rx, ry = int(w * 0.28), int(h * 0.065)
        items = []
        for i in range(cnt):
            ang = u * 2.0 * math.pi + (i / cnt) * 2.0 * math.pi
            depth = math.sin(ang)
            items.append((depth, i, ang))
        for depth, i, ang in sorted(items):
            px, py = int(cx + math.cos(ang) * rx), int(cy + depth * ry)
            sc = 0.78 + 0.32 * ((depth + 1) / 2)
            if name == "carousel-spin":
                cw, ch = int(w * 0.22 * sc), int(h * 0.12 * sc)
                draw_shadow_card(ov, (px - cw // 2, py - ch // 2, px + cw // 2, py + ch // 2), 18, (255, 255, 255, int(242 * alpha)), border=accent)
                d.text((px, py), f"#{i + 1}", anchor="mm", font=load_font("bold", int(cw * 0.32)), fill=(22, 22, 30, int(255 * alpha)))
            else:
                rad = int(30 * sc * in_p)
                d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=(255, 255, 255, int(240 * alpha)), outline=accent, width=4)
                d.text((px, py), ["★", "⚡", "✓", "●", "◆"][i % 5], anchor="mm", font=load_font("bold", int(rad * 0.85)), fill=(22, 22, 30, int(255 * alpha)))
    elif name == "rabbit-hole":
        for k in range(6):
            rr = int((min(w, h) * (0.12 + k * 0.085)) * (1.0 - 0.18 * u))
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(255, 255, 255, int((195 - k * 25) * alpha)), width=4)
    elif name == "dot-reveal":
        step = max(24, int(w / 14))
        rad = int(step * 0.3 * (1.0 - u))
        if rad > 1:
            for gx in range(step // 2, w, step):
                for gy in range(step // 2, int(h * 0.44), step):
                    d.ellipse([gx - rad, gy - rad, gx + rad, gy + rad], fill=(18, 16, 26, int(215 * alpha)))
    elif name == "match-cut":
        sz = int(w * 0.22 * in_p)
        d.rounded_rectangle([cx - sz, cy - sz, cx + sz, cy + sz], radius=18, outline=accent, width=6)
        d.line([(cx - sz - 24, cy), (cx + sz + 24, cy)], fill=accent, width=3)
        d.line([(cx, cy - sz - 24), (cx, cy + sz + 24)], fill=accent, width=3)
    return None


def render_type(ov: Image.Image, name: str, u: float, in_p: float, alpha: float, anchor_y: float, accent: tuple, text: str, fx: dict) -> None:
    w, h = ov.size
    d = ImageDraw.Draw(ov)
    cx, cy = w // 2, int(h * anchor_y)
    f_big = load_font("hand" if name == "crayon-write" else "anton" if name in {"backdrop-word", "knockout-text", "confetti-slam", "fire-word"} else "bold", int(w * 0.086))

    if name in {"spotlight", "glitter-spotlight"}:
        d.polygon([(cx - int(w * 0.08), 0), (cx + int(w * 0.08), 0), (cx + int(w * 0.42), int(h * 0.46)), (cx - int(w * 0.42), int(h * 0.46))], fill=(255, 240, 185, int(68 * alpha)))
        if name == "glitter-spotlight":
            for i in range(32):
                sx = int(w * (0.14 + 0.72 * det_rand(i + 11)))
                sy = int(h * (0.04 + 0.36 * det_rand(i + 97)))
                sr = int(3 + 5 * abs(math.sin(u * 6 + i)))
                d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(255, 246, 200, int(225 * alpha)))
    elif name == "red-collage":
        strip = Image.new("RGBA", (int(w * 0.86), 130), (175, 28, 36, int(232 * alpha)))
        sd = ImageDraw.Draw(strip)
        sd.rectangle([0, 0, strip.width - 1, strip.height - 1], outline=(255, 225, 200, int(140 * alpha)), width=3)
        paste_rotated(ov, strip, cx, cy, -2.5)
    elif name == "pastel-word":
        draw_shadow_card(ov, (int(w * 0.14), cy - 58, int(w * 0.86), cy + 58), 32, (245, 224, 255, int(244 * alpha)))
    elif name == "knockout-text":
        d.rectangle([int(w * 0.08), cy - 64, int(w * 0.92), cy + 64], fill=(16, 14, 22, int(238 * alpha)))
    elif name == "fire-word":
        glow = Image.new("RGBA", ov.size, (0, 0, 0, 0))
        ImageDraw.Draw(glow).text((cx, cy), text, anchor="mm", font=f_big, fill=(255, 95, 20, int(220 * alpha)))
        ov.alpha_composite(glow.filter(ImageFilter.GaussianBlur(14)))
        for i in range(20):
            ex = int(cx + (det_rand(i * 7 + 3) - 0.5) * w * 0.55)
            ey = int(cy + 40 - (u * 140 + det_rand(i * 11) * 80) % 140)
            d.ellipse([ex - 4, ey - 4, ex + 4, ey + 4], fill=(255, 205, 70, int(220 * alpha)))
    elif name == "led-sign":
        draw_shadow_card(ov, (int(w * 0.08), cy - 58, int(w * 0.92), cy + 58), 16, (12, 16, 20, int(244 * alpha)), border=accent)
        for gx in range(int(w * 0.10), int(w * 0.90), 14):
            for gy in range(cy - 48, cy + 48, 14):
                d.ellipse([gx, gy, gx + 4, gy + 4], fill=(255, 255, 255, int(22 * alpha)))
    elif name == "cover-star":
        d.rectangle([28, 28, w - 28, h - 28], outline=(255, 255, 255, int(220 * alpha)), width=6)
        mh = str(fx.get("masthead", "SPECIAL ISSUE"))
        if mh.upper() != text.upper():
            d.text((cx, 72), mh, anchor="mm", font=load_font("didone", int(w * 0.042)), fill=(255, 255, 255, int(225 * alpha)))
            cy = max(cy, 170)
        for bx in range(w - 160, w - 54, 7):
            d.rectangle([bx, h - 110, bx + (3 if bx % 2 == 0 else 5), h - 54], fill=(255, 255, 255, int(220 * alpha)))
    elif name == "confetti-slam":
        cols = [(255, 90, 95), (255, 202, 58), (138, 201, 38), (25, 130, 196)]
        for i in range(40):
            px = int(cx + (det_rand(i * 3 + 1) - 0.5) * w * 0.85 * ease_out(u))
            py = int(cy + (det_rand(i * 5 + 2) - 0.5) * h * 0.34 * ease_out(u) + 75 * u * u)
            d.rectangle([px - 7, py - 4, px + 7, py + 4], fill=cols[i % 4] + (int(240 * alpha),))

    txt_col = (24, 20, 32, int(255 * alpha)) if name == "pastel-word" else (255, 232, 165, int(255 * alpha)) if name == "fire-word" else (255, 255, 255, int(255 * alpha))
    d.text((cx + 3, cy + 4), text, anchor="mm", font=f_big, fill=(0, 0, 0, int(170 * alpha)))
    d.text((cx, cy), text, anchor="mm", font=f_big, fill=accent if name == "led-sign" else txt_col)
    if name == "huge-strike":
        d.line([(int(w * 0.14), cy), (int(w * 0.14 + w * 0.72 * ease_out(u)), cy)], fill=(235, 45, 55, int(255 * alpha)), width=12)
    elif name == "crayon-write":
        uy = cy + int(w * 0.05)
        d.line([(int(w * 0.18), uy), (int(w * 0.18 + w * 0.64 * ease_out(u)), uy + 4)], fill=(250, 204, 21, int(240 * alpha)), width=10)


def render_ui(base: Image.Image, ov: Image.Image, name: str, rel_t: float, u: float, in_p: float, alpha: float, anchor_y: float, accent: tuple, text: str, fx: dict, still_mode: bool) -> None:
    w, h = ov.size
    d = ImageDraw.Draw(ov)
    y0 = int(h * clamp(anchor_y - 0.08, 0.08, 0.30))
    x0, x1 = int(w * 0.10), int(w * 0.90)
    y1 = y0 + max(165, int(h * 0.18))
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    f_lbl = load_font("ui", int(w * 0.028))
    f_val = load_font("bold", int(w * 0.044))
    f_mono = load_font("mono", int(w * 0.026))

    if name == "the-bill":
        rw, rh = int(w * 0.54), max(210, int(h * 0.20))
        rc = Image.new("RGBA", (rw, rh), (0, 0, 0, 0))
        rd = ImageDraw.Draw(rc)
        rd.rectangle([0, 10, rw, rh - 10], fill=(252, 248, 236, int(248 * alpha)))
        for zx in range(0, rw, 18):
            rd.polygon([(zx, 10), (zx + 9, 0), (zx + 18, 10)], fill=(252, 248, 236, int(248 * alpha)))
            rd.polygon([(zx, rh - 10), (zx + 9, rh), (zx + 18, rh - 10)], fill=(252, 248, 236, int(248 * alpha)))
        rd.text((rw // 2, 34), str(fx.get("title", "RECEIPT")), anchor="mm", font=f_mono, fill=(30, 28, 26, int(255 * alpha)))
        rd.line([(20, 56), (rw - 20, 56)], fill=(150, 140, 125, int(200 * alpha)), width=2)
        raw_rows = fx.get("items") or [("ITEM 01", "$12.00"), ("TAX / FEE", "$2.40")]
        rows = []
        for it in raw_rows[:2]:
            rows.append((str(it[0]), str(it[1])) if isinstance(it, (list, tuple)) and len(it) >= 2 else (str(it.get("label", "")), str(it.get("value", ""))) if isinstance(it, dict) else (str(it), ""))
        rows.append(("TOTAL", str(fx.get("amount", fx.get("total", "$14.40")))))
        for idx, (k, v) in enumerate(rows[:3]):
            ry = 76 + idx * 38
            rd.text((24, ry), k, font=f_mono, fill=(60, 55, 50, int(255 * alpha)))
            rd.text((rw - 24, ry), v, anchor="ra", font=f_mono, fill=(20, 18, 16, int(255 * alpha)))
        paste_rotated(ov, rc, cx, cy, -3.0)
        return

    if name == "messages":
        msgs = fx.get("items") or [("Wait, really?", False), (text, True)]
        for i, item in enumerate(msgs[:3]):
            msg, mine = (item if isinstance(item, (list, tuple)) else (str(item), i % 2 == 1))
            by0 = y0 + i * 74
            bx0, bx1 = (int(w * 0.28), x1) if mine else (x0, int(w * 0.72))
            fill = (37, 99, 235, int(245 * alpha)) if mine else (229, 231, 235, int(245 * alpha))
            tcol = (255, 255, 255, int(255 * alpha)) if mine else (17, 24, 39, int(255 * alpha))
            draw_shadow_card(ov, (bx0, by0, bx1, by0 + 58), 24, fill)
            d.text((bx0 + 24, by0 + 29), str(msg), anchor="lm", font=f_lbl, fill=tcol)
        return

    if name == "tape-label":
        tw, th = int(w * 0.62), 88
        tc = Image.new("RGBA", (tw, th), (242, 224, 174, int(235 * alpha)))
        ImageDraw.Draw(tc).text((tw // 2, th // 2), text, anchor="mm", font=load_font("hand", int(w * 0.048)), fill=(30, 26, 20, int(255 * alpha)))
        paste_rotated(ov, tc, cx, cy, -4.0)
        return

    if name in {"phone-fan", "fan-build", "headline-wall"}:
        cw, ch = int(w * 0.34), max(160, int(h * 0.16))
        for idx, (ang, dx, col) in enumerate([(10, -int(w * 0.16), (240, 244, 255)), (0, 0, (255, 255, 255)), (-10, int(w * 0.16), (255, 244, 236))]):
            card = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
            cd = ImageDraw.Draw(card)
            cd.rounded_rectangle([0, 0, cw - 1, ch - 1], radius=20, fill=col + (int(242 * alpha),), outline=(25, 25, 35, int(45 * alpha)), width=2)
            cd.text((cw // 2, ch // 2), text if idx == 1 else f"#{idx + 1}", anchor="mm", font=f_lbl, fill=(20, 22, 28, int(255 * alpha)))
            paste_rotated(ov, card, cx + dx, cy, ang)
        return

    if name == "tier-list":
        tiers = [("S", (239, 68, 68)), ("A", (249, 115, 22)), ("B", (234, 179, 8))]
        draw_shadow_card(ov, (x0, y0, x1, y1), 20, (24, 24, 30, int(238 * alpha)), border=(255, 255, 255, int(45 * alpha)))
        row_h = (y1 - y0 - 24) // 3
        for i, (tr, col) in enumerate(tiers):
            ry = y0 + 12 + i * row_h
            d.rounded_rectangle([x0 + 14, ry + 4, x0 + 68, ry + row_h - 4], radius=10, fill=col + (int(245 * alpha),))
            d.text((x0 + 41, ry + row_h // 2), tr, anchor="mm", font=f_lbl, fill=(255, 255, 255, int(255 * alpha)))
            d.text((x0 + 88, ry + row_h // 2), text if i == 0 else f"Tier {tr}", anchor="lm", font=f_lbl, fill=(235, 235, 245, int(255 * alpha)))
        return

    if name == "glass-widgets":
        gw = (x1 - x0 - 28) // 3
        raw_w = fx.get("items") or [("VIEWS", "+85%"), ("HOOK", "1.4s"), ("SCORE", "9.6")]
        widgets = []
        for idx, it in enumerate(raw_w[:3]):
            if isinstance(it, (list, tuple)) and len(it) >= 2:
                widgets.append((str(it[0]), str(it[1])))
            elif isinstance(it, dict):
                widgets.append((str(it.get("label", f"METRIC {idx+1}")), str(it.get("value", ""))))
            else:
                widgets.append((f"STAT {idx+1}", str(it)))
        for i, (lbl, val) in enumerate(widgets):
            gx0 = x0 + i * (gw + 14)
            draw_frosted_card(base, ov, (gx0, y0 + 12, gx0 + gw, y1 - 12), 20, (20, 18, 30, int(175 * alpha)), border=(255, 255, 255, int(75 * alpha)), mask_alpha=int(255 * alpha))
            d.text((gx0 + 20, y0 + 36), lbl, font=f_mono, fill=accent)
            d.text((gx0 + 20, y0 + 84), val, font=f_val, fill=(255, 255, 255, int(255 * alpha)))
        return

    if name == "wave-trim":
        draw_shadow_card(ov, (x0, y0, x1, y1), 22, (18, 18, 26, int(238 * alpha)), border=accent)
        bars = 26
        bw = (x1 - x0 - 80) / bars
        for i in range(bars):
            bh = int(20 + 70 * det_rand(i + 19))
            bx = int(x0 + 40 + i * bw)
            col = accent if 4 <= i <= int(4 + (bars - 8) * ease_out(u)) else (110, 115, 130, int(190 * alpha))
            d.rounded_rectangle([bx, cy - bh // 2, bx + max(4, int(bw * 0.65)), cy + bh // 2], radius=3, fill=col)
        return

    if name == "timeline":
        draw_shadow_card(ov, (x0, y0, x1, y1), 22, (20, 18, 30, int(235 * alpha)), border=(255, 255, 255, int(45 * alpha)))
        lx0, lx1 = x0 + 60, x1 - 60
        d.line([(lx0, cy), (lx1, cy)], fill=(90, 90, 110, int(220 * alpha)), width=6)
        d.line([(lx0, cy), (int(lx0 + (lx1 - lx0) * ease_out(u)), cy)], fill=accent, width=6)
        milestones = [str(m) for m in (fx.get("items") or fx.get("milestones") or ["START", "MID", "NOW"])[:4]]
        for i, yr in enumerate(milestones):
            nx = lx0 + int(i * (lx1 - lx0) / max(1, len(milestones) - 1))
            d.ellipse([nx - 14, cy - 14, nx + 14, cy + 14], fill=accent, outline=(255, 255, 255, int(255 * alpha)), width=3)
            d.text((nx, cy + 32), yr, anchor="mm", font=f_mono, fill=(255, 255, 255, int(235 * alpha)))
        return

    if name == "broll-split":
        clip = fx.get("clip")
        bh = int(h * 0.40)
        draw_shadow_card(ov, (x0, 36, x1, 36 + bh), 24, (16, 16, 24, int(242 * alpha)), border=accent)
        bim = get_broll_frame(str(clip), rel_t, (x1 - x0 - 16, bh - 16), still_mode) if clip else None
        if bim is not None:
            ov.alpha_composite(bim, (x0 + 8, 44))
        else:
            d.text((cx, 36 + bh // 2), text, anchor="mm", font=f_val, fill=(255, 255, 255, int(245 * alpha)))
        d.rounded_rectangle([x0 + 20, 50, x0 + 180, 86], radius=12, fill=accent)
        d.text((x0 + 100, 68), str(fx.get("badge", "EVIDENCE")), anchor="mm", font=f_mono, fill=(255, 255, 255, int(255 * alpha)))
        return

    if name == "profile-wall":
        pw = (x1 - x0 - 24) // 3
        profiles = fx.get("items") or [("AK", "@arjun", "1.2M"), ("SR", "@sara", "840K"), ("MK", "@maya", "2.4M")]
        cols = [(59, 130, 246), (236, 72, 153), (16, 185, 129)]
        for i, item in enumerate(profiles[:3]):
            ini, hdl, flw = item if isinstance(item, (list, tuple)) else (str(item)[:2].upper(), f"@{str(item).lower()}", "1M")
            px0 = x0 + i * (pw + 12)
            draw_shadow_card(ov, (px0, y0, px0 + pw, y1), 20, (24, 22, 34, int(242 * alpha)), border=(255, 255, 255, int(55 * alpha)))
            pcx = px0 + pw // 2
            d.ellipse([pcx - 28, y0 + 18, pcx + 28, y0 + 74], fill=cols[i % 3] + (int(245 * alpha),))
            d.text((pcx, y0 + 46), str(ini), anchor="mm", font=f_lbl, fill=(255, 255, 255, int(255 * alpha)))
            d.text((pcx, y0 + 100), str(hdl), anchor="mm", font=f_mono, fill=(255, 255, 255, int(245 * alpha)))
            d.text((pcx, y0 + 132), str(flw), anchor="mm", font=f_lbl, fill=accent)
        return

    if name == "place-in-grid":
        gw, gh = (x1 - x0 - 24) // 3, (y1 - y0 - 20) // 3
        active = int(fx.get("cell", 4)) % 9
        for idx in range(9):
            r, c = divmod(idx, 3)
            gx0, gy0 = x0 + c * (gw + 12), y0 + r * (gh + 10)
            is_act = idx == active
            fill = accent if is_act else (28, 26, 40, int(225 * alpha))
            draw_shadow_card(ov, (gx0, gy0, gx0 + gw, gy0 + gh), 12, fill, border=(255, 255, 255, int(190 * alpha)) if is_act else (255, 255, 255, int(40 * alpha)), shadow=6)
            if is_act:
                d.text((gx0 + gw // 2, gy0 + gh // 2), text[:10], anchor="mm", font=f_mono, fill=(255, 255, 255, int(255 * alpha)))
        return

    dark_ui = name in {"liquid-glass-graph"}
    card_fill = (20, 18, 30, int(175 * alpha)) if dark_ui else (255, 255, 255, int(244 * alpha))
    fg_col = (255, 255, 255, int(255 * alpha)) if dark_ui else (20, 22, 28, int(255 * alpha))
    if dark_ui:
        draw_frosted_card(base, ov, (x0, y0, x1, y1), 24, card_fill, border=(255, 255, 255, int(75 * alpha)), mask_alpha=int(255 * alpha))
    else:
        draw_shadow_card(ov, (x0, y0, x1, y1), 24, card_fill, border=(20, 20, 30, int(35 * alpha)))

    if name == "liquid-glass-graph":
        d.text((x0 + 28, y0 + 20), text, font=f_lbl, fill=fg_col)
        span_y = max(36, (y1 - y0) - 80)
        pts = [(x0 + 36 + i * ((x1 - x0 - 72) / 5), y1 - 24 - int(span_y * (0.12 + 0.16 * i) * ease_out(u))) for i in range(6)]
        d.line(pts, fill=accent, width=7)
        d.ellipse([pts[-1][0] - 9, pts[-1][1] - 9, pts[-1][0] + 9, pts[-1][1] + 9], fill=(255, 255, 255, int(255 * alpha)))
    elif name in {"checklist", "todo", "check-pills"}:
        for idx, it in enumerate((fx.get("items") or [text, "Verified step", "Ready to ship"])[:3]):
            iy = y0 + 24 + idx * 46
            d.ellipse([x0 + 28, iy, x0 + 60, iy + 32], fill=(34, 197, 94, int(245 * alpha)))
            d.text((x0 + 44, iy + 16), "✓", anchor="mm", font=f_lbl, fill=(255, 255, 255, int(255 * alpha)))
            d.text((x0 + 76, iy + 2), str(it), font=f_lbl, fill=fg_col)
    elif name == "apple-toggles":
        rows = fx.get("items") or [text, "3D Lighting", "Smart Captions"]
        for idx, lbl in enumerate(rows[:3]):
            ry = y0 + 34 + idx * 48
            d.text((x0 + 30, ry), str(lbl), anchor="lm", font=f_lbl, fill=fg_col)
            tx0, ty0 = x1 - 116, ry - 18
            on_p = ease_out(clamp(u * 1.4 - idx * 0.2))
            col = (52, 199, 89, int(245 * alpha)) if on_p > 0.3 else (200, 202, 210, int(235 * alpha))
            d.rounded_rectangle([tx0, ty0, tx0 + 76, ty0 + 36], radius=18, fill=col)
            kx = int(tx0 + 18 + 40 * on_p)
            d.ellipse([kx - 14, ty0 + 4, kx + 14, ty0 + 32], fill=(255, 255, 255, int(255 * alpha)))
    elif name == "select-resize":
        d.rectangle([x0, y0, x1, y1], outline=accent, width=4)
        for hx, hy in [(x0, y0), (x1, y0), (x0, y1), (x1, y1)]:
            d.rectangle([hx - 10, hy - 10, hx + 10, hy + 10], fill=(255, 255, 255, int(255 * alpha)), outline=accent, width=3)
        d.text((cx, cy), text, anchor="mm", font=f_val, fill=fg_col)
    elif name == "comment-box":
        d.ellipse([x0 + 28, cy - 28, x0 + 84, cy + 28], fill=accent)
        d.text((x0 + 104, cy - 22), "@creator  •  2m", font=f_mono, fill=(100, 110, 125, int(230 * alpha)))
        d.text((x0 + 104, cy + 12), text, font=f_lbl, fill=fg_col)
    elif name == "tap":
        d.rounded_rectangle([cx - 160, cy - 38, cx + 160, cy + 38], radius=38, fill=accent)
        d.text((cx, cy), text, anchor="mm", font=f_val, fill=(255, 255, 255, int(255 * alpha)))
        d.polygon([(cx + 90, cy + 10), (cx + 90, cy + 64), (cx + 112, cy + 48), (cx + 134, cy + 56)], fill=(20, 20, 28, int(245 * alpha)), outline=(255, 255, 255, int(255 * alpha)))
    elif name in {"headline-box", "split-headline"}:
        d.text((x0 + 28, y0 + 24), "THE DAILY CHRONICLE", font=load_font("didone", int(w * 0.028)), fill=(120, 110, 100, int(240 * alpha)))
        d.line([(x0 + 28, y0 + 58), (x1 - 28, y0 + 58)], fill=(40, 35, 30, int(180 * alpha)), width=2)
        d.rectangle([x0 + 28, cy - 6, x0 + 28 + int((x1 - x0 - 56) * ease_out(u)), cy + 42], fill=(253, 224, 71, int(215 * alpha)))
        d.text((x0 + 34, cy + 18), text, anchor="lm", font=f_val, fill=fg_col)
    else:
        d.text((x0 + 30, y0 + 28), name.replace("-", " ").upper(), font=f_lbl, fill=accent)
        d.text((x0 + 30, y0 + 84), text, font=f_val, fill=fg_col)


def render_grade(base: Image.Image, ov: Image.Image, name: str, t: float, u: float, alpha: float, anchor_y: float, accent: tuple, text: str, fx: dict) -> Image.Image | None:
    w, h = base.size
    if name == "moody":
        out = ImageEnhance.Contrast(base).enhance(1.18)
        out = ImageEnhance.Color(out).enhance(0.84)
        out.alpha_composite(draw_vignette(w, h, 140))
        return out
    if name == "noise":
        seed_f = int(t * 24)
        gw, gh = 160, 160
        grain = Image.new("L", (gw, gh))
        grain.putdata([int(110 + 36 * det_rand(seed_f * 997 + idx)) for idx in range(gw * gh)])
        tiled = Image.new("L", (w, h))
        for ty in range(0, h, gh):
            for tx in range(0, w, gw):
                tiled.paste(grain, (tx, ty))
        out = Image.composite(tiled.convert("RGBA"), base, Image.new("L", (w, h), 20))
        out.alpha_composite(draw_vignette(w, h, 95))
        return out

    d = ImageDraw.Draw(ov)
    cx, cy = w // 2, int(h * anchor_y)
    if name == "reject-stamp":
        sw, sh = int(w * 0.64), 118
        st = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
        sd = ImageDraw.Draw(st)
        col = hex_rgba(str(fx.get("color", "#ef4444")), int(245 * alpha))
        sd.rounded_rectangle([4, 4, sw - 5, sh - 5], radius=16, outline=col, width=8)
        sd.rounded_rectangle([14, 14, sw - 15, sh - 15], radius=10, outline=col, width=3)
        sd.text((sw // 2, sh // 2), text, anchor="mm", font=load_font("anton", int(w * 0.078)), fill=col)
        paste_rotated(ov, st, cx, cy, -8.0)
    elif name == "countdown-flip":
        val = max(0, int(round((1.0 - u) * float(fx.get("from", 5)))))
        draw_shadow_card(ov, (cx - 110, cy - 86, cx + 110, cy + 86), 22, (20, 20, 28, int(245 * alpha)), border=accent)
        d.text((cx, cy), f"{val:02d}", anchor="mm", font=load_font("mono", int(w * 0.11)), fill=(255, 255, 255, int(255 * alpha)))
        d.line([(cx - 104, cy), (cx + 104, cy)], fill=(10, 10, 14, int(210 * alpha)), width=4)
    elif name == "uninstall":
        draw_shadow_card(ov, (cx - 210, cy - 95, cx + 210, cy + 95), 24, (248, 248, 250, int(246 * alpha)), border=(0, 0, 0, int(35 * alpha)))
        d.text((cx, cy - 44), f"Uninstall {text}?", anchor="mm", font=load_font("bold", 30), fill=(20, 20, 26, int(255 * alpha)))
        d.rounded_rectangle([cx - 170, cy + 12, cx - 16, cy + 68], radius=14, fill=(225, 226, 232, int(245 * alpha)))
        d.rounded_rectangle([cx + 16, cy + 12, cx + 170, cy + 68], radius=14, fill=(239, 68, 68, int(245 * alpha)))
        d.text((cx - 93, cy + 40), "Cancel", anchor="mm", font=load_font("ui", 24), fill=(30, 30, 36, int(255 * alpha)))
        d.text((cx + 93, cy + 40), "Delete", anchor="mm", font=load_font("ui", 24), fill=(255, 255, 255, int(255 * alpha)))
    elif name == "shortcut-rain":
        keys = ["CMD", "K", "Z", "ALT", "TAB", "S"]
        for i in range(10):
            kx = int(w * (0.1 + 0.8 * det_rand(i + 3)))
            ky = int((h * (det_rand(i + 7) * 0.4 + u * 0.65)) % (h * 0.5))
            draw_shadow_card(ov, (kx - 38, ky - 30, kx + 38, ky + 30), 14, (32, 34, 42, int(235 * alpha)), border=(255, 255, 255, int(80 * alpha)), shadow=6)
            d.text((kx, ky), keys[i % len(keys)], anchor="mm", font=load_font("mono", 22), fill=(255, 255, 255, int(245 * alpha)))
    elif name == "lineup":
        for i in range(5):
            ly = int(h * (0.12 + i * 0.08))
            d.line([(40, ly), (w - 40, ly)], fill=(255, 255, 255, int(110 * alpha)), width=2)
            d.text((52, ly - 18), f"{6 - i}'0\"", font=load_font("mono", 20), fill=(255, 255, 255, int(180 * alpha)))
    elif name == "scribble":
        rw, rh = int(w * 0.34 * ease_out(u)), int(h * 0.07 * ease_out(u))
        d.ellipse([cx - rw, cy - rh, cx + rw, cy + rh], outline=accent, width=8)
    elif name == "reel-frame":
        d.rectangle([24, 24, w - 24, h - 24], outline=(255, 255, 255, int(190 * alpha)), width=4)
        d.ellipse([54, 52, 74, 72], fill=(239, 68, 68, int(255 * alpha)))
        d.text((88, 46), f"REC  {t:05.2f}s", font=load_font("mono", 28), fill=(255, 255, 255, int(230 * alpha)))
    elif name == "pause-point":
        d.ellipse([cx - 56, cy - 56, cx + 56, cy + 56], fill=(16, 16, 22, int(215 * alpha)), outline=(255, 255, 255, int(230 * alpha)), width=4)
        d.rectangle([cx - 22, cy - 26, cx - 6, cy + 26], fill=(255, 255, 255, int(255 * alpha)))
        d.rectangle([cx + 6, cy - 26, cx + 22, cy + 26], fill=(255, 255, 255, int(255 * alpha)))
    elif name == "swipe":
        sx = int(w * ease_in_out(u))
        d.rectangle([max(0, sx - 28), 0, min(w, sx + 28), h], fill=(255, 255, 255, int(200 * alpha)))
    return None


def cartoon_fg_mask(base: Image.Image) -> Image.Image:
    """Fast Pillow foreground-hero mask for 3D cartoon scenes (no numpy/cv2 required)."""
    w, h = base.size
    small = base.convert("RGB").resize((160, int(160 * h / max(1, w))), Image.Resampling.BILINEAR)
    sw, sh = small.size
    px = small.load()
    mask = Image.new("L", (sw, sh), 0)
    mp = mask.load()
    x_min, x_max = int(sw * 0.28), int(sw * 0.72)
    y_min, y_max = int(sh * 0.18), int(sh * 0.68)
    for y in range(y_min, y_max):
        l_col, r_col = px[int(sw * 0.16), y], px[int(sw * 0.84), y]
        br = (l_col[0] + r_col[0]) / 2
        bg = (l_col[1] + r_col[1]) / 2
        bb = (l_col[2] + r_col[2]) / 2
        for x in range(x_min, x_max):
            r, g, b = px[x, y]
            if abs(r - br) + abs(g - bg) + abs(b - bb) > 75:
                mp[x, y] = 255
    return mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(2.5)).resize((w, h), Image.Resampling.BILINEAR)


def apply_single_fx(img: Image.Image, fx: dict, t: float, cartoon: bool, still_mode: bool = False) -> Image.Image:
    name = resolve_fx(fx["fx"])
    t0, t1 = float(fx.get("start", 0.0)), float(fx.get("end", 2.5))
    if t < t0 or t > t1:
        return img
    dur = max(0.1, t1 - t0)
    u = clamp((t - t0) / dur)
    in_p = spring_pop(clamp((t - t0) / min(0.35, dur * 0.45)))
    alpha = clamp(min(in_p, clamp((t1 - t) / min(0.25, dur * 0.3))))
    anchor_y = float(fx.get("y", 0.22 if cartoon else 0.34))
    text = str(fx.get("text") or fx.get("title") or name.replace("-", " ").upper())
    accent = hex_rgba(str(fx.get("color", "#ff6b35")), int(255 * alpha))
    cat, _ = EFFECT_META[name]

    base = img.convert("RGBA")
    ov = Image.new("RGBA", base.size, (0, 0, 0, 0))
    if cat == "camera":
        res = render_camera(base, ov, name, u, in_p, alpha, anchor_y, accent, text)
        if res is not None:
            return res
    elif cat == "type":
        render_type(ov, name, u, in_p, alpha, anchor_y, accent, text, fx)
    elif cat == "ui":
        render_ui(base, ov, name, t - t0, u, in_p, alpha, anchor_y, accent, text, fx, still_mode)
    elif cat == "grade":
        res = render_grade(base, ov, name, t, u, alpha, anchor_y, accent, text, fx)
        if res is not None:
            return res
    base.alpha_composite(ov)
    if fx.get("behind") and cat == "type":
        fg = cartoon_fg_mask(img)
        base.paste(img.convert("RGBA"), (0, 0), fg)
    return base


def apply_plan(img: Image.Image, effects: list[dict], t: float, cartoon: bool, still_mode: bool = False) -> Image.Image:
    out = img
    for fx in effects:
        out = apply_single_fx(out, fx, t, cartoon, still_mode=still_mode)
    return out.convert("RGB")


def probe_video(src: Path) -> tuple[int, int, float, float]:
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "format=duration:stream=width,height,r_frame_rate", "-of", "json", str(src)], capture_output=True, text=True, check=True)
    info = json.loads(r.stdout)
    st = info["streams"][0]
    num, den = (int(x) for x in st["r_frame_rate"].split("/"))
    return int(st["width"]), int(st["height"]), num / max(1, den), float(info["format"]["duration"])


def render_stills(src: Path, out: Path, times: list[float], effects: list[dict], cartoon: bool) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for i, ts in enumerate(times):
            raw = Path(tmp) / f"raw_{i}.png"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{ts:.3f}", "-i", str(src), "-frames:v", "1", str(raw)], check=True)
            im = apply_plan(Image.open(raw).convert("RGB"), effects, ts, cartoon, still_mode=True)
            dst = out if len(times) == 1 else out.with_name(f"{out.stem}_{i}{out.suffix}")
            im.save(dst)
            print("wrote", dst)


def render_video(src: Path, out: Path, effects: list[dict], cartoon: bool, crf: int) -> None:
    w, h, fps, dur = probe_video(src)
    n_frames = max(1, int(round(dur * fps)))
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        silent = Path(tmp) / "silent.mp4"
        dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(src), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", f"{fps:.6f}", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf), "-pix_fmt", "yuv420p", str(silent)], stdin=subprocess.PIPE)
        frame_bytes = w * h * 3
        for f in range(n_frames):
            buf = dec.stdout.read(frame_bytes)
            if len(buf) < frame_bytes:
                break
            enc.stdin.write(apply_plan(Image.frombytes("RGB", (w, h), buf), effects, f / fps, cartoon).tobytes())
        dec.stdout.close()
        enc.stdin.close()
        dec.wait()
        if enc.wait() != 0:
            raise SystemExit("ffmpeg encoding failed")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(silent), "-i", str(src), "-map", "0:v:0", "-map", "1:a?", "-c:v", "copy", "-c:a", "copy", "-movflags", "+faststart", str(out)], check=True)
        print("wrote", out)


def main() -> None:
    ap = argparse.ArgumentParser(description="Commercial-safe viral post-render FX engine (Pillow + ffmpeg).")
    ap.add_argument("positional", nargs="*", help="[effect] input.mp4 output.(mp4|png)")
    ap.add_argument("--list", action="store_true", help="List all 57 supported effects")
    ap.add_argument("--plan", help="JSON plan file with {\"effects\": [...]}")
    ap.add_argument("--still", help="Comma-separated timestamps (seconds) to export PNG checks")
    ap.add_argument("--cartoon", action="store_true", help="Deterministic upper-frame anchor (protects 3D face & 70% Captions)")
    ap.add_argument("--start", type=float, default=0.0, help="Start time (single-effect mode)")
    ap.add_argument("--end", type=float, default=3.0, help="End time (single-effect mode)")
    ap.add_argument("--text", default="", help="Optional headline/label text")
    ap.add_argument("--color", default="#ff6b35", help="Accent hex color")
    ap.add_argument("--crf", type=int, default=17, help="H.264 CRF quality (default 17)")
    args = ap.parse_args()

    if args.list:
        print(f"Available Commercial-Safe Effects ({len(EFFECT_META)}):")
        for k, (cat, desc) in EFFECT_META.items():
            print(f"  {k.ljust(24)} [{cat:6s}] {desc}")
        return
    if args.plan:
        if len(args.positional) < 2:
            raise SystemExit("Usage: fx.py --plan plan.json input.mp4 out.(mp4|png) [--still 1.5,3.0]")
        src, out = Path(args.positional[0]).resolve(), Path(args.positional[1]).resolve()
        effects = json.loads(Path(args.plan).read_text(encoding="utf-8")).get("effects", [])
    else:
        if len(args.positional) < 3:
            raise SystemExit("Usage: fx.py <effect> input.mp4 out.(mp4|png) --start 1 --end 4")
        fx_name, src, out = args.positional[0], Path(args.positional[1]).resolve(), Path(args.positional[2]).resolve()
        effects = [{"fx": resolve_fx(fx_name), "start": args.start, "end": args.end, **({"text": args.text} if args.text else {}), "color": args.color}]
    if args.still:
        render_stills(src, out, [float(x.strip()) for x in args.still.split(",") if x.strip()], effects, args.cartoon)
    else:
        render_video(src, out, effects, args.cartoon, args.crf)


if __name__ == "__main__":
    main()
