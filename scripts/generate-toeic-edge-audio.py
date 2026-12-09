#!/usr/bin/env python3
"""Generate the original TOEIC practice recordings with Edge neural English voices.

Requires Python 3.10+, edge-tts 7.4.2+, FFmpeg and FFprobe. The online TTS service
receives the original practice text. Generated MP3s play without a TTS connection.

Usage:
  python scripts/generate-toeic-edge-audio.py INPUT_JSON OUTPUT_DIR MANIFEST_JSON \
      --cache-directory /tmp/toeic-edge-cache

INPUT_JSON: {"examId": "...", "questions": [{"id": "...", "part": "Part 2",
"audioText": "..."}]}. Repeated dialogue/talk transcripts share one recording.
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
import subprocess
import sys
import tempfile
import time
import wave

import edge_tts
from edge_tts.network import SSL_CTX

FEMALE = "en-US-JennyNeural"
MALE = "en-US-GuyNeural"
RATE = "+0%"
SAMPLE_RATE = 44100
URL_PREFIX = "/toeic/pretest-edge/"
PACKAGE_VERSION = importlib.metadata.version("edge-tts")
SOUND_CHECK = [
    ("Welcome to your listening practice. Please check that each word sounds clear and natural.", FEMALE, 0.45),
    ("You should hear two different voices. When you are ready, return to the practice screen.", MALE, 0.0),
]


def log(event, **fields):
    print(json.dumps({"event": event, **fields}, ensure_ascii=False), flush=True)


def run(args):
    return subprocess.run(args, check=True, capture_output=True)


def configure_tls():
    # edge-tts starts with certifi. Respect an existing runtime-provided CA bundle
    # as well; never disable certificate or hostname verification.
    cafile = os.environ.get("SSL_CERT_FILE")
    if cafile:
        SSL_CTX.load_verify_locations(cafile=cafile)
    assert SSL_CTX.check_hostname and SSL_CTX.verify_mode.name == "CERT_REQUIRED"


def split_segments(question):
    text = question["audioText"]
    if question["part"] == "Part 2":
        chunks = re.split(r"\s+(?=[ABC]\.\s)", text)
        if len(chunks) != 4:
            raise ValueError(f"Expected a prompt and three labeled responses: {question['id']}")
        # Each original label stays attached to its response. The added silence
        # separates choices without changing the normal speaking rate.
        return [(chunk, FEMALE, 0.75 if i == 0 else 0.55 if i < 3 else 0.0)
                for i, chunk in enumerate(chunks)]
    if question["part"] == "Part 3":
        chunks = [line.strip() for line in text.splitlines() if line.strip()]
        return [(chunk, FEMALE if i % 2 == 0 else MALE,
                 0.42 if i < len(chunks) - 1 else 0.0)
                for i, chunk in enumerate(chunks)]
    if question["part"] == "Part 4":
        return [(text, MALE, 0.0)]
    raise ValueError(f"Unsupported listening part: {question['part']}")


def decoded_pcm(path):
    result = run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le",
                  "-ar", str(SAMPLE_RATE), "-ac", "1", "-"])
    samples = array.array("h", result.stdout)
    if sys.byteorder != "little":
        samples.byteswap()
    if not samples:
        raise ValueError(f"No decoded audio: {path}")
    return samples


def trim_padding(samples):
    # Remove only outer service silence. Retain generous margins around quiet
    # consonants; do not remove internal pauses or stretch the speech waveform.
    active = [i for i, value in enumerate(samples) if abs(value) > 58]
    if not active:
        raise ValueError("The synthesized segment is silent")
    start = max(0, active[0] - round(SAMPLE_RATE * 0.060))
    end = min(len(samples), active[-1] + round(SAMPLE_RATE * 0.120) + 1)
    return samples[start:end]


async def synthesize(text, voice, cache, semaphore):
    key = hashlib.sha256(json.dumps([PACKAGE_VERSION, voice, RATE, text]).encode()).hexdigest()
    path = cache / f"{key}.mp3"
    metadata = cache / f"{key}.jsonl"
    async with semaphore:
        if path.exists() and path.stat().st_size > 1000 and metadata.exists():
            return path
        started = time.monotonic()
        log("synthesis_start", voice=voice, characters=len(text), cacheKey=key)
        partial = path.with_suffix(".partial.mp3")
        partial_meta = metadata.with_suffix(".partial.jsonl")
        communication = edge_tts.Communicate(
            text, voice, rate=RATE, boundary="WordBoundary",
            connect_timeout=10, receive_timeout=25, max_retries=0,
        )
        try:
            await asyncio.wait_for(communication.save(str(partial), str(partial_meta)), 40)
            if partial.stat().st_size <= 1000:
                raise ValueError("TTS returned an unexpectedly small audio file")
            decoded_pcm(partial)
            partial.replace(path)
            partial_meta.replace(metadata)
        except Exception as error:
            log("synthesis_failed", voice=voice, elapsedSeconds=round(time.monotonic() - started, 2),
                error=f"{type(error).__name__}: {error}")
            raise
        log("synthesis_complete", voice=voice, elapsedSeconds=round(time.monotonic() - started, 2),
            sizeBytes=path.stat().st_size, cacheKey=key)
        return path


def inspect(path, text, speech_seconds):
    probe = json.loads(run(["ffprobe", "-v", "error", "-show_entries",
                           "format=duration,size:stream=codec_name,sample_rate,channels",
                           "-of", "json", str(path)]).stdout)
    samples = decoded_pcm(path)
    peak = max(abs(value) for value in samples)
    rms = math.sqrt(sum(value * value for value in samples) / len(samples))
    clipped = sum(abs(value) >= 32767 for value in samples)
    duration = float(probe["format"]["duration"])
    assert peak > 1000 and rms > 100 and duration > 5, f"Abnormally quiet or short: {path}"
    assert clipped == 0, f"Clipped samples: {path}"
    stream = probe["streams"][0]
    assert stream["codec_name"] == "mp3" and int(stream["sample_rate"]) == SAMPLE_RATE
    assert stream["channels"] == 1
    words = len(re.findall(r"\b\w+(?:['’]\w+)*\b", text))
    return {
        "durationSeconds": round(duration, 3), "sizeBytes": int(probe["format"]["size"]),
        "codec": stream["codec_name"], "sampleRate": int(stream["sample_rate"]),
        "channels": stream["channels"], "bitrateKbps": 128,
        "peakDbfs": round(20 * math.log10(peak / 32768), 2),
        "rmsDbfs": round(20 * math.log10(rms / 32768), 2),
        "clippedSamples": clipped, "decodeVerified": True,
        "wordCount": words, "wordsPerMinute": round(words * 60 / duration, 1),
        "speechSegmentSeconds": round(speech_seconds, 3),
        "speechSegmentWordsPerMinute": round(words * 60 / speech_seconds, 1),
        "paceNote": "Overall WPM includes inter-turn/choice pauses; segment WPM includes natural internal pauses.",
    }


async def render(segments, text, destination, cache, semaphore):
    paths = await asyncio.gather(*(synthesize(content, voice, cache, semaphore)
                                   for content, voice, _ in segments))
    combined = array.array("h", [0]) * round(SAMPLE_RATE * 0.22)
    speech_seconds = 0
    for path, (_, _, pause) in zip(paths, segments):
        samples = trim_padding(decoded_pcm(path))
        speech_seconds += len(samples) / SAMPLE_RATE
        combined.extend(samples)
        combined.extend(array.array("h", [0]) * round(SAMPLE_RATE * pause))
    combined.extend(array.array("h", [0]) * round(SAMPLE_RATE * 0.32))
    with tempfile.TemporaryDirectory(prefix="toeic-edge-encode-") as temporary:
        wav_path = Path(temporary) / "recording.wav"
        with wave.open(str(wav_path), "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(SAMPLE_RATE)
            if sys.byteorder != "little":
                combined.byteswap()
            wav.writeframes(combined.tobytes())
        temporary_mp3 = Path(temporary) / destination.name
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav_path),
             "-af", "loudnorm=I=-18:TP=-2:LRA=7", "-ar", str(SAMPLE_RATE), "-ac", "1",
             "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1",
             "-metadata", "comment=Original practice text; synthetic Edge neural English speech. Not ETS audio.",
             str(temporary_mp3)])
        details = inspect(temporary_mp3, text, speech_seconds)
        destination.write_bytes(temporary_mp3.read_bytes())
    return details


async def generate(args, cache):
    configure_tls()
    payload = json.loads(args.input.read_text(encoding="utf-8"))
    args.output.mkdir(parents=True, exist_ok=True)
    cache.mkdir(parents=True, exist_ok=True)
    voices = await asyncio.wait_for(edge_tts.list_voices(), 25)
    available = {voice["ShortName"] for voice in voices}
    if not {FEMALE, MALE} <= available:
        raise ValueError("Required English voices are missing from the live voice list")
    log("voices_verified", voices=[FEMALE, MALE], rate=RATE, edgeTtsVersion=PACKAGE_VERSION)
    semaphore = asyncio.Semaphore(3)
    sound_path = args.output / "sound-check.mp3"
    sound = {"file": sound_path.name, "url": URL_PREFIX + sound_path.name,
             **await render(SOUND_CHECK, " ".join(x[0] for x in SOUND_CHECK), sound_path, cache, semaphore)}
    log("sound_check_ready", path=str(sound_path), **sound)
    files, questions, generated, counts = [], {}, {}, {}
    manifest = {
        "examId": payload["examId"], "engine": "Microsoft Edge neural TTS through edge-tts",
        "edgeTtsVersion": PACKAGE_VERSION, "voices": [FEMALE, MALE], "rate": RATE,
        "normalization": "FFmpeg loudnorm I=-18 LUFS, TP=-2 dBTP, LRA=7; 128 kbps MP3",
        "soundCheck": sound, "questions": questions, "files": files, "complete": False,
    }
    for question in payload["questions"]:
        transcript = question["audioText"]
        key = (question["part"], transcript)
        digest = hashlib.sha256(transcript.encode("utf-8")).hexdigest()
        if key not in generated:
            part = "p" + question["part"].split()[-1]
            counts[part] = counts.get(part, 0) + 1
            name = f"{part}-{counts[part]:02d}.mp3"
            destination = args.output / name
            details = {"file": name, "url": URL_PREFIX + name, "transcriptHash": digest,
                       **await render(split_segments(question), transcript, destination, cache, semaphore)}
            flags = []
            if not 110 <= details["speechSegmentWordsPerMinute"] <= 200:
                flags.append("Review spoken pace")
            details["reviewFlags"] = flags
            files.append(details)
            generated[key] = details
            log("recording_ready", path=str(destination), **details)
        questions[question["id"]] = {"url": generated[key]["url"], "transcriptHash": digest}
        args.manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    manifest["complete"] = True
    args.manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    log("all_complete", recordings=len(files), questions=len(questions), manifest=str(args.manifest))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--cache-directory", type=Path)
    args = parser.parse_args()
    if args.cache_directory:
        asyncio.run(generate(args, args.cache_directory))
    else:
        with tempfile.TemporaryDirectory(prefix="toeic-edge-cache-") as temporary:
            asyncio.run(generate(args, Path(temporary)))


if __name__ == "__main__":
    main()
