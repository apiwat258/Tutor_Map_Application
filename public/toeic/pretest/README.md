# TOEIC practice audio

These MP3s contain original practice material authored for Mark's diagnostic.
They are synthesized recordings, not ETS recordings or a recording of a human
examiner. They are supplied as audio files so playback does not depend on a
browser's installed speech voices.

- `p2-01.mp3` through `p2-06.mp3`: question/statement and three responses.
- `p3-01.mp3` and `p3-02.mp3`: two conversations, each shared by three questions.
- `p4-01.mp3` and `p4-02.mp3`: two talks, each shared by three questions.

Generation uses FFmpeg's CMU Flite filter, with `slt` and `rms` voices. Part 2
responses have short pauses; conversation turns alternate voices. The original
transcript wording is preserved. Files use mono MPEG Layer III audio at 44.1 kHz
and 96 kbit/s, normalized to approximately -18 LUFS.

CMU Flite is developed by the Language Technologies Institute at Carnegie
Mellon University, including Alan W. Black, David Huggins-Daines, and other
contributors. Engine copyright (c) 1999–2001 Carnegie Mellon University; the
installed Flite package includes its permissive copyright and license notices.
Project: <http://cmuflite.org/>. No engine source or binaries are included here.

To regenerate from an exported question JSON file, use:

```sh
python scripts/generate-toeic-audio.py input.json public/toeic/pretest manifest.json
```

The generated manifest records the SHA-256 of each original transcript, allowing
the application to attach an audio file only when its question text still matches.
The script verifies that every MP3 decodes in full and has non-silent samples.
This technical check does not establish that the diagnostic reproduces official
TOEIC timing, accents, or difficulty.
