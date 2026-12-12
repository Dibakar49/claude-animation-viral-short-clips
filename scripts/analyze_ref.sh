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
ffmpeg -t 15 -i "$IN" -vf "select='gt(scene,0.3)',showinfo" -f null - 2>&1 | grep -o "pts_time:[0-9.]*" | cut -d: -f2 > "$O/cuts.txt" || true
ffmpeg -v error -y -t 15 -i "$IN" -lavfi "showspectrumpic=s=1500x400:legend=1:scale=log:fscale=log" "$O/spectrogram.png" || true
ffmpeg -v error -y -t 15 -i "$IN" -ac 1 -ar 16000 "$O/audio.wav"
echo "Done -> $O (sheet.jpg, cuts.txt, spectrogram.png, audio.wav)"
