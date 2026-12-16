"""Render a lit, orthographic globe from local land polygons. Coordinates in degrees."""
import argparse
import json
from pathlib import Path
import subprocess

import cv2
import numpy as np


def texture():
    path = Path(__file__).parent / "geo_story/engine/geo/data/land.geojson"
    land = np.zeros((2048, 4096), np.uint8)
    for feature in json.loads(path.read_text())["features"]:
        geometry = feature["geometry"]
        polygons = geometry["coordinates"]
        if geometry["type"] == "Polygon":
            polygons = [polygons]
        for polygon in polygons:
            rings = [np.rint((np.array(ring)[:, :2] + [180, -90]) * [4096/360, -2048/180]).astype(np.int32)
                     for ring in polygon]
            cv2.fillPoly(land, rings, 255, lineType=cv2.LINE_AA)
    coast = cv2.GaussianBlur(land, (0, 0), 7).astype(np.float32) / 255
    ocean = np.array([9, 57, 100], np.float32) + coast[..., None] * np.array([52, 172, 144], np.float32)
    # Latitude bands are illustrative palette changes, not measured terrain data.
    lat = np.abs(np.linspace(-90, 90, 2048, dtype=np.float32))[:, None, None]
    dry = np.exp(-((lat-24)/10)**2)
    ice = np.clip((lat-62)/12, 0, 1)
    surface = [68, 155, 122] + dry*[132, 23, -17] + ice*[155, 76, 112]
    atlas = np.where(land[..., None] > 127, surface, ocean)
    for axis in (0, 1):
        for pos in range(0, land.shape[axis], 171):
            line = atlas[pos] if axis == 0 else atlas[:, pos]
            line += (242-line)*.16
    return np.uint8(np.clip(atlas, 0, 255))


def globe_frames(size, count, start, end, tilt, radius):
    atlas = texture()
    w, h = size
    y, x = np.indices((h,w), dtype=np.float32)
    x = (x-w*.5)/(radius*min(w,h))
    y = (h*.5-y)/(radius*min(w,h))
    r = np.hypot(x,y)
    z = np.sqrt(np.maximum(0, 1-r*r))
    a = np.deg2rad(np.float32(tilt))
    lat = np.arcsin(np.clip(y*np.cos(a)+z*np.sin(a), -1, 1))
    lon = np.arctan2(x, z*np.cos(a)-y*np.sin(a))
    u = (lon/(2*np.pi)+.5)*atlas.shape[1]
    v = np.clip((.5-lat/np.pi)*atlas.shape[0], 0, atlas.shape[0]-1)
    light = (.35+.82*np.clip(-.59*x+.45*y+.69*z,0,1))[..., None]
    cyan = np.array([69,183,243],np.float32)
    rim = (1-z[...,None])**3 * cyan * .76
    sky = np.array([5,15,32],np.float32) + np.exp(-np.abs(r-1)*8)[...,None]*cyan*.37
    stars = np.random.default_rng(42).integers(0, 1300, (h,w)) == 0
    sky[stars] += 95
    mask = np.clip((1-r)*radius*min(w,h)+.5,0,1)[...,None]
    for i in range(count):
        t = i / max(1,count-1)
        p = t*t*t*(10+t*(6*t-15))
        shift = (start + (end-start)*p)/360*atlas.shape[1]
        pixels = cv2.remap(atlas, u+np.float32(shift), v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        yield np.clip((pixels*light+rim)*mask + sky*(1-mask),0,255).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("out", type=Path)
    ap.add_argument("--size", default="1080x960")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--duration", type=float, default=3)
    ap.add_argument("--start", type=float, default=0)
    ap.add_argument("--end", type=float, default=60)
    ap.add_argument("--tilt", type=float, default=10)
    ap.add_argument("--radius", type=float, default=.42)
    args = ap.parse_args()
    w,h = map(int,args.size.split("x"))
    count = round(args.duration*args.fps)
    if min(w,h,args.fps,count) < 1 or w%2 or h%2 or not 0 < args.radius <= .5 or abs(args.tilt)>90:
        ap.error("use positive even dimensions, positive duration/fps, radius up to .5 and tilt within ±90")
    args.out.parent.mkdir(parents=True,exist_ok=True)
    cmd = ["ffmpeg","-v","error","-n","-f","rawvideo","-pix_fmt","rgb24","-s",args.size,
           "-r",str(args.fps),"-i","-","-c:v","libx264","-crf","16","-pix_fmt","yuv420p",str(args.out)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for frame in globe_frames((w,h),count,args.start,args.end,args.tilt,args.radius):
            proc.stdin.write(frame.tobytes())
        proc.stdin.close()
        if proc.wait():
            raise SystemExit("globe encoding failed")


if __name__ == "__main__":
    main()
