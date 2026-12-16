"""Plan source for a vertical insta-short-ai Short: shots, accents, routes, direction and tags
anchored to WORDS of the voice-over, not to seconds.
Re-run after every VO change; the times move with the words. Run it from the project folder; it writes
src/plan.gen.ts, plan.json (compatible with `node scripts/route_video.mjs --validate plan.json`),
and PLAN.md and prints a short report.

    python3 plan/plan_src.py vo/timings.json [src/plan.gen.ts]

Supports both:
  - turns format: {"turns": [{"turn": 1, "words": [{"w": "Hello", "t": 0.12, "end": 0.48}, ...]}, ...]}
  - flat *.words.json: [{"w": "Hello", "t": 0.12, "end": 0.48}, ...] or {"words": [...]} (defaults to turn 1)

FIRST edit MODE, DEFAULT_ROUTE, SHOTS, SHOT_ROUTES, DIRECTION, ACCENT and TAGS below:
every anchor must be a word of YOUR voice-over.

The generated module plugs into the starter's captions:
    import { WORDS, ACCENT_WORDS, DURATION, FPS } from "./plan.gen";
    const chunks = makeChunks(WORDS as unknown as Word[], DURATION / FPS);
    <Captions chunks={chunks} t={t} accent={new Set(ACCENT_WORDS)} />
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

FPS = 30
LEAD = 2  # captions appear 2 frames before the word (applied by makeChunks in core/captions.tsx)

# ---- AI semantic routing (use mode and engine IDs from `node scripts/route_video.mjs --catalog`) ---------------
# Starter defaults to pure 3D toon. Switch to "multi-engine-hybrid" when mixing 3D, maps, documentary, or motion2d.
MODE = "pure-3d-toon"
DEFAULT_ROUTE = {"engine": "remotion:Character3D", "layout": "full"}

# Per-shot route overrides: { shot_id: {"engine": "...", "layout": "full"|"split", "colorProfile": "..."} }
SHOT_ROUTES = {
    # "S02": {"engine": "map_engine:kaz_map", "layout": "split", "colorProfile": "coolDoc"},
}

# Per-shot editorial direction (validated by route_video.mjs --validate):
# cut options: hold, continuous, hard, match, action, occlusion, iris, J, L, dissolve, whip,
#              zoomPunch, foregroundWipe, splitExpand, reaction, graphicMatch, audioDriven
DIRECTION = {
    # "S01": {"reference": "R09 13-18", "focus": "retain hero and key object", "cut": "continuous", "hold": 0.6},
}

# ---- the story, by words ---------------------------------------------------------------------------------------
# A shot is a setup (a set, a mood, a lens). Inside it the beat rig moves the camera about once a second (SKILL.md
# section 1); change setups only where the picture must change (a new subject, a reaction, the payoff).
SHOTS = [
    # id,     anchor (turn, word, nth), mood,   lens note
    ("S01", (1, "first", 1), "day", "medium, hero 3/4, face at ~38% of the height"),
    ("S02", (1, "then", 1), "dusk", "wide establishing, the key object in frame"),
    ("S03", (2, "finally", 1), "golden", "close-up payoff"),
]
# Optional: key words for an accent color (captions are all white by default); at most one per sentence.
ACCENT = {(1, "first"), (2, "finally")}
# Painted tags: only the story's key facts, on the key object, about one per 15 s. Never on everything.
TAGS = [
    # (turn, word, text, on-object note)
    (1, "first", "OPEN", "painted on the key object"),
]
# Optional beats: (turn, word, nth, move, dur). If empty, auto-generates ~1 beat/s from sentence starts & clauses.
BEATS = [
    # (1, "first", 1, "PUSH", 0.63),
]


def norm(w):
    """the same normalization as core/captions.tsx: NFC lowercase, keep Unicode letters, marks, digits, ' and -"""
    s = unicodedata.normalize("NFC", w).lower()
    return "".join(c for c in s if unicodedata.category(c)[0] in ("L", "M", "N") or c in "'-")


def load(p):
    raw = json.loads(Path(p).read_text(encoding="utf8"))
    words = []
    if isinstance(raw, list):
        # Flat *.words.json list -> defaults to turn 1
        for w in raw:
            txt = w.get("w") if "w" in w else w.get("word", "")
            t0 = w.get("t") if "t" in w else w.get("start", w.get("s", 0.0))
            t1 = w.get("end", w.get("e", t0 + 0.2))
            words.append({"turn": int(w.get("turn", 1)), "w": str(txt), "t": float(t0), "end": float(t1)})
    elif isinstance(raw, dict) and "turns" in raw:
        for tr in raw["turns"]:
            for w in tr["words"]:
                words.append({"turn": int(tr["turn"]), "w": str(w["w"]), "t": float(w["t"]), "end": float(w["end"])})
    elif isinstance(raw, dict) and "words" in raw:
        for w in raw["words"]:
            txt = w.get("w") if "w" in w else w.get("word", "")
            t0 = w.get("t") if "t" in w else w.get("start", w.get("s", 0.0))
            t1 = w.get("end", w.get("e", t0 + 0.2))
            words.append({"turn": int(w.get("turn", 1)), "w": str(txt), "t": float(t0), "end": float(t1)})
    else:
        raise SystemExit(f"Unsupported timings format in {p}")
    if not words:
        raise SystemExit(f"no words in {p}")
    return words


