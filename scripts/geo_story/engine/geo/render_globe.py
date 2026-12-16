#!/usr/bin/env python3
"""Orthographic animated globe reveal renderer (`map_engine:globe`).

Uses local GeoStory Natural Earth land polygons (`data/land.geojson`) with
animated longitude, latitude tilt, limb lighting, optional glowing great-circle
route arc (`--route-arc`), pulsing danger rings (`--danger-ring`), and pins (`--pins`).
Refuses to overwrite an existing output file (matching maps-and-split.md).

Usage:
    python3 render_globe.py <out.mp4|out.png> [--start -155] [--end -63]
        [--tilt 12] [--radius 0.42] [--size 1080x960] [--duration 3.0]
        [--fps 30] [--theme deepOcean|earth|monochrome] [--still 1.5]
        [--route-arc "66.9,24.8;18.4,-33.9;-67.2,-55.9;-166.5,53.9"]
        [--route-color "#ffd447"] [--danger-ring "-65,-58,9"] [--pins "66.9,24.8;-166.5,53.9"]
"""
import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

DATA_DIR = Path(__file__).resolve().parent / "data"

THEMES = {
    "deepOcean": {
        "bg": (5, 22, 30),
        "ocean_center": (11, 78, 96),
        "ocean_edge": (5, 34, 46),
        "land_lit": (78, 122, 102),
        "land_dark": (34, 60, 56),
        "border": (110, 168, 148, 120),
        "graticule": (90, 175, 195, 38),
        "rim": (96, 215, 240),
    },
    "earth": {
        "bg": (8, 12, 22),
        "ocean_center": (32, 108, 168),
        "ocean_edge": (12, 42, 82),
        "land_lit": (118, 152, 92),
        "land_dark": (56, 82, 52),
        "border": (220, 230, 200, 110),
        "graticule": (180, 220, 255, 34),
        "rim": (130, 205, 255),
    },
    "monochrome": {
        "bg": (12, 14, 15),
        "ocean_center": (26, 30, 34),
        "ocean_edge": (12, 14, 16),
        "land_lit": (84, 92, 96),
        "land_dark": (42, 46, 50),
        "border": (180, 210, 200, 130),
        "graticule": (160, 180, 185, 30),
        "rim": (140, 225, 210),
    },
}


def ease_in_out(u: float) -> float:
    u = max(0.0, min(1.0, u))
    return 4 * u * u * u if u < 0.5 else 1 - ((-2 * u + 2) ** 3) / 2


def parse_hex_rgb(hex_str: str):
    s = hex_str.strip().lstrip("#")
    if len(s) == 6:
        return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16))
    return (255, 212, 71)


def parse_lonlat_list(spec: str):
    if not spec:
        return []
    pts = []
    for chunk in spec.split(";"):
        chunk = chunk.strip()
        if not chunk:
            continue
        parts = [float(x.strip()) for x in chunk.split(",")]
        if len(parts) >= 2:
            pts.append((parts[0], parts[1]))
    return pts


def parse_danger_rings(specs):
    rings = []
    for spec in specs or []:
        for chunk in spec.split(";"):
            chunk = chunk.strip()
            if not chunk:
                continue
            parts = [float(x.strip()) for x in chunk.split(",")]
            if len(parts) >= 2:
                rings.append((parts[0], parts[1], parts[2] if len(parts) >= 3 else 8.0))
    return rings


def lonlat_to_xyz(lon_deg: float, lat_deg: float):
    lon = math.radians(lon_deg)
    lat = math.radians(lat_deg)
    return np.array([math.cos(lat) * math.cos(lon), math.cos(lat) * math.sin(lon), math.sin(lat)], dtype=np.float64)


def xyz_to_lonlat(v: np.ndarray):
    n = np.linalg.norm(v)
    if n < 1e-12:
        return 0.0, 0.0
    v = v / n
    lat = math.degrees(math.asin(max(-1.0, min(1.0, float(v[2])))))
    lon = math.degrees(math.atan2(float(v[1]), float(v[0])))
    return lon, lat


