"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Download, Plus, Save, Trash2 } from "lucide-react";
import { courses } from "@/lib/catalog";
import type { Question, QuestionKind } from "@/lib/assessment";
import { publishErrors, type CustomExam } from "@/lib/custom-exams";
import { csvTemplate, parseQuestionImport } from "@/lib/custom-import";
import { QuestionEditor, questionKindLabel } from "./QuestionEditor";

function download(name: string, value: string, type: string) {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const link = document.createElement("a"); link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExamBuilder({ initial, onBack, onStart }: { initial: CustomExam; onBack: () => void; onStart: (id: string) => void }) {
  const [exam, setExam] = useState(initial);
  const [selected, setSelected] = useState<string | null>(initial.questions[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [newKind, setNewKind] = useState<QuestionKind>("single");
  const selectedIndex = exam.questions.findIndex((question) => question.id === selected);
  const issues = publishErrors(exam);
  const timed = exam.minutes !== 0;
  const course = courses.find((item) => item.id === exam.courseId);
  const patch = (value: Partial<CustomExam>) => { setExam((current) => ({ ...current, ...value })); setDirty(true); setMessage(""); };
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save(action: "save" | "publish") {
    if (action === "publish" && issues.length) { setError(issues.slice(0, 5).join(" · ")); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/exams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, id: exam.id, exam }) });
      const data = await response.json() as { exam?: CustomExam; error?: string };
      if (!response.ok || !data.exam) throw new Error(data.error ?? "บันทึกไม่สำเร็จ");
      setExam(data.exam); setDirty(false); setMessage(action === "publish" ? "เผยแพร่แล้ว พร้อมให้ทำข้อสอบ" : "บันทึกแล้ว");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "บันทึกไม่สำเร็จ"); }
    finally { setBusy(false); }
  }
  function addQuestion() {
    const question: Question = { id: crypto.randomUUID(), kind: newKind, topic: "", prompt: "", options: ["", "", "", ""], answer: -1, answers: [], answerText: [""], items: [""], explanation: "", rubric: [""], targetSeconds: 60 };
    patch({ questions: [...exam.questions, question] }); setSelected(question.id);
  }
  function replaceQuestion(next: Question) { patch({ questions: exam.questions.map((question) => question.id === next.id ? next : question) }); }
  function moveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction; if (target < 0 || target >= exam.questions.length) return;
    const next = [...exam.questions]; [next[index], next[target]] = [next[target], next[index]]; patch({ questions: next });
  }
  async function importFile(file: File | undefined) {
    if (!file) return;
    setError("");
    try {
      const imported = parseQuestionImport(await file.text(), file.name);
      if (exam.questions.length + imported.length > 500) throw new Error("หนึ่งชุดใส่ได้ไม่เกิน 500 ข้อ");
      patch({ questions: [...exam.questions, ...imported] }); setSelected(imported[0]?.id ?? selected);
      setMessage(`นำเข้า ${imported.length} ข้อแล้ว กดบันทึกเพื่อเก็บลงระบบ`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "นำเข้าไม่สำเร็จ"); }
  }
  async function archive() {
    if (!window.confirm("ซ่อนแบบทดสอบนี้จากรายการ? ผลสอบเดิมจะยังอยู่")) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/exams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "archive", id: exam.id }) });
      if (!response.ok) throw new Error("ซ่อนแบบทดสอบไม่สำเร็จ");
      onBack();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "ซ่อนไม่สำเร็จ"); setBusy(false); }
  }

  return <div className="builder-page"><div className="builder-top"><button type="button" className="back-button" onClick={() => { if (!dirty || window.confirm("มีการแก้ไขที่ยังไม่บันทึก ออกจากหน้านี้?")) onBack(); }}>‹ กลับไปรายการ</button><span className={`builder-status ${exam.status}`}>{exam.status === "published" ? "เผยแพร่แล้ว" : "ฉบับร่าง"}{dirty ? " · ยังไม่บันทึก" : ""}</span></div>
    <header className="builder-header"><div><span className="eyebrow">QUESTION BUILDER · {course?.title}</span><h1>จัดการแบบทดสอบ</h1><p>เพิ่มโจทย์จากเว็บ กำหนดเวลารวมและรายข้อ แล้วเผยแพร่ให้ลองทำ</p></div><div className="builder-actions"><button type="button" className="secondary-button" disabled={busy || !dirty} onClick={() => save("save")}><Save size={17} /> บันทึก</button><button type="button" className="primary-button" disabled={busy || (exam.status === "published" && !dirty)} onClick={() => save(exam.status === "published" ? "save" : "publish")}>{exam.status === "published" ? "บันทึกการแก้ไข" : "เผยแพร่แบบทดสอบ"}</button></div></header>
    {error && <p className="inline-error" role="alert">{error}</p>}{message && <p className="builder-success" role="status">{message}</p>}
    <section className="builder-settings">
      <div className="builder-settings-head"><h2>ข้อมูลชุดสอบ</h2><span>{exam.questions.length} ข้อ</span></div>
      <div className="builder-fields two">
        <label>ชื่อแบบทดสอบ<input value={exam.title} onChange={(event) => patch({ title: event.target.value })} placeholder="เช่น DP-900 ชุดที่ 1" /></label>
        {timed && <label>เวลารวม (นาที)<input type="number" min="1" max="360" value={exam.minutes || ""} onChange={(event) => patch({ minutes: event.target.valueAsNumber || NaN })} /></label>}
      </div>
      <label>คำอธิบาย<textarea rows={2} value={exam.description} onChange={(event) => patch({ description: event.target.value })} placeholder="ผู้เรียนจะได้ฝึกอะไรในชุดนี้" /></label>
      <label className="builder-check">
        <input type="checkbox" checked={!timed} onChange={(event) => patch(event.target.checked
          ? { minutes: 0, enforceQuestionTime: false }
          : { minutes: initial.minutes || 15 })} />
        ไม่จับเวลา
      </label>
      {timed ? <>
        <label className="builder-check">
          <input type="checkbox" checked={exam.enforceQuestionTime} onChange={(event) => patch({ enforceQuestionTime: event.target.checked })} />
          เมื่อหมดเวลารายข้อ ให้เปิดข้อถัดไปอัตโนมัติ
        </label>
        <p className="builder-hint">ระบบส่งแบบทดสอบเมื่อหมดเวลารวม ส่วนเวลารายข้อกำหนดในโจทย์แต่ละข้อ</p>
      </> : <p className="builder-hint">ผู้เรียนทำได้ตามจังหวะของตัวเองและกดส่งเมื่อพร้อม</p>}
      {exam.status === "published" && <button className="secondary-button" disabled={dirty} onClick={() => onStart(exam.id)}>ลองทำชุดนี้</button>}
    </section>
    <div className="builder-layout"><aside className="builder-sidebar"><div className="builder-sidebar-head"><h2>ข้อสอบในชุด</h2><span>{exam.questions.length} / 500</span></div><div className="builder-add"><select aria-label="ชนิดข้อสอบใหม่" value={newKind} onChange={(event) => setNewKind(event.target.value as QuestionKind)}>{(["single", "multiple", "reading", "listening", "fill", "order", "match", "hotspot", "screen", "written", "paper", "checklist"] as QuestionKind[]).map((kind) => <option value={kind} key={kind}>{questionKindLabel(kind)}</option>)}</select><button type="button" className="primary-button" disabled={exam.questions.length >= 500} onClick={addQuestion}><Plus size={17} /> เพิ่มข้อ</button></div><div className="builder-question-list">{exam.questions.map((question, index) => <div className={`builder-question-item ${selected === question.id ? "active" : ""}`} key={question.id}><button type="button" className="builder-question-select" onClick={() => setSelected(question.id)}><span>ข้อ {index + 1} · {questionKindLabel(question.kind)}</span><strong>{question.prompt || "ยังไม่ได้กรอกคำถาม"}</strong><small>{timed && `${question.targetSeconds ?? 0} วินาที · `}{question.topic || "ยังไม่มีหัวข้อ"}</small></button><div className="builder-question-tools"><button type="button" disabled={index === 0} onClick={() => moveQuestion(index, -1)} aria-label={`เลื่อนข้อ ${index + 1} ขึ้น`}><ArrowUp size={15} /></button><button type="button" disabled={index === exam.questions.length - 1} onClick={() => moveQuestion(index, 1)} aria-label={`เลื่อนข้อ ${index + 1} ลง`}><ArrowDown size={15} /></button><button type="button" aria-label={`คัดลอกข้อ ${index + 1}`} disabled={exam.questions.length >= 500} onClick={() => { const copy = { ...structuredClone(question), id: crypto.randomUUID() }; const next = [...exam.questions]; next.splice(index + 1, 0, copy); patch({ questions: next }); setSelected(copy.id); }}><Copy size={15} /></button><button type="button" aria-label={`ลบข้อ ${index + 1}`} onClick={() => { if (!window.confirm(`ลบข้อ ${index + 1} จากชุดนี้?`)) return; patch({ questions: exam.questions.filter((item) => item.id !== question.id) }); if (selected === question.id) setSelected(exam.questions[index + 1]?.id ?? exam.questions[index - 1]?.id ?? null); }}><Trash2 size={15} /></button></div></div>)}</div><div className="builder-import"><h3>เพิ่มหลายข้อพร้อมกัน</h3><p>ไฟล์ CSV สำหรับเพิ่มหลายข้อ หรือ JSON สำหรับสำรองและนำเข้าข้อสอบทุกชนิด</p><p className="builder-hint">CSV: หนึ่งแถวต่อหนึ่งข้อ · ตัวเลือกคั่นด้วย | · คำตอบใช้ A, B หรือ A|C · เวลาใส่เป็นวินาที ดาวน์โหลดแม่แบบแล้วแก้ใน Excel ได้</p><label className="builder-upload">นำเข้า CSV / JSON<input type="file" accept=".csv,.json,text/csv,application/json" onChange={(event) => { importFile(event.target.files?.[0]); event.target.value = ""; }} /></label><button type="button" className="builder-link" onClick={() => download("exam-template.csv", csvTemplate, "text/csv;charset=utf-8")}>ดาวน์โหลดแม่แบบ CSV</button><button type="button" className="builder-link" onClick={() => download(`${exam.title || "exam"}.json`, JSON.stringify({ questions: exam.questions }, null, 2), "application/json;charset=utf-8")}><Download size={15} /> สำรองชุดข้อสอบเป็น JSON</button></div></aside>
      <section className="builder-workspace">{selectedIndex >= 0 ? <QuestionEditor key={selected} examId={exam.id} question={exam.questions[selectedIndex]} number={selectedIndex + 1} timed={timed} onChange={replaceQuestion} /> : <div className="builder-empty"><h2>เริ่มเพิ่มข้อสอบ</h2><p>เลือกชนิดข้อสอบทางซ้าย แล้วกด “เพิ่มข้อ” คุณสามารถคัดลอกข้อหรือ import หลายข้อพร้อมกันได้</p></div>}</section></div>
    <footer className="builder-footer"><div><strong>{issues.length ? `ยังต้องกรอกอีก ${issues.length} จุดก่อนเผยแพร่` : "พร้อมเผยแพร่"}</strong>{issues.length > 0 && <small>{issues.slice(0, 3).join(" · ")}</small>}</div><div className="builder-actions"><button type="button" className="secondary-button" disabled={busy || !dirty} onClick={() => save("save")}>บันทึก</button>{exam.status === "draft" && <button type="button" className="primary-button" disabled={busy || issues.length > 0} onClick={() => save("publish")}>เผยแพร่</button>}</div></footer><button type="button" className="builder-archive" disabled={busy} onClick={archive}>ซ่อนแบบทดสอบนี้จากรายการ</button>
  </div>;
}