def find(words, turn, word, nth=1):
    k = 0
    for w in words:
        if w["turn"] == turn and norm(w["w"]) == norm(word):
            k += 1
            if k == nth:
                return w
    turns = sorted({w["turn"] for w in words})
    raise SystemExit(f"anchor not found: turn {turn} word {word!r} #{nth} (turns in this file: {turns}); "
                     "edit SHOTS / ACCENT / TAGS to words of your voice-over")


def chunk_count(words):
    """the same 1-2 word rule as makeChunks() in core/captions.tsx, for the report"""
    letters = lambda s: sum(1 for c in unicodedata.normalize("NFC", s) if unicodedata.category(c)[0] in ("L", "M", "N"))
    i = n = 0
    while i < len(words):
        w = words[i]["w"]
        nx = words[i + 1]["w"] if i + 1 < len(words) else None
        two = nx is not None and not re.search(r"[.?!,।]$", w) and letters(w) <= 4 and letters(nx) <= 5 \
            and letters(w) + letters(nx) <= 9
        i += 2 if two else 1
        n += 1
    return n


def shot_at_time(shots, spoken_t):
    active = shots[0]
    for s in shots:
        if s["t"] <= spoken_t + 1e-6:
            active = s
    return active


def main(p, out):
    out = Path(out)
    if not out.parent.is_dir():
        raise SystemExit(f"{out.parent} does not exist: run this from the project folder or pass the output path")
    words = load(p)
    total = words[-1]["end"] + 0.6
    shots = []
    for i, (sid, (tn, wd, nth), mood, note) in enumerate(SHOTS):
        t0 = 0.0 if i == 0 else find(words, tn, wd, nth)["t"]
        ov = SHOT_ROUTES.get(sid, {})
        if isinstance(ov, tuple):
            ov = {"engine": ov[0], "layout": ov[1] if len(ov) > 1 else "full"}
        route = {**DEFAULT_ROUTE, **ov}
        layout = route.get("layout", "full")
        shot_obj = {
            "id": sid,
            "t": round(t0, 3),
            "mood": mood,
            "note": note,
            "engine": route["engine"],
            "layout": layout,
            "captionYPct": 0.49 if layout == "split" else 0.7,
        }
        if route.get("colorProfile"):
            shot_obj["colorProfile"] = route["colorProfile"]
        if sid in DIRECTION:
            shot_obj["direction"] = DIRECTION[sid]
        shots.append(shot_obj)
    for a, b in zip(shots, shots[1:] + [{"t": total}]):
        a["end"] = round(b["t"], 3)
        dur_s = a["end"] - a["t"]
        if dur_s < 1.2:
            print(f"WARN {a['id']} is only {dur_s:.2f} s (target 1.2-3.2 s for Shorts)")
        if "direction" in a and "hold" in a["direction"] and a["direction"]["hold"] > dur_s:
            print(f"WARN {a['id']} direction.hold ({a['direction']['hold']} s) exceeds shot duration ({dur_s:.2f} s)")
    for tn, wd in ACCENT:
        find(words, tn, wd)  # every accent word must exist
    accent_words = sorted({norm(wd) for _, wd in ACCENT})
    tags = [{"text": tx, "t": round(find(words, tn, wd)["t"], 3), "note": nt} for tn, wd, tx, nt in TAGS]

    # Beat routes follow the spoken anchor BEFORE the 6-frame camera lead
    if BEATS:
        beats = []
        for tn, wd, nth, mv, dr in BEATS:
            wt = find(words, tn, wd, nth)["t"]
            sh = shot_at_time(shots, wt)
            beat = {
                "t": round(max(0.0, wt - 6 / FPS), 3),
                "move": mv,
                "dur": dr,
                "word": wd,
                "engine": sh["engine"],
                "layout": sh["layout"],
                "captionYPct": sh["captionYPct"],
            }
            if sh.get("colorProfile"):
                beat["colorProfile"] = sh["colorProfile"]
            beats.append(beat)
    else:
        moves = ["PUSH", "ORBIT_R", "DOLLY_L", "SLOWPUSH", "ORBIT_L", "CRANE_UP"]
        beats, last_t = [], -1.0
        for i, w in enumerate(words):
            is_start = i == 0 or bool(re.search(r"[.?!,]$", words[i - 1]["w"]))
            if (is_start and w["t"] - last_t >= 0.75) or (w["t"] - last_t >= 1.15):
                sh = shot_at_time(shots, w["t"])
                beat = {
                    "t": round(max(0.0, w["t"] - 6 / FPS), 3),
                    "move": moves[len(beats) % len(moves)],
                    "dur": 0.63,
                    "word": w["w"],
                    "engine": sh["engine"],
                    "layout": sh["layout"],
                    "captionYPct": sh["captionYPct"],
                }
                if sh.get("colorProfile"):
                    beat["colorProfile"] = sh["colorProfile"]
                beats.append(beat)
                last_t = w["t"]

    bpm = (len(beats) / max(0.1, total)) * 60.0
    hook_beats = sum(1 for b in beats if b["t"] <= 3.0)
    print(f"{len(shots)} shots, {len(beats)} beats ({bpm:.1f}/min, {hook_beats} in 0-3s hook), "
          f"{chunk_count(words)} caption chunks, {len(accent_words)} accent words, {len(tags)} tags, {total:.2f} s")
    if bpm < 48 or bpm > 64:
        print(f"WARN beats/min ({bpm:.1f}) outside Shorts target 56 ± 4")
    if total >= 3.0 and hook_beats < 2:
        print(f"WARN only {hook_beats} beat(s) in first 3.0 s hook (target >= 2)")
    if len(accent_words) > max(1, total / 4):
        print("WARN too many accents: about one per sentence")
    if len(tags) > max(1, total / 15 + 1):
        print("WARN too many tags: about one per 15 s, key facts only")

    rows = [[w["w"], round(w["t"], 3), round(w["end"], 3)] for w in words]
    out.write_text(
        "// generated by plan/plan_src.py; do not edit\n"
        f"export const MODE = {json.dumps(MODE)} as const;\n"
        f"export const FPS = {FPS};\nexport const DURATION = {round(total * FPS)};\n"
        f"export const SHOTS = {json.dumps(shots)} as const;\n"
        f"export const BEATS = {json.dumps(beats)} as const;\n"
        "/** [text, onset s, end s] for makeChunks() in core/captions.tsx */\n"
        f"export const WORDS = {json.dumps(rows)} as const;\n"
        f"export const ACCENT_WORDS = {json.dumps(accent_words)} as const;\n"
        f"export const TAGS = {json.dumps(tags)} as const;\n", encoding="utf8")

    plan = out.parent.parent / "plan.json" if out.parent.name == "src" else out.with_suffix(".json")
    plan.write_text(json.dumps({
        "mode": MODE,
        "fps": FPS,
        "duration_s": round(total, 3),
        "beats_per_min": round(bpm, 1),
        "hook_beats_3s": hook_beats,
        "shots": shots,
        "beats": beats,
        "accent_words": accent_words,
        "tags": tags,
    }, indent=2), encoding="utf8")

    plan_md = plan.with_name("PLAN.md")
    md_lines = [
        "# Short Plan",
        "",
        f"- **Mode:** `{MODE}`",
        f"- **Duration:** {total:.2f} s ({round(total * FPS)} frames @ {FPS} fps)",
        f"- **Beats:** {len(beats)} ({bpm:.1f} beats/min — target 56 ± 4; {hook_beats} in 0–3s hook)",
        f"- **Captions:** {chunk_count(words)} chunks",
        "",
        "## Shots",
        "| ID | Start (s) | End (s) | Engine | Layout | Mood | Cut | Lens / Note |",
        "|---|---|---|---|---|---|---|---|",
        *[
            f"| {s['id']} | {s['t']:.2f} | {s['end']:.2f} | `{s['engine']}` | {s['layout']} | {s['mood']} | "
            f"{s.get('direction', {}).get('cut', '—')} | {s['note']} |"
            for s in shots
        ],
        "",
        "## Beats",
        "| t (s) | Move | Dur (s) | Engine | Layout | Anchor Word |",
        "|---|---|---|---|---|---|",
        *[
            f"| {b['t']:.2f} | {b['move']} | {b['dur']:.2f} | `{b['engine']}` | {b['layout']} | {b['word']} |"
            for b in beats
        ],
    ]
    plan_md.write_text("\n".join(md_lines) + "\n", encoding="utf8")
    print("wrote", out, plan, "and", plan_md)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "vo/timings.json", sys.argv[2] if len(sys.argv) > 2 else "src/plan.gen.ts")
