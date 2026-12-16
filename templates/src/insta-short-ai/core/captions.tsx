// Burned-in Shorts captions: 1–2 lowercase words per chunk (2 when both are short and not across a sentence end),
// swapped instantly on each chunk's onset, shown 2 frames early, held until the next onset; spoken punctuation kept.
// A heavy geometric sans (Poppins ExtraBold) 92 px at 1080 wide, a heavy dark stroke drawn under the fill, a soft
// shadow, centered at 70% of the frame height. Every word is white by default. An accent color is optional: pass
// `accentColor` and the few key words in `accent` (at most one per chunk, about one per sentence).
import React from "react";

export type Word = [string, number, number]; // text, onset s, end s
export type Chunk = { words: string[]; a: number; b: number };
const letters = (w: string) => w.replace(/[^\p{L}\p{N}\p{M}]/gu, "").length;

export const makeChunks = (words: Word[], pictureEnd: number, fps = 30): Chunk[] => {
  const out: Chunk[] = [];
  let i = 0;
  while (i < words.length) {
    const w = words[i];
    const n = words[i + 1];
    const endsSentence = /[.?!,।]$/.test(w[0]);
    const two = !!n && !endsSentence && letters(w[0]) <= 4 && letters(n[0]) <= 5 && letters(w[0]) + letters(n[0]) <= 9;
    const ws = two ? [w[0], n[0]] : [w[0]];
    out.push({ words: ws.map((x) => x.toLowerCase()), a: w[1] - 2 / fps, b: 0 });
    i += ws.length;
  }
  out.forEach((c, k) => (c.b = k + 1 < out.length ? out[k + 1].a : pictureEnd));
  return out;
};

const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}\p{M}'-]/gu, "");

export const Captions: React.FC<{
  chunks: Chunk[];
  t: number;
  /** optional: key words drawn in `accentColor` (normalized, lowercase); no effect while accentColor is white */
  accent?: Set<string>;
  accentColor?: string;
  /** hide after this time (the last word's end + ~0.35 s) */
  until?: number;
  width?: number;
  height?: number;
  /** Vertical center as fraction of frame height (default 0.7; use ~0.49 on divider or ~0.86 in SplitScreen2D) */
  yPct?: number;
  /** Optional scale multiplier for caption text (default 1; e.g. 0.88 in compact split-screen) */
  fontScale?: number;
}> = ({ chunks, t, accent = new Set(), accentColor = "#ffffff", until = Infinity, width = 1080, height = 1920, yPct = 0.7, fontScale = 1 }) => {
  const c = chunks.find((x) => t >= x.a && t < x.b);
  if (!c || t > until) return null;
  const k = (width / 1080) * fontScale;
  let used = false; // one accent word per chunk at most
  return (
    <div
      style={{
        position: "absolute",
        left: 48 * k,
        right: 48 * k,
        top: height * yPct - 70 * k,
        minHeight: 140 * k,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        alignContent: "center",
        gap: `${10 * k}px ${24 * k}px`,
        textAlign: "center",
        pointerEvents: "none",
      }}
    >
      {c.words.map((w, i) => {
        const key = !used && accent.has(norm(w));
        if (key) used = true;
        return (
          <span
            key={i}
            style={{
              fontFamily: "Poppins",
              fontWeight: 800,
              fontSize: 92 * k,
              lineHeight: 1.04,
              letterSpacing: -0.5 * k,
              color: key ? accentColor : "#ffffff",
              WebkitTextStroke: `${14 * k}px #120a10`,
              paintOrder: "stroke fill",
              textShadow: `0 ${8 * k}px ${18 * k}px rgba(0,0,0,0.65)`,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};
