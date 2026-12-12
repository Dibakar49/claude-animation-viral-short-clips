"""Automated audio mastering for insta-short-ai-skill (ffmpeg CLI).

Implements references/direction/audio-and-voice.md:
  1. Join per-turn VO WAVs/MP3s (optional tail trim) or process a single VO file.
  2. Mix continuous music bed at -14 dB under speech with -3 dB sidechain ducking + 0.6 s end fade.
  3. Mix word-anchored SFX cues at exact timestamps (leveled against speech).
  4. Two-pass loudnorm to -14 LUFS integrated, -1 dBTP, LRA <= 7.

Usage:
    python scripts/build_audio.py --vo vo/narrator.wav --out out/master.wav \\
        [--music audio/bed.mp3] [--sfx audio/cues.json] [--pad-end 0.7]
"""
import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path


def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True)


def duration_of(path: Path) -> float:
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)])
    return float(r.stdout.strip())


def join_vo_dir(vo_dir: Path, out_wav: Path, trim_tail: float, gap_s: float) -> Path:
    files = sorted([p for p in vo_dir.iterdir() if p.suffix.lower() in {".wav", ".mp3", ".m4a", ".flac"}])
    if not files:
        raise SystemExit(f"No audio files found in {vo_dir}")
    inputs = []
    chains = []
    for i, f in enumerate(files):
        inputs += ["-i", str(f)]
        d = max(0.05, duration_of(f) - trim_tail)
        chains.append(f"[{i}:a]atrim=0:{d:.3f},apad=pad_dur={gap_s:.3f},aformat=sample_rates=48000:channel_layouts=stereo[v{i}]")
    concat_in = "".join(f"[v{i}]" for i in range(len(files)))
    fc = ";".join(chains) + f";{concat_in}concat=n={len(files)}:v=0:a=1[vo]"
    run(["ffmpeg", "-y", *inputs, "-filter_complex", fc, "-map", "[vo]", str(out_wav)])
    return out_wav


def two_pass_loudnorm(src: Path, dst: Path, lufs=-14.0, tp=-1.0, lra=7.0):
    af1 = f"loudnorm=I={lufs}:TP={tp}:LRA={lra}:print_format=json"
    r = subprocess.run(["ffmpeg", "-y", "-i", str(src), "-af", af1, "-f", "null", "-"], capture_output=True, text=True, check=True)
    m = re.search(r'\{\s*"input_i"[\s\S]*?\}', r.stderr)
    if not m:
        raise SystemExit("loudnorm pass 1 did not emit JSON stats")
    st = json.loads(m.group(0))
    af2 = (
        f"loudnorm=I={lufs}:TP={tp}:LRA={lra}:linear=true:"
        f"measured_I={st['input_i']}:measured_TP={st['input_tp']}:"
        f"measured_LRA={st['input_lra']}:measured_thresh={st['input_thresh']}:offset={st['target_offset']}"
    )
    run(["ffmpeg", "-y", "-i", str(src), "-af", af2, "-ar", "48000", "-ac", "2", str(dst)])
    print(f"Mastered {dst} -> target {lufs} LUFS / {tp} dBTP (measured input {st['input_i']} LUFS, TP {st['input_tp']} dBTP)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vo", help="Single VO audio file")
    ap.add_argument("--vo-dir", help="Directory of per-turn VO files to join in sorted order")
    ap.add_argument("--music", help="Optional licensed music bed")
    ap.add_argument("--music-db", type=float, default=-14.0, help="Music bed level relative to speech (default -14 dB)")
    ap.add_argument("--sfx", help="Optional JSON list of {path, t, gain_db}")
    ap.add_argument("--trim-tail", type=float, default=0.02, help="Trim trailing TTS burst per turn (s)")
    ap.add_argument("--gap", type=float, default=0.18, help="Gap between joined turns (s, <= 0.25 for Shorts)")
    ap.add_argument("--pad-end", type=float, default=0.7, help="Trailing pad after last word (s)")
    ap.add_argument("--out", required=True, help="Output mastered audio path (.wav or .m4a)")
    args = ap.parse_args()

    if not args.vo and not args.vo_dir:
        raise SystemExit("Provide --vo or --vo-dir")

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        vo_wav = tmp / "vo.wav"
        if args.vo_dir:
            join_vo_dir(Path(args.vo_dir), vo_wav, args.trim_tail, args.gap)
        else:
            run(["ffmpeg", "-y", "-i", args.vo, "-ar", "48000", "-ac", "2", str(vo_wav)])

        vo_dur = duration_of(vo_wav)
        total_dur = vo_dur + args.pad_end
        vo_padded = tmp / "vo_pad.wav"
        run(["ffmpeg", "-y", "-i", str(vo_wav), "-af", f"apad=pad_dur={args.pad_end:.3f}", str(vo_padded)])

        inputs = ["-i", str(vo_padded)]
        mix_labels = ["[vo_main]"]
        fc_parts = ["[0:a]asplit=2[vo_main][vo_sc]"]
        idx = 1

        if args.music:
            inputs += ["-stream_loop", "-1", "-i", args.music]
            fade_t = max(0.0, total_dur - 0.6)
            fc_parts.append(
                f"[{idx}:a]atrim=0:{total_dur:.3f},volume={args.music_db}dB,"
                f"afade=t=out:st={fade_t:.3f}:d=0.6[mus_raw]"
            )
            fc_parts.append("[mus_raw][vo_sc]sidechaincompress=threshold=0.02:ratio=2.2:attack=15:release=220[mus_duck]")
            mix_labels.append("[mus_duck]")
            idx += 1

        if args.sfx:
            cues = json.loads(Path(args.sfx).read_text(encoding="utf8"))
            for c in cues:
                inputs += ["-i", c["path"]]
                ms = max(0, int(round(float(c["t"]) * 1000)))
                gdb = float(c.get("gain_db", -8.0))
                fc_parts.append(f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={gdb}dB,adelay={ms}|{ms}[sfx{idx}]")
                mix_labels.append(f"[sfx{idx}]")
                idx += 1

        premaster = tmp / "premaster.wav"
        if len(mix_labels) == 1:
            premaster = vo_padded
        else:
            fc = ";".join(fc_parts) + f";{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0[mix]"
            run(["ffmpeg", "-y", *inputs, "-filter_complex", fc, "-map", "[mix]", str(premaster)])

        two_pass_loudnorm(premaster, out_path)


if __name__ == "__main__":
    main()