def sample_great_circle(waypoints, steps_per_seg: int = 48):
    if len(waypoints) < 2:
        return np.empty((0, 2), dtype=np.float64)
    out = []
    for i in range(len(waypoints) - 1):
        v0 = lonlat_to_xyz(*waypoints[i])
        v1 = lonlat_to_xyz(*waypoints[i + 1])
        dot = max(-1.0, min(1.0, float(np.dot(v0, v1))))
        omega = math.acos(dot)
        for s in range(steps_per_seg + (1 if i == len(waypoints) - 2 else 0)):
            t = s / steps_per_seg
            if omega < 1e-6:
                v = v0
            else:
                v = (math.sin((1.0 - t) * omega) * v0 + math.sin(t * omega) * v1) / math.sin(omega)
            out.append(xyz_to_lonlat(v))
    return np.asarray(out, dtype=np.float64)


def load_rings(geojson_path: Path):
    if not geojson_path.exists():
        return []
    data = json.loads(geojson_path.read_text(encoding="utf8"))
    rings = []
    for feat in data.get("features", []):
        geom = feat.get("geometry") or {}
        gtype = geom.get("type")
        coords = geom.get("coordinates") or []
        if gtype == "Polygon":
            for ring in coords:
                if len(ring) >= 3:
                    rings.append(np.asarray(ring, dtype=np.float64))
        elif gtype == "MultiPolygon":
            for poly in coords:
                for ring in poly:
                    if len(ring) >= 3:
                        rings.append(np.asarray(ring, dtype=np.float64))
        elif gtype == "LineString":
            if len(coords) >= 2:
                rings.append(np.asarray(coords, dtype=np.float64))
        elif gtype == "MultiLineString":
            for line in coords:
                if len(line) >= 2:
                    rings.append(np.asarray(line, dtype=np.float64))
    return rings


def build_base_sphere(w: int, h: int, cx: float, cy: float, r: float, theme: dict):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx - cx) / max(r, 1.0)
    ny = -(yy - cy) / max(r, 1.0)
    rr2 = nx * nx + ny * ny
    inside = rr2 <= 1.0
    nz = np.sqrt(np.clip(1.0 - rr2, 0.0, 1.0))

    lx, ly, lz = -0.45, 0.35, 0.82
    ndotl = np.clip(nx * lx + ny * ly + nz * lz, 0.0, 1.0)
    limb = np.power(np.clip(nz, 0.0, 1.0), 0.55)
    rim_factor = np.power(np.clip(1.0 - nz, 0.0, 1.0), 3.0) * inside

    bg = np.zeros((h, w, 3), dtype=np.float32)
    bg[:, :] = theme["bg"]

    oc_c = np.array(theme["ocean_center"], dtype=np.float32)
    oc_e = np.array(theme["ocean_edge"], dtype=np.float32)
    rim_c = np.array(theme["rim"], dtype=np.float32)

    shade = (0.35 + 0.65 * ndotl) * (0.45 + 0.55 * limb)
    ocean = oc_e + (oc_c - oc_e) * shade[..., None]
    ocean = ocean + rim_c * (rim_factor[..., None] * 0.45)

    bg[inside] = np.clip(ocean[inside], 0, 255)

    halo_d = np.clip(1.0 - np.abs(np.sqrt(np.maximum(rr2, 0.0)) - 1.0) / 0.08, 0.0, 1.0)
    halo_mask = (~inside) & (rr2 <= 1.16)
    bg[halo_mask] = np.clip(bg[halo_mask] + rim_c * (halo_d[halo_mask, None] ** 2) * 0.32, 0, 255)

    base_img = Image.fromarray(bg.astype(np.uint8), mode="RGB")

    land_lit = np.array(theme["land_lit"], dtype=np.float32)
    land_dark = np.array(theme["land_dark"], dtype=np.float32)
    land_rgb = land_dark + (land_lit - land_dark) * (0.25 + 0.75 * ndotl)[..., None]
    land_rgb = np.clip(land_rgb * (0.5 + 0.5 * limb[..., None]) + rim_c * (rim_factor[..., None] * 0.25), 0, 255).astype(np.uint8)
    sphere_mask = Image.fromarray((inside.astype(np.uint8) * 255), mode="L")
    return base_img, Image.fromarray(land_rgb, mode="RGB"), sphere_mask


