#!/usr/bin/env bash
# Reverse-engineer a reference video (first 15 s) for private pacing/color/sound analysis.
# Usage: bash scripts/analyze_ref.sh ref.mp4 [outdir]
set -e
IN="$1"
if [ -z "$IN" ]; then
  echo "Usage: bash scripts/analyze_ref.sh ref.mp4 [outdir]" >&2
  exit 2
fi
O="${2:-cache/ref_$(basename "${IN%.*}")}"
mkdir -p "$O/f"
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of compact "$IN" | tee "$O/info.txt"
ffmpeg -v error -y -t 15 -i "$IN" -vf "fps=4,scale=270:-2" "$O/f/%03d.jpg"
ffmpeg -v error -y -t 15 -i "$IN" -vf "fps=4,scale=270:-2,tile=6x10" -frames:v 1 -q:v 3 "$O/sheet.jpg" || true
ffmpeg -t 15 -i "$IN" -vf "select='gt(scene,0.28)',showinfo" -f null - 2>&1 | grep -o "pts_time:[0-9.]*" | cut -d: -f2 > "$O/cuts.txt" || true
ffmpeg -v error -y -t 15 -i "$IN" -lavfi "showspectrumpic=s=1500x400:legend=1:scale=log:fscale=log" "$O/spectrogram.png" || true
ffmpeg -v error -y -t 15 -i "$IN" -ac 1 -ar 16000 "$O/audio.wav"
python3 - "$O" << 'PY' || true
import json, pathlib, re, sys
out = pathlib.Path(sys.argv[1])
info = (out / "info.txt").read_text(errors="ignore")
dur_m = re.search(r"duration=([0-9.]+)", info)
w_m = re.search(r"width=([0-9]+)", info)
h_m = re.search(r"height=([0-9]+)", info)
dur = float(dur_m.group(1)) if dur_m else 15.0
span = min(15.0, dur)
cuts = [float(x) for x in (out / "cuts.txt").read_text().splitlines() if x.strip()] if (out / "cuts.txt").exists() else []
metrics = {
    "duration_s": round(dur, 2),
    "analyzed_s": round(span, 2),
    "resolution": f"{w_m.group(1) if w_m else '?'}x{h_m.group(1) if h_m else '?'}",
    "cuts_s": cuts,
    "cuts_count": len(cuts),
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
