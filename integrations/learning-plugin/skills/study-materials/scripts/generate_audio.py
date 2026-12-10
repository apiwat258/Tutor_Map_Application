#!/usr/bin/env python3
"""Build consistent, verified listening MP3s with Microsoft Edge neural voices.

Usage: python generate_audio.py clips.json NEW_OUTPUT_DIRECTORY
Input: {"examId":"stable-id","language":"zh-CN","clips":[{"id":"clip-1",
  "questionIds":["q1"],"segments":[{"speaker":"female","text":"你好。"}]}]}
The output directory must not already exist. See the skill for preparation and QA.
"""
import argparse
import array
import asyncio
import hashlib
import importlib.metadata
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import wave

VOICES = {
    "zh-CN": {"female": "zh-CN-XiaoxiaoNeural", "male": "zh-CN-YunxiNeural"},
    "en-US": {"female": "en-US-JennyNeural", "male": "en-US-GuyNeural"},
    "th-TH": {"female": "th-TH-PremwadeeNeural", "male": "th-TH-NiwatNeural"},
}
RATE = "+0%"
SAMPLE_RATE = 44100
SAFE_ID = re.compile(r"^[A-Za-z0-9_-]{1,80}$")


def valid_id(value):
    return isinstance(value, str) and SAFE_ID.fullmatch(value) is not None


def validate_input(payload):
    if not isinstance(payload, dict) or not valid_id(payload.get("examId")):
        raise ValueError("examId must be a stable ID of 1–80 letters, digits, _ or -")
    language = payload.get("language")
    if language not in VOICES:
        raise ValueError("language must be zh-CN, en-US or th-TH")
    clips = payload.get("clips")
    if not isinstance(clips, list) or not 1 <= len(clips) <= 100:
        raise ValueError("Provide 1–100 clips")
    clip_ids, question_ids, total_chars = set(), set(), 0
    normalized = []
    for clip in clips:
        if not isinstance(clip, dict) or not valid_id(clip.get("id")) or clip["id"] in clip_ids:
            raise ValueError("Each clip needs a unique stable id")
        clip_ids.add(clip["id"])
        questions = clip.get("questionIds", [clip["id"]])
        if not isinstance(questions, list) or not questions or any(not valid_id(q) for q in questions):
            raise ValueError("questionIds must be a nonempty list of stable IDs")
        if len(set(questions)) != len(questions) or question_ids.intersection(questions):
            raise ValueError("A question may be assigned to only one clip")
        question_ids.update(questions)
        segments = clip.get("segments")
        if not isinstance(segments, list) or not 1 <= len(segments) <= 30:
            raise ValueError("Each clip needs 1–30 spoken segments")
        lines = []
        for index, segment in enumerate(segments):
            if not isinstance(segment, dict) or segment.get("speaker") not in VOICES[language]:
                raise ValueError("Each segment needs speaker female or male")
            text = segment.get("text")
            if not isinstance(text, str) or not text.strip() or len(text) > 5000:
                raise ValueError("Each segment needs 1–5000 characters of spoken text")
            text = text.strip()
            total_chars += len(text)
            pause = segment.get("pauseMs", 420 if index < len(segments) - 1 else 0)
            if isinstance(pause, bool) or not isinstance(pause, int) or not 0 <= pause <= 3000:
                raise ValueError("pauseMs must be an integer between 0 and 3000")
            lines.append({"speaker": segment["speaker"], "text": text, "pauseMs": pause})
        normalized.append({"id": clip["id"], "questionIds": questions, "segments": lines})
    if total_chars > 50000:
        raise ValueError("Use at most 50,000 spoken characters per batch")
    return {"examId": payload["examId"], "language": language, "clips": normalized}


def ffmpeg_path():
    executable = shutil.which("ffmpeg")
    if executable:
        return executable
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError as exc:
        raise RuntimeError("Install FFmpeg or imageio-ffmpeg==0.6.0") from exc


def run(args):
    return subprocess.run(args, check=True, capture_output=True)


def decode(ffmpeg, source):
    result = run([ffmpeg, "-v", "error", "-i", str(source), "-f", "s16le", "-ac", "1", "-ar", str(SAMPLE_RATE), "-"])
    samples = array.array("h")
    samples.frombytes(result.stdout)
    if sys.byteorder != "little":
        samples.byteswap()
    if not samples:
        raise ValueError("Audio has no decoded samples")
    return samples


