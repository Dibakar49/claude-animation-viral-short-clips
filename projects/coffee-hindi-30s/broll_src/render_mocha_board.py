import math
import subprocess
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
DUR = 6.2
FRAMES = int(DUR * FPS)
WW, WH = 2600, 3400
RED = (208, 49, 45)
DARK = (32, 28, 22)

def find_font(candidates, size):
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, int(size))
    return ImageFont.load_default()

MONO_CANDS = [
    "/usr/share/fonts/truetype/freefont/FreeMonoBold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
]
SERIF_CANDS = [
    "/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
]

rng = np.random.default_rng(1600)

def ss(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3.0 - 2.0 * x)

def backout(x, s=1.6):
    x = max(0.0, min(1.0, x)) - 1.0
    return 1.0 + (s + 1.0) * (x ** 3) + s * (x ** 2)

def build_bg():
    bg = np.zeros((WH, WW, 3), np.float32) + np.array([38, 35, 22], np.float32)
    n = cv2.resize(rng.random((WH // 40, WW // 40)).astype(np.float32), (WW, WH), interpolation=cv2.INTER_CUBIC)
    bg += (n[..., None] - 0.5) * 14.0
    for g in range(0, WW, 180):
        bg[:, g:g + 2] += 7
    for g in range(0, WH, 180):
        bg[g:g + 2, :] += 7
    return np.clip(bg, 0, 255).astype(np.uint8)

def make_paper(title, lines, w=760, h=460, badge=None):
    pad = 40
    c = Image.new("RGBA", (w + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    sh = Image.new("L", c.size, 0)
    ImageDraw.Draw(sh).rectangle([pad, pad + 18, pad + w, pad + h + 18], fill=145)
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    c.paste((0, 0, 0, 255), (0, 0), sh)

    p = Image.new("RGBA", (w, h), (232, 222, 198, 255))
    d = ImageDraw.Draw(p)
    for y in range(70, h, 42):
        d.line([(24, y), (w - 24, y)], fill=(208, 198, 176), width=2)
    d.rectangle([0, 0, w, 74], fill=(56, 38, 26, 255))
    f_head = find_font(SERIF_CANDS, 38)
    f_body = find_font(MONO_CANDS, 30)
    d.text((28, 16), title, font=f_head, fill=(246, 232, 200, 255))
    yy = 104
    for ln in lines:
        d.text((28, yy), ln, font=f_body, fill=DARK + (255,))
        yy += 54
    if badge:
        f_b = find_font(SERIF_CANDS, 54)
        d.text((28, h - 88), badge, font=f_b, fill=(140, 62, 24, 255))
    # red pushpin
    d.ellipse([w // 2 - 14, 10, w // 2 + 14, 38], fill=(195, 42, 38, 255), outline=(90, 18, 18, 255), width=3)
    c.alpha_composite(p, (pad, pad))
    return cv2.cvtColor(np.array(c), cv2.COLOR_RGBA2BGRA)

def make_stamp(text):
    f = find_font(SERIF_CANDS, 86)
    bb = f.getbbox(text)
    tw, th = bb[2] - bb[0] + 64, bb[3] - bb[1] + 48
    c = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    d = ImageDraw.Draw(c)
    d.rectangle([5, 5, tw - 5, th - 5], outline=RED + (235,), width=8)
    d.text((30, 14), text, font=f, fill=RED + (235,))
    a = np.array(c)
    noise = rng.random(a.shape[:2]) > 0.16
    a[..., 3] = a[..., 3] * noise
    return cv2.cvtColor(a, cv2.COLOR_RGBA2BGRA)

def overlay_bgra(dst, src, cx, cy, angle=0.0, scale=1.0):
    if scale != 1.0 or angle != 0.0:
        h, w = src.shape[:2]
        M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, scale)
        cos, sin = abs(M[0, 0]), abs(M[0, 1])
        nw, nh = int(h * sin + w * cos), int(h * cos + w * sin)
        M[0, 2] += nw / 2 - w / 2
        M[1, 2] += nh / 2 - h / 2
        src = cv2.warpAffine(src, M, (nw, nh), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    sh, sw = src.shape[:2]
    x0, y0 = int(cx - sw / 2), int(cy - sh / 2)
    x1, y1 = max(0, x0), max(0, y0)
    x2, y2 = min(dst.shape[1], x0 + sw), min(dst.shape[0], y0 + sh)
    if x1 >= x2 or y1 >= y2:
        return
    crop = src[y1 - y0:y2 - y0, x1 - x0:x2 - x0]
    alpha = (crop[..., 3:4].astype(np.float32)) / 255.0
    dst[y1:y2, x1:x2] = (dst[y1:y2, x1:x2].astype(np.float32) * (1.0 - alpha) + crop[..., :3].astype(np.float32) * alpha).astype(np.uint8)

def main():
    out_path = Path("projects/coffee-hindi-30s/public/broll/mocha_board.mp4")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bg = build_bg()

    c1 = make_paper(
        "1600s : MOCHA PORT",
        ["PORT LOCKDOWN ORDER", "ONLY ROASTED OR BOILED", "SEEDS MAY LEAVE YEMEN"],
        badge="YEMEN ARCHIVE #1618",
    )
    c2 = make_paper(
        "SMUGGLER'S LOG",
        ["NIGHT ESCAPE AT HARBOR", "HIDDEN INSIDE ROBES:", "EXACTLY 7 GREEN BEANS"],
        badge="7 SEEDS = NEW EMPIRES",
    )
    stamp = make_stamp("CLASSIFIED")

    cmd = [
        "ffmpeg", "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-s", f"{W}x{H}", "-pix_fmt", "bgr24", "-r", str(FPS),
        "-i", "-",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "fast",
        str(out_path),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    for fi in range(FRAMES):
        t = fi / FPS
        canvas = bg.copy()

        # Red yarn string from Card 1 to Card 2
        p1 = (980, 960)
        p2 = (1620, 1780)
        str_p = ss((t - 1.2) / 1.0)
        if str_p > 0:
            cur = (int(p1[0] + (p2[0] - p1[0]) * str_p), int(p1[1] + (p2[1] - p1[1]) * str_p))
            cv2.line(canvas, p1, cur, (40, 42, 198), 8, cv2.LINE_AA)

        # Card 1 pops in at t=0.15
        k1 = backout((t - 0.15) / 0.45)
        if k1 > 0.02:
            overlay_bgra(canvas, c1, 980, 960, angle=-4.0, scale=k1)

        # Stamp slams onto Card 1 at t=1.6
        if t >= 1.6:
            ks = backout((t - 1.6) / 0.25)
            overlay_bgra(canvas, stamp, 1120, 1080, angle=14.0, scale=0.88 * ks)

        # Card 2 pops in at t=2.4
        k2 = backout((t - 2.4) / 0.45)
        if k2 > 0.02:
            overlay_bgra(canvas, c2, 1620, 1780, angle=3.5, scale=k2)

        # Red circle around "7 GREEN BEANS" on Card 2 at t=3.5
        if t >= 3.5:
            cp = ss((t - 3.5) / 0.6)
            ang = int(360 * cp)
            cv2.ellipse(canvas, (1620, 1810), (290, 62), 3, 0, ang, (40, 42, 198), 9, cv2.LINE_AA)

        # Smooth camera pan from Card 1 down to Card 2
        cam_p = ss((t - 1.5) / 2.2)
        cx = 1020 + (1560 - 1020) * cam_p
        cy = 1020 + (1720 - 1020) * cam_p
        zoom = 1.04 - 0.08 * math.sin(t * 0.6)
        vw, vh = W / zoom, H / zoom
        x1 = int(max(0, min(WW - vw, cx - vw / 2)))
        y1 = int(max(0, min(WH - vh, cy - vh / 2)))
        crop = canvas[y1:y1 + int(vh), x1:x1 + int(vw)]
        frame = cv2.resize(crop, (W, H), interpolation=cv2.INTER_LINEAR)
        proc.stdin.write(frame.tobytes())

    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise SystemExit(f"ffmpeg failed with {rc}")
    print(f"Rendered {out_path}")

if __name__ == "__main__":
    main()
