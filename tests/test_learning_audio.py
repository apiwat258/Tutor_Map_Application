import importlib.util
from pathlib import Path
import unittest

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


if __name__ == "__main__":
    unittest.main()