def project_point(lon_deg: float, lat_deg: float, lon0_rad: float, lat0_rad: float, cx: float, cy: float, r: float):
    lon = math.radians(lon_deg)
    lat = math.radians(lat_deg)
    dlon = lon - lon0_rad
    cos_lat = math.cos(lat)
    sin_lat = math.sin(lat)
    sin_lat0 = math.sin(lat0_rad)
    cos_lat0 = math.cos(lat0_rad)
    cos_c = sin_lat0 * sin_lat + cos_lat0 * cos_lat * math.cos(dlon)
    if cos_c < 0.0:
        return None
    x = cx + r * cos_lat * math.sin(dlon)
    y = cy - r * (cos_lat0 * sin_lat - sin_lat0 * cos_lat * math.cos(dlon))
    return (x, y, cos_c)


def project_ring(ring_deg: np.ndarray, lon0_rad: float, lat0_rad: float, cx: float, cy: float, r: float):
    lon = np.deg2rad(ring_deg[:, 0])
    lat = np.deg2rad(ring_deg[:, 1])
    dlon = lon - lon0_rad
    cos_lat = np.cos(lat)
    sin_lat = np.sin(lat)
    sin_lat0 = math.sin(lat0_rad)
    cos_lat0 = math.cos(lat0_rad)

    cos_c = sin_lat0 * sin_lat + cos_lat0 * cos_lat * np.cos(dlon)
    vis = cos_c >= 0.0
    if int(np.sum(vis)) < 3:
        return None
    x = cx + r * cos_lat * np.sin(dlon)
    y = cy - r * (cos_lat0 * sin_lat - sin_lat0 * cos_lat * np.cos(dlon))
    if np.all(vis):
        return list(zip(x.tolist(), y.tolist()))

    # Sutherland-Hodgman style horizon clip along cos_c >= 0.0 so back-hemisphere
    # continents (like Eurasia or Antarctica) never wrap across the front disk.
    pts = []
    n = len(cos_c)
    for i in range(n):
        j = (i + 1) % n
        ci, cj = float(cos_c[i]), float(cos_c[j])
        vi, vj = ci >= 0.0, cj >= 0.0
        if vi:
            pts.append((float(x[i]), float(y[i])))
        if vi != vj:
            denom = ci - cj
            t = ci / denom if abs(denom) > 1e-9 else 0.5
            ix = float(x[i] + t * (x[j] - x[i]))
            iy = float(y[i] + t * (y[j] - y[i]))
            # Project intersection cleanly onto the limb circle
            dx, dy = ix - cx, iy - cy
            d = math.hypot(dx, dy)
            if d > 1e-6:
                ix = cx + dx * (r / d)
                iy = cy + dy * (r / d)
            pts.append((ix, iy))
    return pts if len(pts) >= 3 else None


def visible_segments(pts_deg: np.ndarray, lon0_rad: float, lat0_rad: float, cx: float, cy: float, r: float):
    if pts_deg.size == 0:
        return []
    segs = []
    cur = []
    for lon_d, lat_d in pts_deg:
        p = project_point(float(lon_d), float(lat_d), lon0_rad, lat0_rad, cx, cy, r)
        if p is not None:
            cur.append((p[0], p[1]))
        else:
            if len(cur) >= 2:
                segs.append(cur)
            cur = []
    if len(cur) >= 2:
        segs.append(cur)
    return segs


