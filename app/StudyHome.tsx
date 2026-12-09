"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ExternalLink, FileText, LockKeyhole, LogOut, Plus, Target } from "lucide-react";

type History = { id: string; status: string; percent: number | null; createdAt: string };
type Exam = { id: string; title: string; ready: boolean; passed: boolean; passPercent: number | null; minutes: number; questionCount: number; attempts: History[] };
type Day = { id: string; position: number; title: string; description: string; scheduledOn: string | null; resources: { title: string; url: string }[]; readingDone: boolean; exams: Exam[]; complete: boolean; unlocked: boolean; configured: boolean };
type ModuleSummary = { id: string; title: string; goal: string; targetDate: string | null; totalDays: number; completedDays: number; pretestPending: boolean; nextDay: string | null };
type Module = { id: string; title: string; goal: string; targetDate: string | null; pretest: Exam | null; days: Day[] };

function dateLabel(date: string | null) {
  if (!date) return "";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
}

function ExamCard({ exam, onStart, moduleId, busy }: { exam: Exam; onStart: (exam: Exam) => void; moduleId: string; busy: boolean }) {
  const current = exam.attempts.find((attempt) => attempt.status === "in_progress");
  const finished = exam.attempts.filter((attempt) => attempt.status === "completed");
  const scores = finished.flatMap((attempt) => attempt.percent === null ? [] : [attempt.percent]);
  const latest = finished[0];
  return <div className="study-exam">
    <div className="study-exam-main">
      <div className="study-exam-icon"><FileText size={20} /></div>
      <div><h4>{exam.title}</h4><p>{exam.ready ? `${exam.questionCount} ข้อ · ${exam.minutes ? `${exam.minutes} นาที` : "ไม่จับเวลา"}` : "กำลังเตรียมข้อสอบ"}{exam.passPercent !== null && ` · ผ่าน ${exam.passPercent}%`}</p></div>
      {exam.passed && <CheckCircle2 className="study-passed-icon" size={20} aria-label="ผ่านแล้ว" />}
    </div>
    {latest && <div className="study-score"><span>ล่าสุด {latest.percent === null ? "รอตรวจ" : `${latest.percent}%`}</span>{scores.length > 0 && <span>ดีที่สุด {Math.max(...scores)}%</span>}<Link href={`/exams?attempt=${encodeURIComponent(latest.id)}&module=${encodeURIComponent(moduleId)}`}>ดูผล</Link></div>}
    <button className="study-exam-button" type="button" disabled={!exam.ready || busy} onClick={() => onStart(exam)}>
      {current ? "ทำต่อ" : finished.length ? "ทำอีกครั้ง" : "เริ่มทำ"} <ArrowRight size={17} />
    </button>
  </div>;
}

