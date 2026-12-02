"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Check, ChevronLeft, Clock3, FileText, Headphones, LockKeyhole, Pause, Play, RotateCcw, Sparkles, Timer } from "lucide-react";
import { courses, learners } from "@/lib/catalog";

type Question = { id: string; topic: string; prompt: string; passage?: string; options: string[] };
type Lesson = { day: number; title: string; subtitle: string; duration: number; sourceUrl: string; contentUrl?: string; audioUrl?: string; intro: string; notes: string[]; questions: Question[] };
type Answer = { selected: number | null; guessed: boolean };
type Detail = { id: string; topic: string; selected: number | null; answer: number; correct: boolean; skipped: boolean; guessed: boolean; explanation: string; options: string[] };
type Result = { answered: number; correct: number; total: number; guessed: number; skipped: number; elapsedSeconds: number; focus: string[]; details: Detail[] };
type Plan = { day: number; title: string; focus: string[]; reviewNotes?: { topic: string; note: string }[]; reason: string; ready: boolean; steps: { title: string; minutes: number; description: string; sourceUrl?: string }[] };
type Progress = { currentDay: number | null; lesson: Lesson | null; progress: { answers: Record<string, Answer>; elapsedSeconds: number } | null; lastResult: Result | null; nextPlan: Plan | null; completedDays: number[] };
const time = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

