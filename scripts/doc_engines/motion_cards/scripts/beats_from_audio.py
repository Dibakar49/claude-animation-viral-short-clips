"""Beat times from a music file, for cutting shots on the beat.
usage: python3 beats_from_audio.py music.mp3 > beats.json   (needs: pip install librosa)"""
import sys, json, librosa
y, sr = librosa.load(sys.argv[1], sr=None, mono=True)
tempo, frames = librosa.beat.beat_track(y=y, sr=sr)
beats = [round(float(t), 4) for t in librosa.frames_to_time(frames, sr=sr)]
print(json.dumps({"bpm": round(float(tempo if not hasattr(tempo, '__len__') else tempo[0]), 2), "beats": beats}))
