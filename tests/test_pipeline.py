import contextlib
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from templates.plan import plan_src as planner


def validate(plan):
    return subprocess.run(["node", "scripts/route_video.mjs", "--validate", "-"],
                          input=json.dumps(plan), text=True, capture_output=True)


class PipelineTests(unittest.TestCase):
    def test_hindi(self):
        words = [{"turn": 1, "w": w} for w in ["आज।", "बारिश", "बारिश!"]]
        self.assertIs(planner.find(words, 1, "बारिश"), words[1])
        self.assertIs(planner.find(words, 1, "बारिश", 2), words[2])
        self.assertNotEqual(planner.norm("कल"), planner.norm("कला"))
        self.assertEqual(planner.norm("CAFÉ"), planner.norm("cafe\u0301"))
        self.assertEqual(planner.chunk_count(words[:2]), 2)
        self.assertEqual(planner.chunk_count([{"w": "विश्वविद्यालय"}, {"w": "है"}]), 2)

    def test_generated_plan(self):
        with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()):
            root = Path(tmp)
            source = root / "input.words.json"
            source.write_text(json.dumps([{"w": "आज।", "s": 0, "e": 1}, {"w": "बारिश", "s": 2, "e": 3}]))
            with patch.multiple(planner, SHOTS=[("A", (1, "आज", 1), "day", ""), ("B", (1, "बारिश", 1), "day", "")],
                                TAGS=[], ACCENT=set(), MODE="multi-engine-hybrid",
                                SHOT_ROUTES={"B": ("story_engine:motion_cards", "split")}):
                planner.main(source, root / "plan.ts")
            plan = json.loads((root / "plan.json").read_text())
            self.assertEqual(plan["beats"][1]["captionYPct"], 0.49)
            self.assertEqual(plan["beats"][1]["t"], 1.8)
            self.assertEqual(plan["beats"][1]["engine"], "story_engine:motion_cards")
            result = validate(plan)
            self.assertEqual(result.returncode, 0, result.stderr)

    def test_original_turns(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "input.json"
            source.write_text(json.dumps({"turns": [{"turn": 0, "words": [{"w": "Hi", "t": 0, "end": 1}]}]}))
            self.assertEqual(planner.load(source), [{"turn": 0, "w": "Hi", "t": 0, "end": 1}])

    def test_bad_routes(self):
        good = {"engine": "remotion:Character3D", "layout": "split"}
        for beat, mode in [(None, "pure-3d-toon"), (good, "anything"), (good, "pure-map"),
                           (dict(good, engine="toString"), "pure-3d-toon"),
                           (dict(good, captionYPct="oops"), "pure-3d-toon"),
                           (dict(good, captionYPct=0.7), "pure-3d-toon")]:
            with self.subTest(beat=beat, mode=mode):
                result = validate({"mode": mode, "beats": [beat]})
                self.assertEqual(result.returncode, 1)
                self.assertFalse(json.loads(result.stderr)["valid"])

    def test_failed_ffmpeg(self):
        with tempfile.TemporaryDirectory() as tmp:
            stub = Path(tmp) / "ffmpeg"
            stub.write_text("#!/bin/sh\necho broken\nexit 127\n")
            stub.chmod(0o755)
            result = subprocess.run(["bash", "scripts/preflight.sh"], text=True, capture_output=True,
                                    env=dict(os.environ, PATH=tmp + os.pathsep + os.environ["PATH"]))
            self.assertIn("MISS ffmpeg", result.stdout)
            self.assertEqual(result.returncode, 1)

    def test_shot_direction_and_globe(self):
        route = {"engine": "map_engine:globe", "layout": "full"}
        direction = {"cut": "match", "hold": 0.8, "focus": "coast", "reference": "R10 54–55"}
        shot = dict(route, id="A", t=0, end=2, direction=direction)
        plan = {"mode": "pure-map", "beats": [route], "shots": [shot]}
        self.assertEqual(validate(plan).returncode, 0)
        for key, value in [("hold", 3), ("hold", -1), ("cut", "unknown"), ("focus", "")]:
            with self.subTest(key=key, value=value):
                invalid = dict(shot, direction={**direction, key: value})
                self.assertEqual(validate(dict(plan, shots=[invalid])).returncode, 1)

    def test_full_reference_scan(self):
        from scripts.reference_scan import scan
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "silent.mp4"
            subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i",
                            "color=c=blue:s=72x128:d=16:r=2", "-c:v", "libx264", str(file)], check=True)
            report = scan(file)
            self.assertEqual(report["frames"], 32)
            self.assertEqual(len(report["per_second"]), 16)
            self.assertEqual(report["visual_change_candidates_s"], [])
            self.assertEqual(report["audio_rms_dbfs_100ms"], [])
