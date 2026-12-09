export function examTiming(minutes: number, createdAt: string, now = Date.now()) {
  if (minutes <= 0) return { expired: false, elapsedSeconds: 0 };
  const start = Date.parse(createdAt);
  if (!Number.isFinite(start)) throw new Error("ข้อมูลเวลาเริ่มสอบไม่ถูกต้อง");
  const limit = minutes * 60;
  const elapsedSeconds = Math.min(limit, Math.max(0, Math.floor((now - start) / 1000)));
  return { expired: now >= start + limit * 1000, elapsedSeconds };
}

export function answersAtDeadline<T>(expired: boolean, incoming: T, lastSaved: T): T {
  return expired ? lastSaved : incoming;
}
