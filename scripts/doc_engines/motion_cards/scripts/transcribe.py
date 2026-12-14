"""Word timestamps from audio/video when there's no transcript.
usage: python3 transcribe.py media.(mp4|mp3|wav) > words.txt   -> lines "start word"
Tries faster-whisper (best; needs model download), then pocketsphinx (offline, bundled model, rougher):
  pip install faster-whisper   |   pip install pocketsphinx"""
import sys, subprocess, tempfile, os
src = sys.argv[1]
try:
    from faster_whisper import WhisperModel
    m = WhisperModel('base.en', compute_type='int8')
    segs, _ = m.transcribe(src, word_timestamps=True)
    for s in segs:
        for w in s.words: print(f'{w.start:.2f} {w.word.strip()}')
    sys.exit(0)
except Exception as e:
    print(f'# faster-whisper unavailable ({type(e).__name__}); using pocketsphinx', file=sys.stderr)
from pocketsphinx import Decoder
raw = tempfile.mktemp(suffix='.raw')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '16000', '-f', 's16le', raw], check=True)
d = Decoder(samprate=16000); d.start_utt(); d.process_raw(open(raw, 'rb').read(), full_utt=True); d.end_utt()
for s in d.seg():
    if not s.word.startswith(('<', '[')): print(f'{s.start_frame/100:.2f} {s.word.split("(")[0]}')
os.remove(raw)
print('# pocketsphinx is approximate: fix misheard words against the script, keep the timings', file=sys.stderr)