def render_frame(
    base_img,
    land_img,
    sphere_mask,
    rings,
    lon_deg,
    tilt_deg,
    cx,
    cy,
    r,
    theme,
    route_pts=None,
    route_rgb=(255, 212, 71),
    route_progress=1.0,
    danger_rings=None,
    pins=None,
    u_time=0.5,
):
    lon0 = math.radians(lon_deg)
    lat0 = math.radians(tilt_deg)

    mask = Image.new("L", base_img.size, 0)
    mdraw = ImageDraw.Draw(mask)
    for ring in rings:
        pts = project_ring(ring, lon0, lat0, cx, cy, r)
        if pts and len(pts) >= 3:
            mdraw.polygon(pts, fill=255)

    mask_arr = np.minimum(np.asarray(mask), np.asarray(sphere_mask))
    clipped_mask = Image.fromarray(mask_arr, mode="L")

    frame = base_img.copy()
    frame.paste(land_img, (0, 0), clipped_mask)

    overlay = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay)
    grat_col = theme["graticule"]
    for lat_d in (-60, -30, 0, 30, 60):
        lons = np.linspace(lon_deg - 90, lon_deg + 90, 61)
        pts_arr = np.column_stack([lons, np.full_like(lons, lat_d)])
        pts = project_ring(pts_arr, lon0, lat0, cx, cy, r)
        if pts and len(pts) >= 2:
            odraw.line(pts, fill=grat_col, width=1)
    for lon_d in range(-180, 180, 30):
        lats = np.linspace(-80, 80, 49)
        pts_arr = np.column_stack([np.full_like(lats, lon_d), lats])
        if math.cos(math.radians(lon_d - lon_deg)) > -0.15:
            pts = project_ring(pts_arr, lon0, lat0, cx, cy, r)
            if pts and len(pts) >= 2:
                odraw.line(pts, fill=grat_col, width=1)

    # Pulsing red danger rings (R07 deep-ocean route style)
    if danger_rings:
        pulse = 0.85 + 0.25 * math.sin(u_time * math.pi * 6.0)
        for d_lon, d_lat, d_rad_deg in danger_rings:
            p = project_point(d_lon, d_lat, lon0, lat0, cx, cy, r)
            if p is not None:
                px, py, cos_c = p
                rad_px = max(14.0, r * math.radians(d_rad_deg) * pulse)
                odraw.ellipse(
                    (px - rad_px, py - rad_px, px + rad_px, py + rad_px),
                    fill=(239, 68, 68, 56),
                    outline=(239, 68, 68, 220),
                    width=max(3, int(r * 0.012)),
                )

    # Glowing curved great-circle route trail (R07 deep-ocean route style)
    glow_layer = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
    if route_pts is not None and len(route_pts) >= 2:
        n_show = max(2, int(round(len(route_pts) * max(0.02, min(1.0, route_progress)))))
        segs = visible_segments(route_pts[:n_show], lon0, lat0, cx, cy, r)
        gdraw = ImageDraw.Draw(glow_layer)
        w_glow = max(10, int(r * 0.036))
        w_core = max(5, int(r * 0.016))
        for seg in segs:
            gdraw.line(seg, fill=(*route_rgb, 145), width=w_glow, joint="curve")
            odraw.line(seg, fill=(*route_rgb, 255), width=w_core, joint="curve")
        glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=max(4, int(r * 0.018))))

    # Red-white map pins
    if pins:
        pin_r = max(8, int(r * 0.026))
        for p_lon, p_lat in pins:
            p = project_point(p_lon, p_lat, lon0, lat0, cx, cy, r)
            if p is not None:
                px, py, _ = p
                odraw.ellipse((px - pin_r - 3, py - pin_r - 3, px + pin_r + 3, py + pin_r + 3), fill=(255, 255, 255, 245))
                odraw.ellipse((px - pin_r, py - pin_r, px + pin_r, py + pin_r), fill=(239, 68, 68, 255))
                odraw.ellipse((px - pin_r * 0.35, py - pin_r * 0.35, px + pin_r * 0.35, py + pin_r * 0.35), fill=(255, 255, 255, 255))

    combined = Image.alpha_composite(glow_layer, overlay)
    overlay_clipped = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
    overlay_clipped.paste(combined, (0, 0), sphere_mask)
    return Image.alpha_composite(frame.convert("RGBA"), overlay_clipped).convert("RGB")


