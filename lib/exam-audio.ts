/** Validate a small MP3 sent by the learning manager, without trusting its MIME type. */
export const MAX_EXAM_AUDIO_BYTES = 3_000_000;

export function decodeExamMp3(encoded: string): Uint8Array {
  if (!encoded || encoded.length > Math.ceil(MAX_EXAM_AUDIO_BYTES / 3) * 4 || encoded.length % 4 !== 0) throw new Error("ไฟล์เสียงต้องเป็น MP3 ขนาดไม่เกิน 3 MB");
  let binary: string;
  try { binary = atob(encoded); } catch { throw new Error("ข้อมูลไฟล์เสียงไม่ถูกต้อง"); }
  if (btoa(binary) !== encoded || binary.length < 3 || binary.length > MAX_EXAM_AUDIO_BYTES) throw new Error("ข้อมูลไฟล์เสียงไม่ถูกต้อง");
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  const hasId3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
  const hasFrame = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
  if (!hasId3 && !hasFrame) throw new Error("ไฟล์เสียงต้องเป็น MP3");
  return bytes;
}

export async function audioDigest(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const hash = await crypto.subtle.digest("SHA-256", copy.buffer);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
