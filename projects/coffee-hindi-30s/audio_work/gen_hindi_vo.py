import asyncio
import json
import subprocess
from pathlib import Path
import edge_tts

VOICE = "hi-IN-MadhurNeural"
RATE = "+28%"
GAP = 0.20
TOTAL_TARGET = 30.0

TURNS = [
    "हर सुबह कॉफ़ी पीते वक्त क्या आप जानते हैं, इसके पीछे सीक्रेट स्मगलिंग और दिमाग़ बदलने की कहानी है?",
    "सोलह सौ के दशक में मोका पोर्ट ने कॉफ़ी के बीज लॉक कर रखे थे, जब तक एक स्मगलर सात दाने चुरा नहीं ले गया।",
    "वो सात दाने समंदर पार यमन से यूरोप और साउथ अमेरिका पहुँचे, और व्यापार से बड़े साम्राज्य बना दिए।",
    "एक घूँट पेट में जाते ही, कैफ़ीन खून से दिमाग़ तक पहुँचता है, थकान रोकता है और अलर्टनेस पचासी प्रतिशत बढ़ाता है।",
    "तो आपका सुबह का कप सिर्फ़ ड्रिंक नहीं, चार सौ साल का इतिहास है।",
]

OUT_DIR = Path("projects/coffee-hindi-30s/audio_work")
TURNS_DIR = OUT_DIR / "turns_synced"
TURNS_DIR.mkdir(parents=True, exist_ok=True)


async def synth_turn(idx: int, text: str):
    raw_mp3 = OUT_DIR / f"synced_raw_{idx:02d}.mp3"
    comm = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary")
    words = []
    with open(raw_mp3, "wb") as f:
        async for ch in comm.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({
                    "text": ch["text"],
                    "a": ch["offset"] / 1e7,
                    "b": (ch["offset"] + ch["duration"]) / 1e7,
                })
    if not words:
        raise RuntimeError(f"No WordBoundary events for turn {idx}")
    trim_start = max(0.0, words[0]["a"] - 0.02)
    trim_end = words[-1]["b"] + 0.05
    dur = trim_end - trim_start
    clean_wav = TURNS_DIR / f"turn_{idx:02d}.wav"
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-ss", f"{trim_start:.4f}",
            "-t", f"{dur:.4f}",
            "-i", str(raw_mp3),
            "-ar", "48000", "-ac", "2",
            str(clean_wav),
        ],
        check=True,
        capture_output=True,
    )
    shifted = [
        {"text": w["text"], "a": w["a"] - trim_start, "b": w["b"] - trim_start}
        for w in words
    ]
    return dur, shifted


async def main():
    cursor = 0.0
    all_words = []
    turn_spans = []
    for i, text in enumerate(TURNS, 1):
        dur, words = await synth_turn(i, text)
        turn_spans.append((i, cursor, cursor + dur, dur))
        for w in words:
            all_words.append((w["text"], cursor + w["a"], cursor + w["b"]))
        cursor += dur + GAP

    pad_end = max(0.4, TOTAL_TARGET - cursor)
    print("Turn spans:", [(i, round(a, 3), round(b, 3)) for i, a, b, _ in turn_spans])
    print(f"Total speech+gaps={cursor:.3f}s, pad_end={pad_end:.3f}s")

    # Group into 1-2 word chunks (max 14 chars combined, don't cross sentence punctuation)
    chunks = []
    i = 0
    while i < len(all_words):
        w_txt, w_a, _ = all_words[i]
        pair = False
        if i + 1 < len(all_words):
            n_txt, n_a, _ = all_words[i + 1]
            ends = w_txt.endswith(("।", ",", "?", "!"))
            if not ends and (n_a - w_a) < 0.7 and len(w_txt) + len(n_txt) <= 13:
                pair = True
        if pair:
            ws = [w_txt, all_words[i + 1][0]]
            i += 2
        else:
            ws = [w_txt]
            i += 1
        chunks.append({"words": ws, "a": round(max(0.0, w_a - 2 / 30), 3), "b": 0.0})

    last_end = all_words[-1][2] + 0.35
    for k in range(len(chunks)):
        chunks[k]["b"] = chunks[k + 1]["a"] if k + 1 < len(chunks) else round(last_end, 3)

    ts_out = Path("projects/coffee-hindi-30s/src/captions.gen.ts")
    ts_out.write_text(
        "// Auto-generated from edge-tts WordBoundary timestamps\n"
        "import type { Chunk } from \"./insta-short-ai\";\n\n"
        f"export const CAPTION_UNTIL = {last_end:.3f};\n"
        f"export const CHUNKS: Chunk[] = {json.dumps(chunks, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )
    print(f"Wrote {ts_out} ({len(chunks)} chunks)")

    # Rebuild master.wav with exact turns_synced and pad_end
    subprocess.run(
        [
            "python3", "scripts/build_audio.py",
            "--vo-dir", str(TURNS_DIR),
            "--music", str(OUT_DIR / "track.wav"),
            "--music-db", "-15",
            "--sfx", str(OUT_DIR / "cues.json"),
            "--trim-tail", "0.0",
            "--gap", str(GAP),
            "--pad-end", f"{pad_end:.3f}",
            "--out", "projects/coffee-hindi-30s/public/audio/master.wav",
        ],
        check=True,
    )


if __name__ == "__main__":
    asyncio.run(main())
