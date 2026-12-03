"use client";

import { useState } from "react";

export function AnswerPhoto({ attemptId, questionId, initialAttached }: { attemptId: string; questionId: string; initialAttached: boolean }) {
  const [attached, setAttached] = useState(initialAttached);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/exams/answers?attempt=${encodeURIComponent(attemptId)}&question=${encodeURIComponent(questionId)}&v=${revision}`;
  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const form = new FormData(); form.set("attemptId", attemptId); form.set("questionId", questionId); form.set("file", file);
      const response = await fetch("/api/exams/answers", { method: "POST", body: form });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "อัปโหลดไม่สำเร็จ");
      setAttached(true); setRevision((value) => value + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "อัปโหลดไม่สำเร็จ"); }
    finally { setBusy(false); }
  }
  return <div className="paper-attachment"><label htmlFor={`answer-photo-${questionId}`}>ภาพคำตอบที่เขียนบนกระดาษ</label>{attached && <img src={url} alt="ภาพคำตอบ" />}<input id={`answer-photo-${questionId}`} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy} onChange={(event) => upload(event.target.files?.[0])} /><p>{busy ? "กำลังบันทึก..." : attached ? "บันทึกภาพแล้ว สามารถเลือกใหม่ได้" : "ถ่ายภาพหรือเลือกไฟล์หลังส่งข้อสอบ ไม่เกิน 5 MB"}</p>{error && <p className="error" role="alert">{error}</p>}</div>;
}
