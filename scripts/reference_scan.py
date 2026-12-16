"""Scan every decoded frame and the mono audio envelope. Store only derived measurements."""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np


def stream(path, args, size):
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(path), *args, "-"]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        while chunk := proc.stdout.read(size):
            yield chunk
        if proc.wait():
            raise RuntimeError(f"decode failed for {path.name}")


def scan(path):
    meta = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,avg_frame_rate",
        "-of", "json", str(path)]))["streams"]
    video = next(s for s in meta if s["codec_type"] == "video")
    n, d = map(int, video["avg_frame_rate"].split("/"))
    fps = n / d
    previous = None
    stats = []
    args = ["-map", "0:v:0", "-vf", "scale=72:128:flags=area", "-fps_mode", "passthrough",
            "-pix_fmt", "rgb24", "-f", "rawvideo"]
    for frame in stream(path, args, 72 * 128 * 3):
        rgb = np.frombuffer(frame, np.uint8).reshape(-1, 3).astype(np.float32)
        y = rgb @ np.array([.2126, .7152, .0722], np.float32)
        delta = 0 if previous is None else np.abs(y - previous).mean()
        stats.append([delta, y.mean(), y.std(), np.ptp(rgb, axis=1).mean()])
        previous = y
    if not stats:
        raise ValueError("no video frames")
    stats = np.array(stats, dtype=float)
    change = stats[:, 0]
    events = []
    for i in np.argsort(-change, kind="stable"):
        if change[i] < 18:
            break
        if all(abs(i - other) >= fps * .25 for other in events):
            events.append(int(i))
    rms = []
    if any(s["codec_type"] == "audio" for s in meta):
        for chunk in stream(path, ["-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "f32le"], 6400):
            power = np.mean(np.frombuffer(chunk, "<f4") ** 2)
            rms.append(round(float(10 * np.log10(max(float(power), 1e-10))), 1))
    seconds = []
    for sec in range(int(np.ceil(len(stats) / fps))):
        block = stats[round(sec * fps):round((sec + 1) * fps)]
        if len(block):
            seconds.append(dict(zip(["change", "luma", "contrast", "channel_range"],
                                    block.mean(axis=0).round(2).tolist())))
    return {"width": video["width"], "height": video["height"], "fps": fps, "frames": len(stats),
            "seconds": round(len(stats) / fps, 3), "mean_luma": round(float(stats[:, 1].mean()), 1),
            "mean_channel_range": round(float(stats[:, 3].mean()), 1),
            "visual_change_candidates_s": [round(i / fps, 3) for i in sorted(events)],
            "per_second": seconds, "audio_rms_dbfs_100ms": rms}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("report", type=Path)
    args = parser.parse_args()
    if args.report.suffix.lower() != ".json" or args.video.resolve() == args.report.resolve():
        parser.error("provide a separate .json report path")
    result = scan(args.video)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(result, indent=2) + "\n")
