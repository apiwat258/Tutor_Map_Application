import assert from "node:assert/strict";
import test from "node:test";
import { audioDigest, decodeExamMp3 } from "../lib/exam-audio.ts";

test("accepts canonical MP3 bytes and gives stable content hashes", async () => {
  const encoded = btoa("ID3" + "valid-audio");
  const audio = decodeExamMp3(encoded);
  assert.equal(audio.length, 14);
  assert.equal(await audioDigest(audio), await audioDigest(decodeExamMp3(encoded)));
  assert.match(await audioDigest(audio), /^[0-9a-f]{64}$/);
  assert.notEqual(await audioDigest(audio), await audioDigest(decodeExamMp3(btoa("ID3other-audio"))));
});

test("rejects malformed base64 and files without an MP3 signature", () => {
  assert.throws(() => decodeExamMp3("%%%="));
  assert.throws(() => decodeExamMp3(btoa("not-mp3")));
  assert.throws(() => decodeExamMp3("data:audio/mpeg;base64,SUQz"));
});