export default function Home() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [learnerId, setLearnerId] = useState<string | null>(null);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [screen, setScreen] = useState<"home" | "overview" | "learn" | "quiz" | "result">("home");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [saving, setSaving] = useState(false);
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const learner = learners.find((item) => item.id === learnerId);
  const course = courses.find((item) => item.id === courseId);
  const lesson = progress?.lesson ?? null;
  const question = lesson?.questions[questionIndex];
  const answered = lesson?.questions.filter((item) => Number.isInteger(answers[item.id]?.selected)).length ?? 0;

  useEffect(() => {
    fetch("/api/access", { cache: "no-store" }).then((response) => response.json()).then((data: any) => setAuthed(Boolean(data.authenticated))).catch(() => setError("เชื่อมต่อเว็บไม่ได้")).finally(() => setChecking(false));
  }, []);

  const save = useCallback((nextAnswers: Record<string, Answer>, nextElapsed: number, action: "save" | "complete" = "save") => {
    if (!learnerId || !courseId || !lesson) return Promise.resolve(null);
    const task = saveQueue.current.catch(() => undefined).then(async () => {
      const response = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ learnerId, courseId, day: lesson.day, answers: nextAnswers, elapsedSeconds: nextElapsed, action }) });
      const data: any = await response.json();
      if (!response.ok) throw new Error(data.error ?? "บันทึกไม่สำเร็จ");
      return data;
    });
    saveQueue.current = task;
    return task;
  }, [learnerId, courseId, lesson]);

  useEffect(() => {
    if (!running || !["learn", "quiz"].includes(screen)) return;
    const id = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [running, screen]);
  useEffect(() => {
    if (running && elapsed > 0 && elapsed % 15 === 0) save(answers, elapsed).catch(() => setError("บันทึกเวลาไม่สำเร็จ"));
  }, [elapsed, running, answers, save]);

  async function enter(event: React.FormEvent) {
    event.preventDefault(); setError("");
    const response = await fetch("/api/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    const data: any = await response.json();
    if (!response.ok) { setError(data.error ?? "เข้าใช้ไม่ได้"); return; }
    setAuthed(true); setCode("");
  }
  async function openCourse(nextLearner: string, nextCourse: string) {
    setError(""); setLearnerId(nextLearner); setCourseId(nextCourse); setProgress(null); setScreen("overview");
    const response = await fetch(`/api/progress?learner=${encodeURIComponent(nextLearner)}&course=${encodeURIComponent(nextCourse)}`, { cache: "no-store" });
    const data: Progress & { error?: string } = await response.json();
    if (!response.ok) { setError(data.error ?? "โหลดผลเรียนไม่ได้"); return; }
    setProgress(data); setAnswers(data.progress?.answers ?? {}); setElapsed(data.progress?.elapsedSeconds ?? 0); setResult(data.lastResult); setPlan(data.nextPlan); setQuestionIndex(0);
  }
  function pause() { setRunning(false); save(answers, elapsed).catch((reason) => setError(reason.message)); }
  function answer(id: string, selected: number) {
    const next = { ...answers, [id]: { selected, guessed: answers[id]?.guessed ?? false } };
    setAnswers(next); save(next, elapsed).catch((reason) => setError(reason.message));
  }
  function guess(id: string) {
    const next = { ...answers, [id]: { selected: answers[id]?.selected ?? null, guessed: !answers[id]?.guessed } };
    setAnswers(next); save(next, elapsed).catch((reason) => setError(reason.message));
  }
  async function finish() {
    setRunning(false); setSaving(true); setError("");
    try { const data = await save(answers, elapsed, "complete"); setResult(data.result); setPlan(data.nextPlan); setScreen("result"); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "ส่งผลไม่สำเร็จ"); }
    finally { setSaving(false); }
  }
  async function exit() { await fetch("/api/access", { method: "DELETE" }); setAuthed(false); setLearnerId(null); setCourseId(null); setProgress(null); setScreen("home"); }

  if (checking) return <div className="center-screen">กำลังเปิดพื้นที่เรียน...</div>;
  if (!authed) return <main className="access-page"><section className="access-art"><div className="brand-mark">ร</div><div><span className="eyebrow light">YOUR LEARNING SPACE</span><h1>เรียนต่อ<br />จากที่ค้างไว้</h1><p>บทเรียน ข้อสอบ เวลา และผลของวันนี้<br />อยู่ในที่เดียว พร้อมแผนสำหรับวันถัดไป</p></div><div className="art-ring ring-one" /><div className="art-ring ring-two" /></section><section className="access-form-wrap"><form className="access-form" onSubmit={enter}><span className="icon-box"><LockKeyhole size={22} /></span><span className="eyebrow">WELCOME BACK</span><h2>เข้าพื้นที่เรียน</h2><p>ใส่รหัสกลางที่ใช้กับลิงก์นี้ แล้วเลือกผู้เรียน</p><label htmlFor="code">รหัสเข้าใช้</label><input id="code" type="password" autoComplete="current-password" value={code} onChange={(event) => setCode(event.target.value)} placeholder="กรอกรหัส" required /><button className="primary-button" type="submit">เข้าเรียน</button>{error && <p className="error" role="alert">{error}</p>}</form></section></main>;

  return <main className="app-shell"><aside className="sidebar"><div className="side-brand"><span className="brand-mark small">ร</span><strong>เรียนต่อ</strong></div><p className="side-caption">พื้นที่เรียนของเรา</p><button className={`side-link ${screen === "home" ? "active" : ""}`} onClick={() => { setRunning(false); setScreen("home"); setCourseId(null); }}><BookOpen size={18} /> วันนี้</button><div className="side-section">ผู้เรียน</div>{learners.map((person) => <button key={person.id} className={`side-link ${learnerId === person.id && screen !== "home" ? "active" : ""}`} onClick={() => { setRunning(false); setLearnerId(person.id); setCourseId(null); setScreen("home"); }}><span className="avatar tiny">{person.initials}</span>{person.name}</button>)}<div className="side-bottom"><button className="plain-button" onClick={exit}>ออกจากพื้นที่เรียน</button></div></aside><div className="main-area"><header className="topbar"><div className="mobile-brand"><span className="brand-mark small">ร</span><strong>เรียนต่อ</strong></div><span>พื้นที่เรียนส่วนตัว</span>{learner && <span className="topbar-learner"><span className="avatar tiny">{learner.initials}</span>{learner.name}</span>}</header><div className="content-area">{error && <p className="inline-error" role="alert">{error}</p>}

  {screen === "home" && <><div className="section-heading"><span className="eyebrow">START HERE</span><h1>{learner ? `เลือกวิชาของ${learner.name}` : "วันนี้จะเรียนอะไรดี"}</h1><p>เลือกผู้เรียนและวิชา แล้วเว็บจะพาไปทำทีละขั้น</p></div>{!learner ? <div className="learner-grid">{learners.map((person) => <button key={person.id} className="learner-card" onClick={() => setLearnerId(person.id)}><span className="avatar large">{person.initials}</span><span><strong>{person.name}</strong><small>{person.description}</small></span><span className="chevron">›</span></button>)}</div> : <><button className="text-button" onClick={() => setLearnerId(null)}>เปลี่ยนผู้เรียน</button><div className="course-grid">{courses.filter((item) => item.learnerId === learner.id).map((item) => <button key={item.id} className={`course-card ${item.accent}`} onClick={() => openCourse(learner.id, item.id)}><span className="course-icon"><BookOpen size={23} /></span><span className="eyebrow">COURSE</span><strong>{item.title}</strong><small>{item.description}</small><span className="course-open">เปิดวิชา <b>›</b></span></button>)}</div></>}</>}

  {screen === "overview" && <><button className="back-button" onClick={() => setScreen("home")}><ChevronLeft size={17} /> เลือกวิชา</button><div className="section-heading compact"><span className="eyebrow">{learner?.name} / {course?.title}</span><h1>{lesson ? `Day ${progress?.currentDay}: ${lesson.title}` : "ทำครบชุดที่พร้อมแล้ว"}</h1><p>{lesson?.subtitle ?? "ผลเรียนถูกบันทึกแล้ว เมื่อมีบทเรียนชุดใหม่จะเริ่มต่อได้"}</p></div>{!progress ? <div className="loading-card">กำลังโหลดบทเรียน...</div> : <div className="overview-grid"><div>{plan && <div className="plan-callout"><Sparkles size={20} /><div><span className="eyebrow">จัดจากผลครั้งก่อน</span><strong>{plan.reason}</strong>{plan.focus.length > 0 && <p>เริ่มทวน: {plan.focus.join(" · ")}</p>}</div></div>}{lesson ? <div className="today-card"><div className="today-top"><div><span className="eyebrow">TODAY’S PATH</span><h2>ทำตามลำดับนี้</h2></div><span className="duration"><Clock3 size={16} /> {lesson.duration} นาที</span></div><div className="step-list">{[["เปิดเนื้อหา", "อ่านหรือฟังจากแพ็กที่เตรียมไว้"], ["ทำแบบฝึกในเว็บ", `${lesson.questions.length} ข้อ ตอบก่อนดูเฉลย`], ["ตรวจและบันทึก", "ดูข้อผิด ข้อเดา และเวลาที่ใช้"], ["รับแผนวันถัดไป", "เว็บจัดจุดทวนจากผลจริง"]].map(([title, description], index) => <div className="step" key={title}><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{title}</strong><p>{description}</p></div></div>)}</div><button className="primary-button start-button" onClick={() => { setScreen("learn"); setRunning(true); }}>{progress.progress ? "เรียนต่อ" : "เริ่มเรียนวันนี้"}</button></div> : plan && <PlanCard plan={plan} />}</div><div className="side-column"><div className="mini-card"><span className="eyebrow">PROGRESS</span><strong>{progress.completedDays.length} วัน</strong><p>ที่ปิดรอบและบันทึกผลแล้ว</p></div>{progress.lastResult && <div className="mini-card"><span className="eyebrow">LAST RESULT</span><strong>{progress.lastResult.correct}/{progress.lastResult.total}</strong><p>ข้อถูกในรอบล่าสุด · {time(progress.lastResult.elapsedSeconds)}</p></div>}<div className="mini-card warm"><span className="eyebrow">SOURCE</span><p>เนื้อหาและแบบทดสอบต้นฉบับอยู่ใน Google Drive</p>{lesson && <a href={lesson.sourceUrl} target="_blank" rel="noreferrer">เปิดแพ็กต้นฉบับ</a>}</div></div></div>}</>}

  {(screen === "learn" || screen === "quiz") && lesson && <><div className="lesson-toolbar"><button className="back-button" onClick={() => { pause(); setScreen("overview"); }}><ChevronLeft size={17} /> ภาพรวมวันนี้</button><div className="timer-control"><Timer size={18} /><strong>{time(elapsed)}</strong><button onClick={running ? pause : () => setRunning(true)}>{running ? <><Pause size={15} /> พัก</> : <><Play size={15} /> ต่อ</>}</button></div></div><div className="lesson-header"><span className="eyebrow">{course?.title} · DAY {lesson.day}</span><h1>{lesson.title}</h1><p>{lesson.subtitle}</p></div><div className="lesson-tabs"><button className={screen === "learn" ? "selected" : ""} onClick={() => setScreen("learn")}>1. เนื้อหา</button><button className={screen === "quiz" ? "selected" : ""} onClick={() => setScreen("quiz")}>2. แบบฝึก <span>{answered}/{lesson.questions.length}</span></button></div>{screen === "learn" ? <div className="study-panel"><div className="study-note"><BookOpen size={20} /><p>{lesson.intro}</p></div><div className="lesson-notes">{plan?.reviewNotes && plan.reviewNotes.length > 0 && <div className="review-notes"><span className="eyebrow">ทวนจากผลครั้งก่อน</span>{plan.reviewNotes.map((item, index) => <p key={index}><strong>{item.topic}:</strong> {item.note}</p>)}</div>}{lesson.notes.map((note, index) => <div className="lesson-note" key={index}><span>{String(index + 1).padStart(2, "0")}</span><p>{note}</p></div>)}</div><div className="study-actions"><a className="secondary-button" href={lesson.sourceUrl} target="_blank" rel="noreferrer"><FileText size={17} /> เปิดแพ็กใน Drive</a>{lesson.audioUrl && <a className="secondary-button" href={lesson.audioUrl} target="_blank" rel="noreferrer"><Headphones size={17} /> เปิดไฟล์เสียง</a>}<button className="primary-button" onClick={() => setScreen("quiz")}>ไปทำแบบฝึก</button></div></div> : <div className="quiz-layout"><div className="quiz-card"><div className="quiz-meta"><span className="eyebrow">QUESTION {questionIndex + 1} / {lesson.questions.length}</span><span className="topic-pill">{question?.topic}</span></div>{question?.passage && <div className="passage">{question.passage}</div>}<h2>{question?.prompt}</h2><div className="options">{question?.options.map((option, index) => <button key={index} className={`option ${answers[question.id]?.selected === index ? "chosen" : ""}`} onClick={() => answer(question.id, index)}><span>{String.fromCharCode(65 + index)}</span>{option}</button>)}</div><label className="guess-check"><input type="checkbox" checked={Boolean(question && answers[question.id]?.guessed)} onChange={() => question && guess(question.id)} /> ข้อนี้เดา / ยังไม่มั่นใจ</label><div className="quiz-footer"><button className="secondary-button" disabled={questionIndex === 0} onClick={() => setQuestionIndex((value) => value - 1)}>ข้อก่อนหน้า</button>{questionIndex < lesson.questions.length - 1 ? <button className="primary-button" onClick={() => setQuestionIndex((value) => value + 1)}>ข้อต่อไป</button> : <button className="primary-button" disabled={saving || answered === 0} onClick={finish}>{saving ? "กำลังบันทึก..." : "ส่งคำตอบและจัดแผนพรุ่งนี้"}</button>}</div></div><aside className="quiz-side"><span className="eyebrow">YOUR PROGRESS</span><strong>{answered} / {lesson.questions.length}</strong><p>ข้อที่ตอบแล้ว</p><div className="question-dots">{lesson.questions.map((item, index) => <button key={item.id} aria-label={`ไปข้อ ${index + 1}`} className={`${index === questionIndex ? "current" : ""} ${Number.isInteger(answers[item.id]?.selected) ? "answered" : ""}`} onClick={() => setQuestionIndex(index)}>{index + 1}</button>)}</div><p>เลือกคำตอบแล้วระบบบันทึกให้ทันที ข้อที่ไม่ตอบจะนับเป็นข้ามเมื่อส่ง</p></aside></div>}</>}

  {screen === "result" && result && <><div className="result-hero"><span className="result-icon"><Check size={27} /></span><span className="eyebrow">SESSION COMPLETE</span><h1>บันทึกผลแล้ว</h1><p>ทำถูก {result.correct} จาก {result.total} ข้อ · ใช้เวลา {time(result.elapsedSeconds)}</p><div className="result-stats"><span><strong>{result.correct}</strong> ถูก</span><span><strong>{result.total - result.correct - result.skipped}</strong> ผิด</span><span><strong>{result.guessed}</strong> เดา</span><span><strong>{result.skipped}</strong> ข้าม</span></div></div>{plan && <PlanCard plan={plan} />}<div className="review-list"><h2>ดูข้อที่ทำ</h2>{result.details.map((detail, index) => <div className={`review-item ${detail.correct ? "right" : "wrong"}`} key={detail.id}><div className="review-head"><span>{detail.correct ? <Check size={16} /> : <RotateCcw size={16} />}</span><strong>ข้อ {index + 1} · {detail.topic}</strong><em>{detail.skipped ? "ข้าม" : detail.correct ? "ถูก" : "ผิด"}{detail.guessed ? " · เดา" : ""}</em></div><p>คำตอบที่ถูก: {detail.options[detail.answer]}</p><small>{detail.explanation}</small></div>)}</div><button className="primary-button result-button" onClick={() => courseId && learnerId && openCourse(learnerId, courseId)}>กลับไปหน้าเรียน</button></>}
  </div></div></main>;
}

function PlanCard({ plan }: { plan: Plan }) {
  return <div className="next-plan"><div className="next-plan-head"><span className="plan-icon"><Sparkles size={20} /></span><div><span className="eyebrow">AUTO PLAN · DAY {plan.day}</span><h2>พรุ่งนี้: {plan.title}</h2><p>{plan.reason}</p></div></div><div className="step-list">{plan.steps.map((step, index) => <div className="step" key={step.title}><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{step.title} <small>{step.minutes} นาที</small></strong><p>{step.description}</p>{step.sourceUrl && <a href={step.sourceUrl} target="_blank" rel="noreferrer">เปิดสื่อ</a>}</div></div>)}</div></div>;
}