export default function StudyHome() {
  const [loading, setLoading] = useState(true);
  const [learner, setLearner] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [modules, setModules] = useState<ModuleSummary[]>([]);
  const [module, setModule] = useState<Module | null>(null);
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadModule = useCallback(async (id: string) => {
    const response = await fetch(`/api/study?id=${encodeURIComponent(id)}`, { cache: "no-store" });
    const data = await response.json() as { module?: Module; error?: string };
    if (!response.ok || !data.module) throw new Error(data.error ?? "เปิดโมดูลไม่ได้");
    setModule(data.module);
    setActiveDay((current) => current && data.module?.days.some((day) => day.id === current && day.unlocked) ? current : data.module?.days.find((day) => day.unlocked && !day.complete)?.id ?? null);
  }, []);
  const loadModules = useCallback(async () => {
    const response = await fetch("/api/study", { cache: "no-store" });
    const data = await response.json() as { modules?: ModuleSummary[]; error?: string };
    if (!response.ok) throw new Error(data.error ?? "โหลดโมดูลไม่ได้");
    setModules(data.modules ?? []);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const response = await fetch("/api/access", { cache: "no-store" });
        const access = await response.json() as { authenticated?: boolean; learnerId?: string | null };
        if (!access.authenticated || !access.learnerId) return;
        setLearner(access.learnerId);
        await loadModules();
        const id = new URLSearchParams(window.location.search).get("module");
        if (id) await loadModule(id);
      } catch (reason) { setError(reason instanceof Error ? reason.message : "โหลดข้อมูลไม่ได้"); }
      finally { setLoading(false); }
    }
    void init();
  }, [loadModule, loadModules]);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: password }) });
      const data = await response.json() as { learnerId?: string; error?: string };
      if (!response.ok || !data.learnerId) throw new Error(data.error ?? "เข้าใช้ไม่ได้");
      setLearner(data.learnerId); setPassword(""); await loadModules();
      const id = new URLSearchParams(window.location.search).get("module");
      if (id) await loadModule(id);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "เข้าใช้ไม่ได้"); }
    finally { setBusy(false); }
  }
  async function logout() {
    await fetch("/api/access", { method: "DELETE" });
    setLearner(null); setModule(null); setModules([]); window.history.replaceState({}, "", "/");
  }
  async function openModule(id: string) {
    setBusy(true); setError("");
    try { await loadModule(id); window.history.replaceState({}, "", `/?module=${encodeURIComponent(id)}`); window.scrollTo(0, 0); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "เปิดโมดูลไม่ได้"); }
    finally { setBusy(false); }
  }
  async function createModule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/study", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create", title, goal, targetDate: targetDate || null }) });
      const data = await response.json() as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error ?? "สร้างโมดูลไม่ได้");
      setCreating(false); setTitle(""); setGoal(""); setTargetDate(""); await loadModules(); await loadModule(data.id);
      window.history.replaceState({}, "", `/?module=${encodeURIComponent(data.id)}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "สร้างโมดูลไม่ได้"); }
    finally { setBusy(false); }
  }
  async function finishReading(day: Day) {
    if (!module) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/study", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "finishReading", moduleId: module.id, dayId: day.id }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "บันทึกไม่ได้");
      await loadModule(module.id);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "บันทึกไม่ได้"); }
    finally { setBusy(false); }
  }
  async function startExam(exam: Exam) {
    if (!module) return;
    const ongoing = exam.attempts.find((attempt) => attempt.status === "in_progress");
    if (ongoing) { window.location.assign(`/exams?attempt=${encodeURIComponent(ongoing.id)}&module=${encodeURIComponent(module.id)}`); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/exams/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", examId: exam.id }) });
      const data = await response.json() as { attempt?: { id: string }; error?: string };
      if (!response.ok || !data.attempt) throw new Error(data.error ?? "เปิดข้อสอบไม่ได้");
      window.location.assign(`/exams?attempt=${encodeURIComponent(data.attempt.id)}&module=${encodeURIComponent(module.id)}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "เปิดข้อสอบไม่ได้"); setBusy(false); }
  }

  if (loading) return <main className="study-loading">กำลังเปิดพื้นที่เรียน…</main>;
  if (!learner) return <main className="study-login"><form onSubmit={login}>
    <span className="study-logo">L</span><h1>เข้าพื้นที่เรียน</h1><p>กรอกรหัสผ่านของคุณ</p>
    <label htmlFor="study-password">รหัสผ่าน</label>
    <input id="study-password" type="password" value={password} autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required />
    {error && <p className="study-error" role="alert">{error}</p>}
    <button className="study-primary" disabled={busy}>{busy ? "กำลังเข้า…" : "เข้าเรียน"}</button>
    <Link className="study-login-help" href="/guide">คู่มือการใช้งาน</Link>
  </form></main>;

  return <div className="study-app">
    <header className="study-topbar"><button type="button" className="study-brand" onClick={() => { setModule(null); setActiveDay(null); window.history.replaceState({}, "", "/"); void loadModules(); }}><span className="study-logo">L</span><strong>Learning Module</strong></button><div><span className="study-person">{learner === "mark" ? "มาร์ค" : "พี่สาว"}</span><button type="button" className="study-icon-button" aria-label="ออกจากระบบ" onClick={logout}><LogOut size={20} /></button></div></header>
    <main className="study-main">
      {error && <p className="study-error" role="alert">{error}</p>}
      {!module ? <>
        <div className="study-heading"><div><p>สวัสดี {learner === "mark" ? "มาร์ค" : "พี่สาว"}</p><h1>โมดูลของฉัน</h1></div><button className="study-add" type="button" onClick={() => setCreating(!creating)} aria-expanded={creating}><Plus size={19} /> สร้างโมดูล</button></div>
        {creating && <form className="study-create" onSubmit={createModule}><h2>สร้างโมดูล</h2><label>ชื่อโมดูล<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required placeholder="เช่น HSK 4" /></label><label>เป้าหมาย <span>ถ้ามี</span><textarea value={goal} onChange={(event) => setGoal(event.target.value)} maxLength={500} rows={2} /></label><label>วันเป้าหมาย <span>ถ้ามี</span><input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} /></label><div className="study-form-actions"><button type="button" onClick={() => setCreating(false)}>ยกเลิก</button><button className="study-primary" disabled={busy}>สร้างโมดูล</button></div></form>}
        {modules.length === 0 ? <div className="study-empty"><span><BookOpen size={25} /></span><h2>เริ่มจากโมดูลแรก</h2><p>บอกเป้าหมายในแชตเพื่อให้ช่วยจัดแผน หรือสร้างโมดูลได้ที่นี่</p></div> : <div className="study-module-list">{modules.map((item) => <button className="study-module" type="button" key={item.id} disabled={busy} onClick={() => openModule(item.id)}><span className="study-module-icon"><BookOpen size={21} /></span><span className="study-module-copy"><strong>{item.title}</strong><small>{item.pretestPending ? "เริ่มแบบประเมินก่อนเรียน" : item.nextDay || (item.totalDays ? "เรียนครบแล้ว" : "ยังไม่มีแผนเรียน")}</small><span>{item.targetDate && <><CalendarDays size={14} /> {dateLabel(item.targetDate)} · </>}{item.completedDays}/{item.totalDays} วัน</span></span><ChevronRight size={20} /></button>)}</div>}
        <Link className="study-library-link" href="/exams"><FileText size={18} /> แบบทดสอบของฉัน <ChevronRight size={18} /></Link>
        <Link className="study-guide-link" href="/guide"><CircleHelp size={18} /> คู่มือการใช้งาน <ChevronRight size={18} /></Link>
      </> : <>
        <button type="button" className="study-back" onClick={() => { setModule(null); setActiveDay(null); window.history.replaceState({}, "", "/"); void loadModules(); }}><ArrowLeft size={18} /> โมดูลของฉัน</button>
        <div className="study-module-heading"><div className="study-module-label"><Target size={17} /> เป้าหมายการเรียน</div><h1>{module.title}</h1>{module.goal && <p>{module.goal}</p>}{module.targetDate && <span><CalendarDays size={16} /> {dateLabel(module.targetDate)}</span>}</div>
        {module.pretest && !module.pretest.passed ? <section className="study-pretest"><div className="study-section-heading"><div><h2>แบบประเมินก่อนเรียน</h2><p>ทำให้ครบเพื่อเปิดแผนเรียน</p></div><LockKeyhole size={20} /></div><ExamCard exam={module.pretest} onStart={startExam} moduleId={module.id} busy={busy} /></section> : <>
          {module.pretest && <details className="study-completed-pretest"><summary><CheckCircle2 size={18} /> แบบประเมินก่อนเรียน <span>เสร็จแล้ว</span><ChevronDown size={18} /></summary><ExamCard exam={module.pretest} onStart={startExam} moduleId={module.id} busy={busy} /></details>}
          <div className="study-section-heading roadmap-heading"><div><h2>แผนการเรียน</h2><p>{module.days.filter((day) => day.complete).length} จาก {module.days.length} วัน</p></div><BookOpen size={20} /></div>
          {module.days.length === 0 ? <div className="study-empty small"><h2>ยังไม่มีแผนเรียน</h2><p>บอกเป้าหมายในแชตเพื่อให้ช่วยจัดแผน</p></div> : <div className="study-roadmap">{module.days.map((day) => <section key={day.id} className={`study-day ${!day.unlocked ? "locked" : ""} ${day.id === activeDay ? "expanded" : ""}`}>
            <button type="button" className="study-day-head" disabled={!day.unlocked} onClick={() => setActiveDay(activeDay === day.id ? null : day.id)} aria-expanded={day.id === activeDay}>
              <span className={`study-day-number ${day.complete ? "done" : ""}`}>{day.complete ? <Check size={18} /> : day.unlocked ? day.position : <LockKeyhole size={16} />}</span>
              <span className="study-day-title"><strong>{day.title}</strong><small>{day.complete ? "เสร็จแล้ว" : day.unlocked ? "พร้อมเรียน" : "ทำวันก่อนหน้าให้เสร็จ"}{day.scheduledOn && ` · ${dateLabel(day.scheduledOn)}`}</small></span>{day.unlocked && <ChevronDown size={19} />}
            </button>
            {day.unlocked && day.id === activeDay && <div className="study-day-body">{day.description && <p className="study-day-description">{day.description}</p>}
              {day.resources.length > 0 && <div className="study-day-section"><h3>เนื้อหา</h3><div className="study-resources">{day.resources.map((resource) => <a key={resource.url} href={resource.url} target="_blank" rel="noopener noreferrer"><BookOpen size={18} /><span>{resource.title}</span><ExternalLink size={16} /></a>)}</div><button className={day.readingDone ? "study-read-done" : "study-read-button"} disabled={day.readingDone || busy} onClick={() => finishReading(day)}><Check size={17} /> {day.readingDone ? "อ่านเนื้อหาแล้ว" : "อ่านเนื้อหาเสร็จแล้ว"}</button></div>}
              {day.exams.length > 0 && <div className="study-day-section"><h3>แบบทดสอบ</h3>{day.exams.map((exam) => <ExamCard key={exam.id} exam={exam} onStart={startExam} moduleId={module.id} busy={busy} />)}</div>}
              {!day.configured && <p className="study-muted">ยังไม่มีเนื้อหาสำหรับวันนี้</p>}
            </div>}
          </section>)}</div>}
        </>}
      </>}
    </main>
    <nav className="study-bottom" aria-label="เมนูหลัก"><button type="button" onClick={() => { setModule(null); window.history.replaceState({}, "", "/"); void loadModules(); }}><BookOpen size={20} /><span>โมดูล</span></button><Link href="/exams"><FileText size={20} /><span>แบบทดสอบ</span></Link></nav>
  </div>;
}
