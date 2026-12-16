#!/bin/sh
# Reverse-engineer a reference video for private pacing/color/sound analysis.
# Usage: sh scripts/analyze_ref.sh ref.mp4 [outdir] [--full]
set -e
IN="$1"
if [ -z "$IN" ]; then
  echo "Usage: sh scripts/analyze_ref.sh ref.mp4 [outdir] [--full]" >&2
  exit 2
fi
BASE="$(basename "$IN")"
STEM="${BASE%.*}"
O="cache/ref_${STEM}"
FULL=0
if [ -n "$2" ]; then
  if [ "$2" = "--full" ]; then
    FULL=1
  else
    O="$2"
  fi
fi
if [ "$3" = "--full" ]; then
  FULL=1
fi
mkdir -p "$O/f"
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of compact "$IN" > "$O/info.txt"
cat "$O/info.txt"
if [ "$FULL" = "1" ]; then
  ffmpeg -v error -y -i "$IN" -vf "fps=2,scale=270:-2" "$O/f/%03d.jpg"
  ffmpeg -v error -y -i "$IN" -vf "fps=2,scale=270:-2,tile=6x10" -frames:v 1 -q:v 3 "$O/sheet.jpg" || true
  ffmpeg -i "$IN" -vf "select='gt(scene,0.28)',showinfo" -f null - 2>&1 | grep -o "pts_time:[0-9.]*" | cut -d: -f2 > "$O/cuts.txt" || true
  ffmpeg -v error -y -i "$IN" -lavfi "showspectrumpic=s=1500x400:legend=1:scale=log:fscale=log" "$O/spectrogram.png" || true
  ffmpeg -v error -y -i "$IN" -ac 1 -ar 16000 "$O/audio.wav"
else
  ffmpeg -v error -y -t 15 -i "$IN" -vf "fps=4,scale=270:-2" "$O/f/%03d.jpg"
  ffmpeg -v error -y -t 15 -i "$IN" -vf "fps=4,scale=270:-2,tile=6x10" -frames:v 1 -q:v 3 "$O/sheet.jpg" || true
  ffmpeg -t 15 -i "$IN" -vf "select='gt(scene,0.28)',showinfo" -f null - 2>&1 | grep -o "pts_time:[0-9.]*" | cut -d: -f2 > "$O/cuts.txt" || true
  ffmpeg -v error -y -t 15 -i "$IN" -lavfi "showspectrumpic=s=1500x400:legend=1:scale=log:fscale=log" "$O/spectrogram.png" || true
  ffmpeg -v error -y -t 15 -i "$IN" -ac 1 -ar 16000 "$O/audio.wav"
fi
python3 - "$O" "$FULL" << 'PY' || true
import json, pathlib, re, sys
out = pathlib.Path(sys.argv[1])
full = sys.argv[2] == "1"
info = (out / "info.txt").read_text(errors="ignore")
dur_m = re.search(r"duration=([0-9.]+)", info)
w_m = re.search(r"width=([0-9]+)", info)
h_m = re.search(r"height=([0-9]+)", info)
dur = float(dur_m.group(1)) if dur_m else 15.0
span = dur if full else min(15.0, dur)
cuts = [float(x) for x in (out / "cuts.txt").read_text().splitlines() if x.strip()] if (out / "cuts.txt").exists() else []
hook_cuts_3s = sum(1 for t in cuts if t <= 3.0)
metrics = {
    "duration_s": round(dur, 2),
    "analyzed_s": round(span, 2),
    "resolution": f"{w_m.group(1) if w_m else '?'}x{h_m.group(1) if h_m else '?'}",
    "cuts_s": cuts,
    "cuts_count": len(cuts),
    "hook_cuts_3s": hook_cuts_3s,
    "cuts_per_min": round((len(cuts) / max(1e-3, span)) * 60.0, 1),
    "avg_shot_s": round(span / max(1, len(cuts) + 1), 2),
}
sheet = out / "sheet.jpg"
if sheet.exists():
    try:
        from PIL import Image, ImageStat
        im = Image.open(sheet).convert("RGB")
        metrics["luma_mean"] = round(ImageStat.Stat(im.convert("L")).mean[0], 1)
        metrics["sat_mean"] = round(ImageStat.Stat(im.convert("HSV")).mean[1], 1)
        q = im.quantize(colors=6, method=Image.Quantize.MEDIANCUT).convert("RGB")
        cols = sorted(q.getcolors(maxcolors=64) or [], reverse=True)
        metrics["palette"] = [f"#{r:02x}{g:02x}{b:02x}" for _, (r, g, b) in cols[:6]]
    except Exception:
        pass
(out / "ref_metrics.json").write_text(json.dumps(metrics, indent=2))
PY
echo "Done -> $O (sheet.jpg, cuts.txt, spectrogram.png, audio.wav, ref_metrics.json)"
