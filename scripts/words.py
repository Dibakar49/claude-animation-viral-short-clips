#!/usr/bin/env python3
"""Commercial-safe word-level timestamp & pacing extractor (faster-whisper + ffmpeg).

  python3 scripts/words.py input.mp4
  python3 scripts/words.py input.mp4 --lang hi --format turns --srt --vtt
"""
import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path


def extract_wav(src: Path, wav_path: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vn", "-ac", "1", "-ar", "16000", str(wav_path)],
        check=True,
    )


def format_ts(sec: float, vtt: bool = False) -> str:
    ms = max(0, int(round(sec * 1000)))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}{'.' if vtt else ','}{ms:03d}"


def write_subtitles(words: list[dict], out_path: Path, vtt: bool = False) -> None:
    lines = ["WEBVTT\n"] if vtt else []
    for idx, w in enumerate(words, 1):
        if not vtt:
            lines.append(str(idx))
        lines.append(f"{format_ts(w['s'], vtt)} --> {format_ts(w['e'], vtt)}")
        lines.append(w["w"])
        lines.append("")
    out_path.write_text("\n".join(lines), encoding="utf-8")


def transcribe(src: Path, model_name: str, lang: str | None) -> list[dict]:
    try:
        from faster_whisper import WhisperModel
    except ImportError as exc:
        raise SystemExit("faster-whisper is required. Install with: pip install faster-whisper") from exc

    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "audio.wav"
        extract_wav(src, wav)
        model = WhisperModel(model_name, device="cpu", compute_type="int8")
        kw = {"word_timestamps": True, "vad_filter": True}
        if lang and lang != "auto":
            kw["language"] = lang
        segs, _ = model.transcribe(str(wav), **kw)
        words = []
        for seg in segs:
            for w in seg.words or []:
                txt = (w.word or "").strip()
                if txt:
                    words.append({"w": txt, "s": round(float(w.start), 3), "e": round(float(w.end), 3)})
        return words


def compute_stats(words: list[dict]) -> dict:
    if not words:
        return {"words": 0, "duration_s": 0.0, "wpm": 0.0, "pauses_gt_400ms": []}
    dur = max(0.1, words[-1]["e"] - words[0]["s"])
    pauses = []
    for a, b in zip(words, words[1:]):
        gap = round(b["s"] - a["e"], 3)
        if gap >= 0.4:
            pauses.append({"at": a["e"], "gap_s": gap, "after": a["w"]})
    return {"words": len(words), "duration_s": round(dur, 2), "wpm": round((len(words) / dur) * 60.0, 1), "pauses_gt_400ms": pauses}


def main() -> None:
    ap = argparse.ArgumentParser(description="Extract word-level timestamps & speech pacing with faster-whisper + ffmpeg.")
    ap.add_argument("input", help="Input audio or video file")
    ap.add_argument("--out", help="Output JSON path (default: <input>.words.json)")
    ap.add_argument("--model", default=os.environ.get("WHISPER_MODEL", "base"), help="Whisper model (default: base)")
    ap.add_argument("--lang", default="auto", help="Language code (e.g. hi, en, auto)")
    ap.add_argument("--format", choices=["flat", "turns"], default="flat", help="Output JSON schema")
    ap.add_argument("--turn", type=int, default=1, help="Turn ID when --format turns")
    ap.add_argument("--srt", action="store_true", help="Also write <input>.srt")
    ap.add_argument("--vtt", action="store_true", help="Also write <input>.vtt")
    args = ap.parse_args()

    src = Path(args.input).resolve()
    if not src.exists():
        raise SystemExit(f"Input not found: {src}")

    words = transcribe(src, args.model, args.lang)
    out = Path(args.out).resolve() if args.out else src.with_suffix(".words.json")
    stats = compute_stats(words)

    if args.format == "turns":
        payload = {"stats": stats, "turns": [{"turn": args.turn, "words": [{"w": w["w"], "t": w["s"], "end": w["e"]} for w in words]}]}
    else:
        payload = words

    out.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    if args.srt:
        write_subtitles(words, src.with_suffix(".srt"), vtt=False)
    if args.vtt:
        write_subtitles(words, src.with_suffix(".vtt"), vtt=True)

    for w in words[:25]:
        print(f"{w['s']:7.2f}  {w['w']}")
    if len(words) > 25:
        print(f"  ... ({len(words) - 25} more words)")
    print(f"Saved {stats['words']} words ({stats['wpm']} WPM, {len(stats['pauses_gt_400ms'])} pauses >= 0.4s) -> {out}")


if __name__ == "__main__":
    main()