async def synthesize(communicate, text, voice, source, transient_errors):
    for attempt in range(3):
        try:
            await asyncio.wait_for(communicate(text, voice, rate=RATE).save(str(source)), timeout=40)
            return
        except transient_errors:
            if attempt == 2:
                raise
            await asyncio.sleep(1.5 * (2 ** attempt))


async def generate(payload, output):
    output = output.resolve()
    if output.exists():
        raise FileExistsError("Choose a new output directory; existing files are never overwritten")
    try:
        import edge_tts
        import aiohttp
        from edge_tts.exceptions import ConnectionClosedBeforeAudio, NoAudioReceived
        from edge_tts.network import SSL_CTX
    except ImportError as exc:
        raise RuntimeError("Install edge-tts==7.4.2") from exc
    if os.environ.get("SSL_CERT_FILE"):
        SSL_CTX.load_verify_locations(cafile=os.environ["SSL_CERT_FILE"])
    if not SSL_CTX.check_hostname or SSL_CTX.verify_mode.name != "CERT_REQUIRED":
        raise RuntimeError("TLS certificate verification must remain enabled")
    ffmpeg = ffmpeg_path()
    voices = await asyncio.wait_for(edge_tts.list_voices(), timeout=25)
    present = {voice["ShortName"] for voice in voices}
    required = {VOICES[payload["language"]][s["speaker"]] for c in payload["clips"] for s in c["segments"]}
    if not required.issubset(present):
        raise RuntimeError("Required standard voices are unavailable; do not silently switch engines")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="learning-audio-", dir=output.parent) as tmp:
        root = Path(tmp)
        staged = root / "output"
        staged.mkdir()
        manifest = {"examId": payload["examId"], "language": payload["language"],
                    "engine": "Microsoft Edge neural TTS via edge-tts", "edgeTtsVersion": importlib.metadata.version("edge-tts"),
                    "rate": RATE, "sampleRate": SAMPLE_RATE, "channels": 1, "files": []}
        for clip in payload["clips"]:
            samples = array.array("h")
            used = []
            for index, segment in enumerate(clip["segments"]):
                voice = VOICES[payload["language"]][segment["speaker"]]
                source = root / f"{clip['id']}-{index}.mp3"
                await synthesize(edge_tts.Communicate, segment["text"], voice, source,
                                 (ConnectionClosedBeforeAudio, NoAudioReceived, aiohttp.ClientConnectionError, asyncio.TimeoutError))
                samples.extend(decode(ffmpeg, source))
                samples.extend(array.array("h", [0]) * round(SAMPLE_RATE * segment["pauseMs"] / 1000))
                used.append(voice)
            wav = root / f"{clip['id']}.wav"
            if sys.byteorder != "little":
                samples.byteswap()
            with wave.open(str(wav), "wb") as stream:
                stream.setnchannels(1); stream.setsampwidth(2); stream.setframerate(SAMPLE_RATE); stream.writeframes(samples.tobytes())
            target = staged / f"{clip['id']}.mp3"
            run([ffmpeg, "-v", "error", "-y", "-i", str(wav), "-af", "loudnorm=I=-18:TP=-2:LRA=11", "-ar", str(SAMPLE_RATE), "-ac", "1", "-b:a", "128k", "-metadata", "comment=Synthetic practice audio", str(target)])
            verified = decode(ffmpeg, target)
            duration = len(verified) / SAMPLE_RATE
            rms = math.sqrt(sum(float(value) * value for value in verified) / len(verified)) / 32768
            if duration < 0.2 or rms < 10 ** (-55 / 20) or target.stat().st_size > 3_000_000:
                raise ValueError(f"Audio failed duration, signal or size checks: {clip['id']}")
            canonical = json.dumps(clip["segments"], ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            manifest["files"].append({"clipId": clip["id"], "questionIds": clip["questionIds"], "file": target.name,
                                      "sha256": hashlib.sha256(target.read_bytes()).hexdigest(), "scriptSha256": hashlib.sha256(canonical).hexdigest(),
                                      "voices": used, "durationSeconds": round(duration, 3), "bytes": target.stat().st_size})
        (staged / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if output.exists():
            raise FileExistsError("Output directory appeared while generating; nothing was replaced")
        os.rename(staged, output)
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    payload = validate_input(json.loads(args.input.read_text(encoding="utf-8-sig")))
    result = asyncio.run(generate(payload, args.output))
    print(json.dumps({"output": str(args.output), "clips": len(result["files"]), "language": result["language"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
