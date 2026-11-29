"""Beat timings for one take: whisper word timestamps aligned to the known script.

    .venv/bin/python tools/align.py <take.wav> <lines.json> <out.json> [lang] [model]

The script and the transcript are compared character by character (spaces dropped); each script character gets the
time of the transcript character it matches; unmatched stretches (digits whisper wrote for spelled-out numbers,
misheard words) are interpolated between matched neighbours. Writes {"lines": [{"text", "start", "end"}], "duration",
"matched", "transcript"}.
"""
import difflib
import json
import sys

import whisper

wav, lines_path, out_path = sys.argv[1:4]
lang = sys.argv[4] if len(sys.argv) > 4 else "th"
model_name = sys.argv[5] if len(sys.argv) > 5 else "small"
lines = json.load(open(lines_path, encoding="utf-8"))
script = "".join(l.replace(" ", "") for l in lines)

model = whisper.load_model(model_name)
# condition_on_previous_text=False: long Thai takes otherwise fall into skipped or looping windows
res = model.transcribe(wav, language=lang, word_timestamps=True, condition_on_previous_text=False, fp16=False)
chars, times = [], []
for seg in res["segments"]:
    for w in seg.get("words", []):
        word = w["word"].replace(" ", "")
        for i, c in enumerate(word):
            chars.append(c)
            times.append(w["start"] + (w["end"] - w["start"]) * i / max(1, len(word)))
transcript = "".join(chars)

at = [None] * len(script)
for blk in difflib.SequenceMatcher(None, script, transcript, autojunk=False).get_matching_blocks():
    for k in range(blk.size):
        at[blk.a + k] = times[blk.b + k]
matched = sum(x is not None for x in at)
duration = float(whisper.audio.load_audio(wav).shape[0]) / whisper.audio.SAMPLE_RATE
known = [(i, t) for i, t in enumerate(at) if t is not None]
if not known:
    sys.exit("align: nothing matched (wrong language, or the take does not read the script)")
full = []
for i in range(len(script)):
    if at[i] is not None:
        full.append(at[i])
        continue
    prev = max((k for k in known if k[0] < i), default=(-1, 0.0), key=lambda k: k[0])
    nxt = min((k for k in known if k[0] > i), default=(len(script), duration), key=lambda k: k[0])
    full.append(prev[1] + (nxt[1] - prev[1]) * (i - prev[0]) / (nxt[0] - prev[0]))

out, pos = [], 0
for l in lines:
    out.append({"text": l, "start": round(full[pos], 3)})
    pos += len(l.replace(" ", ""))
for i, o in enumerate(out):
    o["end"] = out[i + 1]["start"] if i + 1 < len(out) else round(duration, 3)
json.dump({"lines": out, "duration": round(duration, 3), "matched": round(matched / len(script), 3), "transcript": res["text"]},
          open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"align: {matched}/{len(script)} characters matched, {duration:.2f} s")
