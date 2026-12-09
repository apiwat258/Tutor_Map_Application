"use client";

import "./builder.css";
import "./runner.css";

import { useEffect, useState } from "react";
import { BookOpen, Clock3, FilePlus2, Pencil, Play, RotateCcw } from "lucide-react";
import { courses } from "@/lib/catalog";
import type { CustomExam } from "@/lib/custom-exams";
import { ExamBuilder } from "./ExamBuilder";
import { ExamRunner, type AttemptView } from "./ExamRunner";

type ExamRow = { id: string; learnerId: string; courseId: string; title: string; description: string; minutes: number; enforceQuestionTime: boolean; questionCount: number; status: string; updatedAt: string; assigned?: boolean };
type AttemptRow = { id: string; status: string; elapsedSeconds: number; createdAt: string; completedAt: string | null; result: { correct: number; autoTotal: number; total: number; pendingReview: number } | null };
const params = () => new URLSearchParams(window.location.search);
const navigate = (query: string) => window.location.assign(`/exams${query}`);

export default function ExamsPage() {
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [learnerId, setLearnerId] = useState("");
  const [inModule, setInModule] = useState(false);
  const [courseId, setCourseId] = useState("");
  const [availableCourses, setAvailableCourses] = useState<{ id: string; title: string }[]>([]);
  const [rows, setRows] = useState<ExamRow[]>([]);
  const [exam, setExam] = useState<CustomExam | null>(null);
  const [attempt, setAttempt] = useState<AttemptView | null>(null);
  const [history, setHistory] = useState<{ examId: string; rows: AttemptRow[]; nextOffset: number | null } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const query = params();
    setInModule(Boolean(query.get("module")));
    async function load() {
      try {
        const access = await fetch("/api/access", { cache: "no-store" }).then((response) => response.json()) as { authenticated?: boolean; learnerId?: string | null };
        if (!access.authenticated || !access.learnerId) { setAuthed(false); return; }
        const selectedLearner = access.learnerId;
        const requestedCourse = query.get("course");
        const studyResponse = await fetch("/api/study", { cache: "no-store" });
        if (!studyResponse.ok) throw new Error("โหลดรายการโมดูลไม่สำเร็จ");
        const studyData = await studyResponse.json() as { modules: { id: string; title: string }[] };
        const legacy = courses.filter((item) => item.learnerId === selectedLearner && !("sample" in item && item.sample));
        const choices = [...studyData.modules, ...legacy];
        setAvailableCourses(choices);
        const selectedCourse = choices.find((item) => item.id === requestedCourse)?.id ?? choices[0]?.id ?? "";
        setAuthed(true);
        setLearnerId(selectedLearner);
        setCourseId(selectedCourse);
        const path = query.get("attempt") ? `/api/exams/attempts?id=${encodeURIComponent(query.get("attempt")!)}` : query.get("id") ? `/api/exams?id=${encodeURIComponent(query.get("id")!)}` : `/api/exams?learner=${encodeURIComponent(selectedLearner)}`;
        const response = await fetch(path, { cache: "no-store" });
        const data = await response.json() as { exam?: CustomExam; attempt?: AttemptView; exams?: ExamRow[]; error?: string };
        if (!response.ok) throw new Error(data.error ?? "โหลดข้อมูลไม่สำเร็จ");
        if (data.exam) setExam(data.exam);
        else if (data.attempt) setAttempt(data.attempt);
        else setRows(data.exams ?? []);
      } catch (reason) { setError(reason instanceof Error ? reason.message : "โหลดข้อมูลไม่สำเร็จ"); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  async function create() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/exams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create", learnerId, courseId }) });
      const data = await response.json() as { exam?: CustomExam; error?: string };
      if (!response.ok || !data.exam) throw new Error(data.error ?? "สร้างแบบทดสอบไม่สำเร็จ");
      navigate(`?id=${encodeURIComponent(data.exam.id)}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "สร้างไม่สำเร็จ"); setBusy(false); }
  }
  async function start(examId: string) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/exams/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", examId }) });
      const data = await response.json() as { attempt?: AttemptView; error?: string };
      if (!response.ok || !data.attempt) throw new Error(data.error ?? "เริ่มข้อสอบไม่ได้");
      navigate(`?attempt=${encodeURIComponent(data.attempt.id)}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "เริ่มไม่ได้"); setBusy(false); }
  }
  async function showHistory(examId: string, append = false) {
    if (!append && history?.examId === examId) { setHistory(null); return; }
    const offset = append && history?.examId === examId ? history.nextOffset : 0;
    if (offset === null) return;
    setError("");
    try {
      const response = await fetch(`/api/exams/attempts?exam=${encodeURIComponent(examId)}&offset=${offset}`, { cache: "no-store" });
      const data = await response.json() as { attempts?: AttemptRow[]; nextOffset?: number | null; error?: string };
      if (!response.ok) throw new Error(data.error ?? "โหลดผลสอบไม่ได้");
      setHistory({ examId, rows: append ? [...(history?.rows ?? []), ...(data.attempts ?? [])] : data.attempts ?? [], nextOffset: data.nextOffset ?? null });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "โหลดผลสอบไม่ได้"); }
  }

  if (loading) return <main className="builder-shell"><p>กำลังเปิดแบบทดสอบ...</p></main>;
  if (!authed) return <main className="builder-shell builder-locked"><div className="exam-gate"><h1>เข้าพื้นที่เรียนก่อน</h1><p>ใช้รหัสผ่านของเว็บนี้ที่หน้าแรก แล้วกลับมาทำแบบทดสอบ</p><a className="primary-button" href="/">ไปหน้าเข้าสู่ระบบ</a></div></main>;
  return <main className="builder-shell">{!attempt && <header className="builder-appbar"><a href="/" className="builder-brand"><span className="brand-mark small">L</span><strong>Learning Module</strong></a><div className="builder-appbar-links"><a href="/guide">คู่มือการใช้งาน</a></div></header>}<div className={`builder-container${attempt ? " builder-container-attempt" : ""}`}>{error && <p className="inline-error" role="alert">{error}</p>}
    {exam && <ExamBuilder initial={exam} onBack={() => navigate("")} onStart={start} />}
    {attempt && <ExamRunner initial={attempt} inModule={inModule} onBack={() => { const current = params(); const moduleId = current.get("module"); if (!moduleId) { window.location.assign("/exams"); return; } const destination = new URLSearchParams({ module: moduleId }); for (const name of ["chapter", "lesson"]) { const value = current.get(name); if (value) destination.set(name, value); } window.location.assign(`/?${destination}`); }} />}
    {!exam && !attempt && <div className="builder-list-page"><div className="builder-list-hero"><span className="eyebrow">MY QUESTION BANK</span><h1>สร้างและจัดการข้อสอบ</h1><p>เลือกวิชาเพื่อสร้างชุดใหม่ แล้วเพิ่มคำถามเองหรือนำเข้าไฟล์ CSV / JSON</p><div className="builder-list-controls"><label>วิชาของแบบทดสอบใหม่<select value={courseId} onChange={(event) => setCourseId(event.target.value)}>{availableCourses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><button type="button" className="primary-button" disabled={busy || !courseId} onClick={create}><FilePlus2 size={18} /> สร้างแบบทดสอบ</button></div></div><div className="builder-list-head"><h2>ชุดที่สร้างไว้</h2><span>{rows.length} ชุด</span></div>{rows.length === 0 ? <div className="builder-empty"><BookOpen size={27} /><h2>ยังไม่มีแบบทดสอบที่เพิ่มเอง</h2><p>เลือกวิชาแล้วกด “สร้างแบบทดสอบ” เพื่อเริ่มเพิ่มโจทย์</p></div> : <div className="builder-exam-list">{rows.map((row) => <article className="builder-exam-card" key={row.id}><div><span className="eyebrow">{availableCourses.find((course) => course.id === row.courseId)?.title} · {row.status === "published" ? "พร้อมทำ" : "ฉบับร่าง"}</span><h3>{row.title}</h3><p>{row.description || "ยังไม่มีคำอธิบาย"}</p><small>{row.minutes > 0 && <Clock3 size={14} />} {row.minutes > 0 ? `${row.minutes} นาที` : "ไม่จับเวลา"} · {row.questionCount} ข้อ{row.minutes > 0 && row.enforceQuestionTime ? " · จำกัดเวลารายข้อ" : ""}</small></div><div className="builder-card-actions">{!row.assigned && <button type="button" className="secondary-button" onClick={() => navigate(`?id=${encodeURIComponent(row.id)}`)}><Pencil size={16} /> แก้ไข</button>}{row.status === "published" && <button type="button" className="primary-button" disabled={busy} onClick={() => start(row.id)}><Play size={16} /> เริ่มทำ</button>}<button type="button" className="builder-history-button" onClick={() => showHistory(row.id)}><RotateCcw size={15} /> ผลย้อนหลัง</button></div>{history?.examId === row.id && <div className="builder-history"><h4>ผลสอบล่าสุด</h4>{history.rows.length === 0 ? <p>ยังไม่มีการทำข้อสอบ</p> : history.rows.map((item) => <button type="button" key={item.id} onClick={() => navigate(`?attempt=${encodeURIComponent(item.id)}`)}><span>{new Date(item.createdAt).toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })}</span><strong>{item.status === "completed" ? `ตรวจอัตโนมัติ ${item.result?.correct ?? 0}/${item.result?.autoTotal ?? 0} · ${item.result?.pendingReview ?? 0} รอตรวจ` : "ทำต่อ"}</strong></button>)}{history.nextOffset !== null && <button type="button" onClick={() => showHistory(row.id, true)}>ดูเพิ่มเติม</button>}</div>}</article>)}</div>}</div>}
  </div></main>;
}
