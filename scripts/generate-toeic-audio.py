#!/usr/bin/env python3
"""Render exported TOEIC listening text to browser-playable, offline MP3 assets.

Usage: python scripts/generate-toeic-audio.py INPUT_JSON OUTPUT_DIRECTORY MANIFEST_JSON
Requires FFmpeg built with libflite and libmp3lame. No network service is used.
INPUT_JSON must have examId and a questions array with id, part, and audioText.
"""

import array
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import wave


def run(args):
    return subprocess.run(args, check=True, capture_output=True, text=True)


def segments(question):
    text = question["audioText"]
    if question["part"] == "Part 2":
        # Preserve the original wording and response labels, only insert pauses.
        chunks = re.split(r"\s+(?=[ABC]\.\s)", text)
        return [(chunk, "slt", 0.55) for chunk in chunks]
    if question["part"] == "Part 3":
        return [(chunk.strip(), "slt" if i % 2 == 0 else "rms", 0.35)
                for i, chunk in enumerate(text.splitlines()) if chunk.strip()]
    return [(text, "slt", 0.0)]


def render(question, destination, work):
    pcm = bytearray(b"\x00\x00" * 4000)  # 250 ms to avoid clipped starts.
    for i, (text, voice, pause) in enumerate(segments(question)):
        source = work / f"segment-{i}.txt"
        rendered = work / f"segment-{i}.wav"
        source.write_text(text, encoding="utf-8")
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
             "-f", "lavfi", "-i", f"flite=textfile={source}:voice={voice}",
             "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", str(rendered)])
        with wave.open(str(rendered), "rb") as stream:
            assert stream.getframerate() == 16000 and stream.getnchannels() == 1
            pcm.extend(stream.readframes(stream.getnframes()))
        pcm.extend(b"\x00\x00" * round(16000 * pause))
    pcm.extend(b"\x00\x00" * 4000)
    combined = work / "combined.wav"
    with wave.open(str(combined), "wb") as stream:
        stream.setnchannels(1)
        stream.setsampwidth(2)
        stream.setframerate(16000)
        stream.writeframes(pcm)
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(combined),
         "-af", "loudnorm=I=-18:TP=-2:LRA=7", "-ar", "44100", "-ac", "1",
         "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1",
         "-metadata", "comment=Original practice text; synthetic CMU Flite speech. Not ETS audio.",
         str(destination)])


def inspect(path):
    probe = json.loads(run(["ffprobe", "-v", "error", "-show_entries",
                           "format=duration,size:stream=codec_name,sample_rate,channels",
                           "-of", "json", str(path)]).stdout)
    # Decode the entire MP3 and inspect samples to catch empty/silent/truncated output.
    result = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le",
                             "-ar", "16000", "-ac", "1", "-"],
                            check=True, capture_output=True)
    samples = array.array("h", result.stdout)
    if sys.byteorder != "little":
        samples.byteswap()
    peak = max(abs(value) for value in samples)
    rms = math.sqrt(sum(value * value for value in samples) / len(samples))
    assert peak > 1000 and rms > 100, f"Silent or abnormally quiet output: {path}"
    assert float(probe["format"]["duration"]) > 5
    return {"durationSeconds": round(float(probe["format"]["duration"]), 3),
            "sizeBytes": int(probe["format"]["size"]),
            "codec": probe["streams"][0]["codec_name"],
            "sampleRate": int(probe["streams"][0]["sample_rate"]),
            "channels": probe["streams"][0]["channels"],
            "peakDbfs": round(20 * math.log10(peak / 32768), 2),
            "rmsDbfs": round(20 * math.log10(rms / 32768), 2),
            "decodeVerified": True}


def main():
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    payload = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    output = Path(sys.argv[2]).resolve()
    output.mkdir(parents=True, exist_ok=True)
    generated = {}
    counts = {}
    files = []
    questions = {}
    with tempfile.TemporaryDirectory(prefix="toeic-audio-") as temp:
        work = Path(temp)
        for question in payload["questions"]:
            transcript = question["audioText"]
            key = (question["part"], transcript)
            digest = hashlib.sha256(transcript.encode("utf-8")).hexdigest()
            if key not in generated:
                part = "p" + question["part"].split()[-1]
                counts[part] = counts.get(part, 0) + 1
                name = f"{part}-{counts[part]:02d}.mp3"
                path = output / name
                render(question, path, work)
                details = {"file": name, "url": f"/toeic/pretest/{name}",
                           "transcriptHash": digest, **inspect(path)}
                files.append(details)
                generated[key] = details
                print(json.dumps(details), flush=True)
            asset = generated[key]
            questions[question["id"]] = {"url": asset["url"], "transcriptHash": digest}
    manifest = {"examId": payload["examId"], "engine": "CMU Flite through FFmpeg",
                "voices": ["slt", "rms"], "questions": questions, "files": files}
    Path(sys.argv[3]).write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
                               encoding="utf-8")
    print(f"Verified {len(files)} audio files for {len(questions)} questions.")


if __name__ == "__main__":
    main()
