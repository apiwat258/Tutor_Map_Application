"use client";

import { useEffect, useState } from "react";

export function ManualReview({ questionId, feedback, verdict, onReview }: { questionId: string; feedback?: string; verdict: boolean | null; onReview: (questionId: string, verdict: "met" | "needs_practice", feedback: string) => Promise<void> }) {
  const [text, setText] = useState(feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setText(feedback ?? ""), [feedback]);

  async function submit(nextVerdict: "met" | "needs_practice") {
    setBusy(true); setError("");
    try { await onReview(questionId, nextVerdict, text); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "บันทึกผลตรวจไม่ได้"); }
    finally { setBusy(false); }
  }

  return <div className="manual-review">
    <label htmlFor={`manual-${questionId}`}>ผลตรวจจากผู้สอนหรือการตรวจทานด้วยตนเอง</label>
    <textarea id={`manual-${questionId}`} rows={3} maxLength={1500} value={text} onChange={(event) => setText(event.target.value)} placeholder="จดสิ่งที่ทำได้ จุดที่พลาด และสิ่งที่ต้องฝึกเพิ่ม" />
    <div className="manual-review-actions"><button type="button" className="secondary-button" disabled={busy} onClick={() => submit("needs_practice")}>ต้องฝึกเพิ่ม</button><button type="button" className="primary-button" disabled={busy} onClick={() => submit("met")}>ผ่านเกณฑ์ฝึก</button></div>
    <small>{verdict === null ? "ยังไม่บันทึกผลตรวจ" : verdict ? "บันทึกว่าผ่านเกณฑ์ฝึกแล้ว" : "บันทึกว่าต้องฝึกเพิ่มแล้ว"}</small>
    {error && <p role="alert" className="error">{error}</p>}
  </div>;
}
