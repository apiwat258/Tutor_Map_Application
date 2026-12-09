# TOEIC diagnostic listening recordings

These recordings read original practice material written for Mark's learning
module. They are synthetic English speech, not official ETS test recordings or
human voice recordings. The existing recordings in `../pretest/` are preserved
for historical links.

## Voices and pace

- Engine: Microsoft Edge neural TTS, generated through `edge-tts` 7.4.2.
- Female narrator: `en-US-JennyNeural`.
- Second dialogue speaker: `en-US-GuyNeural`.
- Voice rate: `+0%` (normal). The waveform is not time-stretched.
- Part 2 preserves every original question, response and A/B/C label, with a
  750 ms gap after the prompt and 550 ms gaps between responses.
- Part 3 alternates voices by dialogue turn, with 420 ms gaps between turns.
- Part 4 uses `en-US-GuyNeural` for continuous narration with natural sentence
  pauses.
- `sound-check.mp3` contains a separate generic dialogue with no test answers.

The files are mono MP3 at 44.1 kHz and 128 kbps. FFmpeg applies loudness
normalization targeting -18 LUFS and -2 dBTP. Generation fully decodes each final
file and checks duration, signal level, clipping, sample rate and channel count.
These mechanical checks do not substitute for judging listening clarity.

## Regeneration

Install `edge-tts==7.4.2` in a Python environment, and install FFmpeg/FFprobe. Then:

```sh
python scripts/generate-toeic-edge-audio.py \
  /path/to/exported-original-listening-questions.json \
  public/toeic/pretest-edge \
  /path/to/toeic_edge_manifest.json \
  --cache-directory /path/to/temporary-edge-audio-cache
```

The input object has `examId` and `questions` (each question has `id`, `part` and
`audioText`). The manifest maps all question IDs to recordings and SHA-256 hashes
of the exact original transcripts. Repeated dialogues and talks share a file.
The script checks the live voice list, uses a 40-second synthesis timeout, and
keeps certificate and hostname verification enabled. If the runtime supplies
`SSL_CERT_FILE`, its existing CA bundle is added to the package's default trust
store. No credentials, model weights, Python environment or temporary cache is
part of this directory.

Implementation reference: <https://github.com/rany2/edge-tts>.

`edge-tts` is LGPL-3.0 licensed. It is a third-party client; the generated speech
uses Microsoft's online speech service. This notice does not imply that its
software license applies to Microsoft voices or to official TOEIC materials.
