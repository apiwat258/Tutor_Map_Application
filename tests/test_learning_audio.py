import importlib.util
from pathlib import Path
import unittest
from unittest.mock import AsyncMock, patch

SCRIPT = Path(__file__).resolve().parents[1] / "integrations/learning-plugin/skills/study-materials/scripts/generate_audio.py"
spec = importlib.util.spec_from_file_location("learning_audio", SCRIPT)
audio = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audio)


class AudioInputTests(unittest.TestCase):
    def test_dialogue_keeps_speakers_questions_and_default_pauses(self):
        payload = {"examId": "test", "language": "zh-CN", "clips": [{"id": "clip", "questionIds": ["q1", "q2"],
            "segments": [{"speaker": "female", "text": "你好。"}, {"speaker": "male", "text": "您好。"}]}]}
        clip = audio.validate_input(payload)["clips"][0]
        self.assertEqual(clip["questionIds"], ["q1", "q2"])
        self.assertEqual([s["speaker"] for s in clip["segments"]], ["female", "male"])
        self.assertEqual([s["pauseMs"] for s in clip["segments"]], [420, 0])

    def test_rejects_unsafe_ids_unknown_voices_and_duplicate_question_assignments(self):
        base = {"examId": "test", "language": "zh-CN", "clips": [{"id": "clip", "questionIds": ["q1"],
            "segments": [{"speaker": "female", "text": "你好。"}]}]}
        for change in (
            {**base, "examId": "../unsafe"},
            {**base, "language": "unknown"},
            {**base, "clips": [base["clips"][0], {**base["clips"][0], "id": "another"}]},
            {**base, "clips": [{**base["clips"][0], "segments": [{"speaker": "other", "text": "hi"}]}]},
        ):
            with self.subTest(change=change), self.assertRaises(ValueError):
                audio.validate_input(change)


class AudioRetryTests(unittest.IsolatedAsyncioTestCase):
    async def test_transient_failure_retries_same_voice_then_stops(self):
        class TemporaryFailure(Exception):
            pass
        calls = []
        class Request:
            async def save(self, path):
                if len(calls) < 3:
                    raise TemporaryFailure()
        def communicate(text, voice, rate):
            calls.append((text, voice, rate))
            return Request()
        with patch.object(audio.asyncio, "sleep", new=AsyncMock()):
            await audio.synthesize(communicate, "你好", "same-voice", Path("test.mp3"), (TemporaryFailure,))
        self.assertEqual(calls, [("你好", "same-voice", "+0%")] * 3)

    async def test_transient_failure_is_bounded(self):
        class TemporaryFailure(Exception):
            pass
        calls = []
        class Request:
            async def save(self, path):
                raise TemporaryFailure()
        def communicate(text, voice, rate):
            calls.append(voice)
            return Request()
        with patch.object(audio.asyncio, "sleep", new=AsyncMock()), self.assertRaises(TemporaryFailure):
            await audio.synthesize(communicate, "你好", "same-voice", Path("test.mp3"), (TemporaryFailure,))
        self.assertEqual(calls, ["same-voice"] * 3)


if __name__ == "__main__":
    unittest.main()
