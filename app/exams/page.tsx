"use client";

import "./builder.css";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock3, FilePlus2, Pencil, Play, RotateCcw } from "lucide-react";
import { courses, learners } from "@/lib/catalog";
import type { CustomExam } from "@/lib/custom-exams";
import { ExamBuilder } from "./ExamBuilder";
import { ExamRunner, type AttemptView } from "./ExamRunner";

type ExamRow = { id: string; learnerId: string; courseId: string; title: string; description: string; minutes: number; enforceQuestionTime: boolean; questionCount: number; status: string; updatedAt: string };
type AttemptRow = { id: string; status: string; elapsedSeconds: number; createdAt: string; completedAt: string | null; result: { correct: number; autoTotal: number; total: number; pendingReview: number } | null };
const params = () => new URLSearchParams(window.location.search);
const navigate = (query: string) => window.location.assign(`/exams${query}`);

export default function ExamsPage() {
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [learnerId, setLearnerId] = useState("mark");
  const [courseId, setCourseId] = useState("dp900");
  const [rows, setRows] = useState<ExamRow[]>([]);
  const [exam, setExam] = useState<CustomExam | null>(null);
  const [attempt, setAttempt] = useState<AttemptView | null>(null);
  const [history, setHistory] = useState<{ examId: string; rows: AttemptRow[] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const query = params();
    const learner = query.get("learner") ?? "mark";
    const selectedLearner = learners.some((item) => item.id === learner) ? learner : "mark";
    const selectedCourse = query.get("course") ?? courses.find((item) => item.learnerId === selectedLearner && !("sample" in item && item.sample))?.id ?? "dp900";
    async function load() {
      try {
        const access = await fetch("/api/access", { cache: "no-store" }).then((response) => response.json()) as { authenticated?: boolean };
        if (!access.authenticated) { setAuthed(false); return; }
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

  async function selectLearner(value: string) {
    setLearnerId(value); setCourseId(courses.find((item) => item.learnerId === value && !("sample" in item && item.sample))?.id ?? "");
    setHistory(null); setLoading(true); setError("");
    try {
      const response = await fetch(`/api/exams?learner=${encodeURIComponent(value)}`, { cache: "no-store" });
      const data = await response.json() as { exams?: ExamRow[]; error?: string };
      if (!response.ok) throw new Error(data.error ?? "โหลดไม่ได้");
      setRows(data.exams ?? []);
      window.history.replaceState(null, "", `/exams?learner=${encodeURIComponent(value)}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "โหลดไม่ได้"); }
    finally { setLoading(false); }
  }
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
  async function showHistory(examId: string) {
    if (history?.examId === examId) { setHistory(null); return; }
    setError("");
    try {
      const response = await fetch(`/api/exams/attempts?exam=${encodeURIComponent(examId)}`, { cache: "no-store" });
      const data = await response.json() as { attempts?: AttemptRow[]; error?: string };
      if (!response.ok) throw new Error(data.error ?? "โหลดผลสอบไม่ได้");
      setHistory({ examId, rows: data.attempts ?? [] });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "โหลดผลสอบไม่ได้"); }
  }

  if (loading) return <main className="builder-shell"><p>กำลังเปิดแบบทดสอบ...</p></main>;
  if (!authed) return <main className="builder-shell builder-locked"><div className="exam-gate"><h1>เข้าพื้นที่เรียนก่อน</h1><p>ใช้รหัสกลางที่หน้าแรก แล้วกลับมาเพิ่มหรือทำแบบทดสอบ</p><Link className="primary-button" href="/">ไปหน้าใส่รหัส</Link></div></main>;
  return <main className="builder-shell"><header className="builder-appbar"><Link href="/" className="builder-brand"><span className="brand-mark small">L</span><strong>Learning Module</strong></Link><div className="builder-appbar-links"><Link href="/guide">คู่มือการใช้งาน</Link><span>จัดการแบบทดสอบ</span></div></header><div className="builder-container">{error && <p className="inline-error" role="alert">{error}</p>}
    {exam && <ExamBuilder initial={exam} onBack={() => navigate(`?learner=${encodeURIComponent(exam.learnerId)}`)} onStart={start} />}
    {attempt && <ExamRunner initial={attempt} onBack={() => navigate(`?learner=${encodeURIComponent(attempt.learnerId)}`)} />}
    {!exam && !attempt && <div className="builder-list-page"><div className="builder-list-hero"><span className="eyebrow">MY QUESTION BANK</span><h1>แบบทดสอบของคุณ</h1><p>เพิ่มข้อสอบได้ทุกชนิด กำหนดเวลาและเก็บผลแยกตามผู้เรียน</p><div className="builder-list-controls"><label>ผู้เรียน<select value={learnerId} onChange={(event) => selectLearner(event.target.value)}>{learners.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>วิชาของแบบทดสอบใหม่<select value={courseId} onChange={(event) => setCourseId(event.target.value)}>{courses.filter((item) => item.learnerId === learnerId && !("sample" in item && item.sample)).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><button type="button" className="primary-button" disabled={busy || !courseId} onClick={create}><FilePlus2 size={18} /> สร้างแบบทดสอบ</button></div></div><div className="builder-list-head"><h2>ชุดที่สร้างไว้</h2><span>{rows.length} ชุด</span></div>{rows.length === 0 ? <div className="builder-empty"><BookOpen size={27} /><h2>ยังไม่มีแบบทดสอบที่เพิ่มเอง</h2><p>เลือกวิชาแล้วกด “สร้างแบบทดสอบ” เพื่อเริ่มเพิ่มโจทย์</p></div> : <div className="builder-exam-list">{rows.map((row) => <article className="builder-exam-card" key={row.id}><div><span className="eyebrow">{courses.find((course) => course.id === row.courseId)?.title} · {row.status === "published" ? "พร้อมทำ" : "ฉบับร่าง"}</span><h3>{row.title}</h3><p>{row.description || "ยังไม่มีคำอธิบาย"}</p><small><Clock3 size={14} /> {row.minutes} นาที · {row.questionCount} ข้อ{row.enforceQuestionTime ? " · จำกัดเวลารายข้อ" : ""}</small></div><div className="builder-card-actions"><button type="button" className="secondary-button" onClick={() => navigate(`?id=${encodeURIComponent(row.id)}`)}><Pencil size={16} /> แก้ไข</button>{row.status === "published" && <button type="button" className="primary-button" disabled={busy} onClick={() => start(row.id)}><Play size={16} /> เริ่มทำ</button>}<button type="button" className="builder-history-button" onClick={() => showHistory(row.id)}><RotateCcw size={15} /> ผลย้อนหลัง</button></div>{history?.examId === row.id && <div className="builder-history"><h4>ผลสอบล่าสุด</h4>{history.rows.length === 0 ? <p>ยังไม่มีการทำข้อสอบ</p> : history.rows.map((item) => <button type="button" key={item.id} onClick={() => navigate(`?attempt=${encodeURIComponent(item.id)}`)}><span>{new Date(item.createdAt).toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })}</span><strong>{item.status === "completed" ? `ตรวจอัตโนมัติ ${item.result?.correct ?? 0}/${item.result?.autoTotal ?? 0} · ${item.result?.pendingReview ?? 0} รอตรวจ` : "ทำต่อ"}</strong></button>)}</div>}</article>)}</div>}</div>}
  </div></main>;
}
