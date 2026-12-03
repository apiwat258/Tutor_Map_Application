"use client";

import { useState } from "react";

export function PaperAttachment({ learnerId, courseId, day, questionId, initialAttached }: { learnerId: string; courseId: string; day: number; questionId: string; initialAttached: boolean }) {
  const [attached, setAttached] = useState(initialAttached);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const url = `/api/attachment?learner=${encodeURIComponent(learnerId)}&course=${encodeURIComponent(courseId)}&day=${day}&question=${encodeURIComponent(questionId)}&v=${revision}`;

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError("");
    const form = new FormData();
    form.set("learnerId", learnerId); form.set("courseId", courseId); form.set("day", String(day)); form.set("questionId", questionId); form.set("file", file);
    try {
      const response = await fetch("/api/attachment", { method: "POST", body: form });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "บันทึกภาพไม่สำเร็จ");
      setAttached(true); setRevision((value) => value + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "บันทึกภาพไม่สำเร็จ"); }
    finally { setBusy(false); }
  }

  return <div className="paper-attachment"><label htmlFor={`paper-${questionId}`}>ภาพคำตอบที่เขียนบนกระดาษ</label>{attached && <img src={url} alt="ภาพคำตอบที่แนบไว้" />}<input id={`paper-${questionId}`} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy} onChange={(event) => upload(event.target.files?.[0])} /><p>{busy ? "กำลังบันทึกภาพ..." : attached ? "บันทึกภาพแล้ว เลือกไฟล์ใหม่เพื่อเปลี่ยนภาพได้" : "ถ่ายรูปหรือเลือกภาพหลังส่งข้อสอบ ขนาดไม่เกิน 5 MB"}</p>{error && <p role="alert" className="error">{error}</p>}</div>;
}