def main():
    ap = argparse.ArgumentParser(description="Render orthographic globe reveal using local Natural Earth polygons.")
    ap.add_argument("out", help="Output .mp4 or .png path (refuses to overwrite existing file)")
    ap.add_argument("--start", type=float, default=-155.0, help="Start longitude in degrees")
    ap.add_argument("--end", type=float, default=-63.0, help="End longitude in degrees (unwrapped)")
    ap.add_argument("--tilt", type=float, default=12.0, help="Latitude tilt at screen center (degrees)")
    ap.add_argument("--radius", type=float, default=0.42, help="Globe radius as fraction of shorter edge")
    ap.add_argument("--size", default="1080x960", help="Output size WxH (e.g. 1080x960 or 1080x1920)")
    ap.add_argument("--duration", type=float, default=3.0, help="Duration in seconds")
    ap.add_argument("--fps", type=int, default=30, help="Frames per second")
    ap.add_argument("--theme", choices=list(THEMES.keys()), default="deepOcean", help="Visual palette preset")
    ap.add_argument("--still", type=float, default=None, help="Render a single PNG frame at time t (seconds)")
    ap.add_argument("--route-arc", default="", help='Great-circle waypoints "lon1,lat1;lon2,lat2;..."')
    ap.add_argument("--route-color", default="#ffd447", help="Hex color for route arc (default #ffd447)")
    ap.add_argument("--danger-ring", action="append", default=[], help='Pulsing danger ring "lon,lat[,radius_deg]"')
    ap.add_argument("--pins", default="", help='Map pin coordinates "lon1,lat1;lon2,lat2"')
    args = ap.parse_args()

    out_path = Path(args.out)
    if out_path.exists():
        sys.exit(f"Refusing to overwrite existing file: {out_path}")
    out_path.parent.mkdir(parents=True, exist_ok=True)

    w, h = (int(x) for x in args.size.lower().split("x"))
    cx, cy = w / 2.0, h / 2.0
    r = min(w, h) * args.radius
    theme = THEMES[args.theme]

    land_path = DATA_DIR / "land.geojson"
    if not land_path.exists():
        sys.exit(f"Missing land polygons: {land_path}")
    rings = load_rings(land_path)
    base_img, land_img, sphere_mask = build_base_sphere(w, h, cx, cy, r, theme)

    route_pts = sample_great_circle(parse_lonlat_list(args.route_arc)) if args.route_arc else None
    route_rgb = parse_hex_rgb(args.route_color)
    danger_rings = parse_danger_rings(args.danger_ring)
    pins = parse_lonlat_list(args.pins)

    if args.still is not None or out_path.suffix.lower() == ".png":
        t = args.still if args.still is not None else args.duration * 0.5
        u = ease_in_out(t / max(args.duration, 1e-3))
        lon = args.start + (args.end - args.start) * u
        img = render_frame(
            base_img, land_img, sphere_mask, rings, lon, args.tilt, cx, cy, r, theme,
            route_pts=route_pts, route_rgb=route_rgb, route_progress=1.0,
            danger_rings=danger_rings, pins=pins, u_time=u,
        )
        img.save(out_path)
        print(f"wrote {out_path} ({w}x{h})")
        return

    n_frames = max(1, int(round(args.duration * args.fps)))
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{w}x{h}", "-r", str(args.fps), "-i", "-",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
        str(out_path),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        for i in range(n_frames):
            u = ease_in_out(i / max(1, n_frames - 1))
            lon = args.start + (args.end - args.start) * u
            route_prog = min(1.0, (i / max(1, n_frames - 1)) * 1.15)
            img = render_frame(
                base_img, land_img, sphere_mask, rings, lon, args.tilt, cx, cy, r, theme,
                route_pts=route_pts, route_rgb=route_rgb, route_progress=route_prog,
                danger_rings=danger_rings, pins=pins, u_time=i / max(1, n_frames - 1),
            )
            proc.stdin.write(img.tobytes())
        proc.stdin.close()
        rc = proc.wait()
        if rc != 0:
            sys.exit(f"ffmpeg failed with exit code {rc}")
    except Exception:
        proc.kill()
        raise
    print(f"wrote {out_path} ({w}x{h}, {n_frames} frames @ {args.fps} fps)")


if __name__ == "__main__":
    main()
