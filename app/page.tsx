"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Check, ChevronLeft, Clock3, FileText, Headphones, Layers3, LockKeyhole, LogOut, Pause, Play, RotateCcw, Sparkles, Timer } from "lucide-react";
import { courses, learners } from "@/lib/catalog";
import { QuestionResponse } from "@/app/QuestionResponse";
import { PaperAttachment } from "@/app/PaperAttachment";
import { Flashcards } from "@/app/Flashcards";
import { deckForCourse } from "@/lib/flashcards";
import { emptyAnswer, isAnswered, type Answer, type Question } from "@/lib/assessment";

type PublicQuestion = Omit<Question, "answer" | "answers" | "answerText" | "explanation" | "rubric">;
type Lesson = { day: number; title: string; subtitle: string; duration: number; quizMinutes: number; sourceUrl: string; audioUrl?: string; intro: string; notes: string[]; questions: PublicQuestion[] };
type Detail = { id: string; answerText?: string[]; items?: string[]; regions?: Question["regions"]; section?: string; hasAttachment?: boolean; prompt?: string; topic: string; kind?: string; part?: string; selected: number | null; selectedMany?: number[]; text?: string; answer?: number; answers?: number[]; correct: boolean | null; skipped: boolean; guessed: boolean; note?: string; timeSeconds?: number; explanation: string; options: string[]; rubric?: string[] };
type Result = { day?: number; answered: number; correct: number; autoTotal?: number; pendingReview?: number; total: number; guessed: number; skipped: number; elapsedSeconds: number; focus: string[]; reflectionDone?: boolean; details: Detail[] };
type Plan = { day: number; title: string; focus: string[]; reviewNotes?: { topic: string; note: string }[]; reason: string; ready: boolean; steps: { title: string; minutes: number; description: string; sourceUrl?: string }[] };
type Progress = { currentDay: number | null; lesson: Lesson | null; progress: { answers: Record<string, Answer>; elapsedSeconds: number; quizStarted: boolean; maxReached: number } | null; lastResult: Result | null; nextPlan: Plan | null; completedDays: number[] };
type Screen = "home" | "cards" | "overview" | "learn" | "quiz" | "reflect" | "result";
const time = (seconds: number) => `${Math.floor(Math.max(0, seconds) / 60).toString().padStart(2, "0")}:${(Math.max(0, seconds) % 60).toString().padStart(2, "0")}`;
const partOf = (question: PublicQuestion) => question.part ?? (question.kind === "reading" ? "อ่าน" : "ข้อกา");
const kindLabel: Record<string, string> = { single: "เลือกคำตอบ", multiple: "เลือกหลายข้อ", reading: "อ่าน", listening: "ฟัง", written: "เขียน", fill: "เติมคำ", order: "จัดลำดับ", match: "จับคู่", hotspot: "คลิกภาพ", checklist: "รายการฝึก", paper: "เขียนบนกระดาษ" };

function answerSummary(detail: Detail) {
  if (detail.kind === "paper") return detail.text === "paper" ? "เขียนบนกระดาษแล้ว" : "ไม่ได้ตอบ";
  if (detail.kind === "written" || detail.kind === "fill") return detail.text || "ไม่ได้ตอบ";
  if (detail.kind === "order") return detail.selectedMany?.map((index) => detail.options[index]).join(" → ") || "ไม่ได้ตอบ";
  if (detail.kind === "match") return detail.items?.map((item, index) => `${item} → ${detail.options[detail.selectedMany?.[index] ?? -1] ?? "—"}`).join(" · ") || "ไม่ได้ตอบ";
  if (detail.kind === "hotspot") return detail.regions?.[detail.selected ?? -1]?.label ?? "ไม่ได้ตอบ";
  if (detail.selectedMany?.length) return detail.selectedMany.filter((index) => index >= 0).map((index) => detail.options[index]).join(" · ");
  return detail.selected !== null ? detail.options[detail.selected] ?? "ไม่ได้ตอบ" : "ไม่ได้ตอบ";
}
function correctSummary(detail: Detail) {
  if (detail.kind === "fill") return detail.answerText?.join(" / ") || "—";
  if (detail.kind === "order") return detail.answers?.map((index) => detail.options[index]).join(" → ") || "—";
  if (detail.kind === "match") return detail.items?.map((item, index) => `${item} → ${detail.options[detail.answers?.[index] ?? -1] ?? "—"}`).join(" · ") || "—";
  if (detail.kind === "hotspot") return detail.regions?.[detail.answer ?? -1]?.label ?? "—";
  if (detail.answers?.length) return detail.answers.map((index) => detail.options[index]).join(" · ");
  return detail.answer !== undefined ? detail.options[detail.answer] : "—";
}

function SectionScores({ details }: { details: Detail[] }) {
  const sections = [...new Set(details.map((detail) => detail.section).filter((section): section is string => Boolean(section)))];
  if (sections.length === 0) return null;
  return <div className="section-scores">{sections.map((section) => {
    const graded = details.filter((detail) => detail.section === section && detail.correct !== null);
    return <span key={section}><strong>{section}</strong> {graded.filter((detail) => detail.correct).length}/{graded.length} ข้อ</span>;
  })}</div>;
}

export default function Home() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [learnerId, setLearnerId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const saved = window.localStorage.getItem("study_learner");
    return learners.some((person) => person.id === saved) ? saved : null;
  });
  const [courseId, setCourseId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [screen, setScreen] = useState<Screen>("home");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [reflectionNotes, setReflectionNotes] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const [saving, setSaving] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [cardNotice, setCardNotice] = useState("");
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const courseLoadRef = useRef(0);
  const learner = learners.find((item) => item.id === learnerId);
  const course = courses.find((item) => item.id === courseId);
  const lesson = progress?.lesson ?? null;
  const question = lesson?.questions[questionIndex];
  const currentAnswer = question ? { ...emptyAnswer(), ...answers[question.id] } : emptyAnswer();
  const answered = lesson?.questions.filter((item) => isAnswered(item, answers[item.id])).length ?? 0;

  useEffect(() => {
    if (learnerId) window.localStorage.setItem("study_learner", learnerId);
    else window.localStorage.removeItem("study_learner");
  }, [learnerId]);

  useEffect(() => {
    fetch("/api/access", { cache: "no-store" }).then((response) => response.json() as Promise<{ authenticated?: boolean }>).then((data) => setAuthed(Boolean(data.authenticated))).catch(() => setError("เชื่อมต่อเว็บไม่ได้")).finally(() => setChecking(false));
  }, []);

  const save = useCallback((nextAnswers: Record<string, Answer>, nextElapsed: number, action: "save" | "complete" = "save", started = quizStarted, reached = maxReached) => {
    if (!learnerId || !courseId || !lesson) return Promise.resolve(null);
    const task = saveQueue.current.catch(() => undefined).then(async () => {
      const response = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ learnerId, courseId, day: lesson.day, answers: nextAnswers, elapsedSeconds: nextElapsed, quizStarted: started, maxReached: reached, action }) });
      const data = await response.json() as { result: Result; nextPlan: Plan; error?: string };
      if (response.status === 409 && action === "save") return null;
      if (!response.ok) throw new Error(data.error ?? "บันทึกไม่สำเร็จ");
      return data;
    });
    saveQueue.current = task;
    return task;
  }, [learnerId, courseId, lesson, quizStarted, maxReached]);

  useEffect(() => {
    if (!running || screen !== "quiz" || !question) return;
    const id = question.id;
    const interval = window.setInterval(() => {
      setElapsed((value) => value + 1);
      setAnswers((current) => ({ ...current, [id]: { ...emptyAnswer(), ...current[id], timeSeconds: (current[id]?.timeSeconds ?? 0) + 1 } }));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, screen, question?.id]);
  useEffect(() => {
    if (running && elapsed > 0 && elapsed % 15 === 0) save(answers, elapsed).catch(() => setError("บันทึกเวลาไม่สำเร็จ"));
  }, [elapsed, running, answers, save]);

  async function enter(event: React.FormEvent) {
    event.preventDefault(); setError("");
    const response = await fetch("/api/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    const data = await response.json() as { error?: string };
    if (!response.ok) { setError(data.error ?? "เข้าใช้ไม่ได้"); return; }
    setAuthed(true); setCode("");
  }
  async function openCourse(nextLearner: string, nextCourse: string) {
    const requestId = ++courseLoadRef.current;
    setRunning(false); setError(""); setCardNotice(""); setLearnerId(nextLearner); setCourseId(nextCourse); setProgress(null); setScreen("overview");
    let response: Response;
    let data: Progress & { error?: string };
    try {
      response = await fetch(`/api/progress?learner=${encodeURIComponent(nextLearner)}&course=${encodeURIComponent(nextCourse)}`, { cache: "no-store" });
      data = await response.json() as Progress & { error?: string };
    } catch {
      if (requestId === courseLoadRef.current) setError("โหลดผลเรียนไม่ได้");
      return;
    }
    if (requestId !== courseLoadRef.current) return;
    if (!response.ok) { setError(data.error ?? "โหลดผลเรียนไม่ได้"); return; }
    setProgress(data);
    setAnswers(Object.fromEntries((data.lesson?.questions ?? []).map((item) => [item.id, { ...emptyAnswer(), ...data.progress?.answers?.[item.id] }])));
    setElapsed(data.progress?.quizStarted ? data.progress.elapsedSeconds : 0);
    setQuizStarted(data.progress?.quizStarted ?? false);
    setMaxReached(data.progress?.maxReached ?? 0);
    setQuestionIndex(data.progress?.maxReached ?? 0);
    setResult(data.lastResult); setPlan(data.nextPlan);
    setReflectionNotes(Object.fromEntries((data.lastResult?.details ?? []).filter((item) => item.guessed).map((item) => [item.id, item.note ?? ""])));
    if (data.lastResult?.reflectionDone === false) setScreen("reflect");
  }
  function selectLearner(nextLearner: string | null) {
    courseLoadRef.current += 1;
    setLearnerId(nextLearner); setCourseId(null); setProgress(null); setScreen("home");
  }
  function showHome() { courseLoadRef.current += 1; pause(); setScreen("home"); setCourseId(null); }
  function showCards() { courseLoadRef.current += 1; pause(); setScreen("cards"); setCourseId(null); }
  function pause() {
    setRunning(false);
    if (quizStarted) save(answers, elapsed).catch((reason: Error) => setError(reason.message));
  }
  function patchAnswer(patch: Partial<Answer>, persist = true) {
    if (!question) return;
    const next = { ...answers, [question.id]: { ...currentAnswer, ...patch } };
    setAnswers(next);
    if (persist) save(next, elapsed).catch((reason: Error) => setError(reason.message));
  }
  function moveQuestion(nextIndex: number) {
    if (!lesson || nextIndex < 0 || nextIndex >= lesson.questions.length || nextIndex > maxReached + 1) return;
    const reached = Math.max(maxReached, nextIndex);
    setMaxReached(reached); setQuestionIndex(nextIndex); setAudioUnavailable(false);
    save(answers, elapsed, "save", true, reached).catch((reason: Error) => setError(reason.message));
  }
  function beginQuiz() {
    setQuizStarted(true); setRunning(true); setScreen("quiz");
    save(answers, elapsed, "save", true, maxReached).catch((reason: Error) => setError(reason.message));
  }
  async function finish() {
    setRunning(false); setSaving(true); setError("");
    try {
      const data = await save(answers, elapsed, "complete", true, maxReached);
      if (!data) return;
      setResult(data.result); setPlan(data.nextPlan);
      setReflectionNotes(Object.fromEntries(data.result.details.filter((item) => item.guessed).map((item) => [item.id, item.note ?? ""])));
      setScreen(data.result.reflectionDone === false ? "reflect" : "result");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "ส่งผลไม่สำเร็จ"); }
    finally { setSaving(false); }
  }
  async function finishReflection() {
    if (!learnerId || !courseId || !result?.day) return;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ learnerId, courseId, day: result.day, action: "reflect", notes: reflectionNotes }) });
      const data = await response.json() as { result: Result; nextPlan: Plan; error?: string };
      if (!response.ok) throw new Error(data.error ?? "บันทึกโน้ตไม่สำเร็จ");
      setResult(data.result); setPlan(data.nextPlan); setScreen("result");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "บันทึกโน้ตไม่สำเร็จ"); }
    finally { setSaving(false); }
  }
  function speak(text: string) {
    if (!("speechSynthesis" in window)) { setAudioUnavailable(true); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = courseId?.startsWith("hsk4") ? "zh-CN" : "en-US"; utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }
  async function exit() { courseLoadRef.current += 1; pause(); await fetch("/api/access", { method: "DELETE" }); setAuthed(false); setLearnerId(null); setCourseId(null); setProgress(null); setScreen("home"); }

  async function addWeakCards() {
    if (!learnerId || !courseId || !result?.day) return;
    const deckId = deckForCourse(courseId);
    if (!deckId) return;
    setSaving(true); setError(""); setCardNotice("");
    try {
      const response = await fetch("/api/flashcards", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "fromResult", learnerId, deckId, courseId, day: result.day }) });
      const data = await response.json() as { count?: number; error?: string };
      if (!response.ok) throw new Error(data.error ?? "สร้างการ์ดไม่สำเร็จ");
      setCardNotice(data.count ? `บันทึกข้อที่ผิดหรือเดาเป็นการ์ดแล้ว ${data.count} ใบ` : "ยังไม่มีข้อที่แปลงเป็นการ์ดข้อความได้ หรือเคยบันทึกไว้แล้ว");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "สร้างการ์ดไม่สำเร็จ"); }
    finally { setSaving(false); }
  }

  if (checking) return <div className="center-screen">กำลังเปิดพื้นที่เรียน...</div>;
  if (!authed) return <main className="access-page"><section className="access-art"><div className="brand-mark">ร</div><div><span className="eyebrow light">YOUR LEARNING SPACE</span><h1>เรียนต่อ<br />จากที่ค้างไว้</h1><p>บทเรียน ข้อสอบ เวลา และผลของวันนี้<br />อยู่ในที่เดียว พร้อมแผนสำหรับวันถัดไป</p></div><div className="art-ring ring-one" /><div className="art-ring ring-two" /></section><section className="access-form-wrap"><form className="access-form" onSubmit={enter}><span className="icon-box"><LockKeyhole size={22} /></span><span className="eyebrow">WELCOME BACK</span><h2>เข้าพื้นที่เรียน</h2><p>ใส่รหัสกลางที่ใช้กับลิงก์นี้ แล้วเลือกผู้เรียน</p><label htmlFor="code">รหัสเข้าใช้</label><input id="code" type="password" autoComplete="current-password" value={code} onChange={(event) => setCode(event.target.value)} placeholder="กรอกรหัส" required /><button className="primary-button" type="submit">เข้าเรียน</button>{error && <p className="error" role="alert">{error}</p>}</form></section></main>;

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="side-brand"><span className="brand-mark small">ร</span><strong>เรียนต่อ</strong></div>
      <p className="side-caption">พื้นที่เรียนของเรา</p>
      <nav aria-label="เมนูหลัก">
        <button className={`side-link ${screen === "home" ? "active" : ""}`} onClick={showHome}><BookOpen size={18} /> หน้าเรียน</button>
        <button className={`side-link ${screen === "cards" ? "active" : ""}`} disabled={!learnerId} onClick={showCards}><Layers3 size={18} /> การ์ดทบทวน</button>
      </nav>
      <div className="side-section">ผู้เรียน</div>
      {learners.map((person) => <button key={person.id} className={`side-link ${learnerId === person.id ? "learner-active" : ""}`} onClick={() => { pause(); selectLearner(person.id); }}><span className="avatar tiny">{person.initials}</span>{person.name}</button>)}
      <div className="side-bottom"><button className="plain-button" onClick={exit}>ออกจากพื้นที่เรียน</button></div>
    </aside>
    <div className="main-area"><header className="topbar"><div className="mobile-brand"><span className="brand-mark small">ร</span><strong>เรียนต่อ</strong></div><span>พื้นที่เรียนส่วนตัว</span><div className="topbar-actions">{learner && <span className="topbar-learner"><span className="avatar tiny">{learner.initials}</span>{learner.name}</span>}<button className="topbar-exit" onClick={exit} aria-label="ออกจากพื้นที่เรียน"><LogOut size={18} /></button></div></header><div className="content-area">{error && <p className="inline-error" role="alert">{error}</p>}

      {screen === "home" && <>
        <div className="section-heading home-title"><h1>{learner ? `เริ่มเรียนกันเลย ${learner.name}` : "เลือกผู้เรียน"}</h1><p>{learner ? "เลือกวิชาที่จะเรียน หรือทวนการ์ดสั้น ๆ ก่อนเริ่ม" : "ผลเรียนและการ์ดทบทวนจะแยกให้แต่ละคน"}</p></div>
        {!learner ? <div className="learner-grid">{learners.map((person) => <button key={person.id} className="learner-card" onClick={() => selectLearner(person.id)}><span className="avatar large">{person.initials}</span><span><strong>{person.name}</strong><small>{person.description}</small></span><span className="chevron">›</span></button>)}</div> : <>
          <button className="review-shortcut" onClick={() => { setScreen("cards"); setCourseId(null); }}><span className="review-shortcut-icon"><Layers3 size={24} /></span><span><strong>ทวนการ์ด</strong><small>จำทีละใบ แล้วให้ระบบนัดทวนครั้งต่อไป</small></span><span className="shortcut-action">เริ่มทวน</span></button>
          <div className="home-section-title"><h2>บทเรียนและข้อสอบ</h2><p>เลือกวิชาที่ต้องการทำต่อ</p></div>
          <div className="course-list">{courses.filter((item) => item.learnerId === learner.id && !("sample" in item && item.sample)).map((item) => <button key={item.id} className={`course-row ${item.accent}`} onClick={() => openCourse(learner.id, item.id)}><span className="course-row-icon"><BookOpen size={22} /></span><span><strong>{item.title}</strong><small>{item.description}</small></span><span className="course-row-action">เปิดวิชา</span></button>)}</div>
          <details className="sample-exams"><summary>ลองรูปแบบข้อสอบ <span>ชุดสาธิต</span></summary><div className="format-grid">{courses.filter((item) => item.learnerId === learner.id && "sample" in item && item.sample).map((item) => <button key={item.id} className="format-card" onClick={() => openCourse(learner.id, item.id)}><BookOpen size={21} /><span><strong>{item.title}</strong><small>{item.description}</small></span></button>)}</div></details>
          <button className="switch-learner" onClick={() => selectLearner(null)}>เปลี่ยนผู้เรียน</button>
        </>}
      </>}

      {screen === "cards" && learner && <Flashcards key={learner.id} learnerId={learner.id} learnerName={learner.name} onBack={showHome} />}

      {screen === "overview" && <><button className="back-button" onClick={showHome}><ChevronLeft size={17} /> เลือกวิชา</button><div className="section-heading compact"><span className="eyebrow">{learner?.name} / {course?.title}</span><h1>{lesson ? `Day ${progress?.currentDay}: ${lesson.title}` : "ทำครบชุดที่พร้อมแล้ว"}</h1><p>{lesson?.subtitle ?? "ผลเรียนถูกบันทึกแล้ว เมื่อมีบทเรียนชุดใหม่จะเริ่มต่อได้"}</p>{!lesson && progress?.lastResult && <button className="primary-button overview-result-button" onClick={() => { setResult(progress.lastResult); setScreen(progress.lastResult?.reflectionDone === false ? "reflect" : "result"); }}>ดูผลและเฉลยล่าสุด</button>}</div>{!progress ? <div className="loading-card">กำลังโหลดบทเรียน...</div> : <div className="overview-grid"><div>{plan && <div className="plan-callout"><Sparkles size={20} /><div><span className="eyebrow">จัดจากผลครั้งก่อน</span><strong>{plan.reason}</strong>{plan.focus.length > 0 && <p>เริ่มทวน: {plan.focus.join(" · ")}</p>}</div></div>}{lesson ? <div className="today-card"><div className="today-top"><div><span className="eyebrow">TODAY’S PATH</span><h2>ทำตามลำดับนี้</h2></div><span className="duration"><Clock3 size={16} /> {lesson.duration} นาที</span></div><div className="step-list">{[["เปิดเนื้อหา", "อ่านหรือฟังจากแพ็กที่เตรียมไว้"], ["เริ่มแบบทดสอบ", `${lesson.questions.length} ข้อ · ${lesson.quizMinutes} นาทีแนะนำ · เปิดทีละข้อ`], ["ตรวจและบันทึก", "ดูข้อผิด ข้อเดา เวลารายข้อ และโน้ต"], ["รับแผนวันถัดไป", "เว็บจัดจุดทวนจากผลจริง"]].map(([title, description], index) => <div className="step" key={title}><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{title}</strong><p>{description}</p></div></div>)}</div><button className="primary-button start-button" onClick={() => setScreen(quizStarted ? "quiz" : "learn")}>{quizStarted ? "กลับไปทำแบบทดสอบ" : "เริ่มเรียนวันนี้"}</button></div> : plan && <PlanCard plan={plan} />}</div><div className="side-column"><div className="mini-card"><span className="eyebrow">PROGRESS</span><strong>{progress.completedDays.length} วัน</strong><p>ที่ปิดรอบและบันทึกผลแล้ว</p></div>{progress.lastResult && <div className="mini-card"><span className="eyebrow">LAST RESULT</span><strong>{progress.lastResult.correct}/{progress.lastResult.autoTotal ?? progress.lastResult.total}</strong><p>ข้อที่ตรวจอัตโนมัติ · {time(progress.lastResult.elapsedSeconds)}</p><button className="text-button" onClick={() => { setResult(progress.lastResult); setScreen(progress.lastResult?.reflectionDone === false ? "reflect" : "result"); }}>ดูผลและเฉลย</button></div>}<div className="mini-card warm"><span className="eyebrow">SOURCE</span><p>เนื้อหาและแบบทดสอบต้นฉบับอยู่ใน Google Drive หรือแหล่งอ้างอิง</p>{lesson && <a href={lesson.sourceUrl} target="_blank" rel="noreferrer">เปิดแหล่งอ้างอิง</a>}</div></div></div>}</>}

      {screen === "learn" && lesson && <><button className="back-button" onClick={() => setScreen("overview")}><ChevronLeft size={17} /> ภาพรวมวันนี้</button><div className="lesson-header"><span className="eyebrow">{course?.title} · DAY {lesson.day}</span><h1>{lesson.title}</h1><p>{lesson.subtitle}</p></div><div className="lesson-tabs"><button className="selected">1. เนื้อหา</button><button onClick={() => setScreen("quiz")}>2. แบบทดสอบ <span>{answered}/{lesson.questions.length}</span></button></div><div className="study-panel"><div className="study-note"><BookOpen size={20} /><p>{lesson.intro}</p></div><div className="lesson-notes">{plan?.reviewNotes && plan.reviewNotes.length > 0 && <div className="review-notes"><span className="eyebrow">ทวนจากผลครั้งก่อน</span>{plan.reviewNotes.map((item, index) => <p key={index}><strong>{item.topic}:</strong> {item.note}</p>)}</div>}{lesson.notes.map((note, index) => <div className="lesson-note" key={index}><span>{String(index + 1).padStart(2, "0")}</span><p>{note}</p></div>)}</div><div className="study-actions"><a className="secondary-button" href={lesson.sourceUrl} target="_blank" rel="noreferrer"><FileText size={17} /> เปิดแหล่งอ้างอิง</a>{lesson.audioUrl && <a className="secondary-button" href={lesson.audioUrl} target="_blank" rel="noreferrer"><Headphones size={17} /> เปิดไฟล์เสียง</a>}<button className="primary-button" onClick={() => setScreen("quiz")}>ไปทำแบบทดสอบ</button></div></div></>}

      {screen === "quiz" && lesson && <><div className="lesson-toolbar"><button className="back-button" onClick={() => { pause(); setScreen("overview"); }}><ChevronLeft size={17} /> ภาพรวมวันนี้</button><div className="timer-control"><Timer size={18} /><strong>{time(elapsed)}</strong><span>/ {time(lesson.quizMinutes * 60)}</span>{quizStarted && <button onClick={running ? pause : () => setRunning(true)}>{running ? <><Pause size={15} /> พัก</> : <><Play size={15} /> ต่อ</>}</button>}</div></div><div className="lesson-header"><span className="eyebrow">{course?.title} · DAY {lesson.day}</span><h1>ทำแบบทดสอบ</h1><p>เปิดทีละข้อ · จับเวลารวมและรายข้อ · ทำเครื่องหมายข้อไม่มั่นใจไว้ก่อน</p></div>{!quizStarted ? <div className="exam-gate"><span className="eyebrow">READY TO START</span><h2>เริ่มจับเวลาเมื่อกดเริ่ม</h2><p>เวลาข้อสอบแนะนำ {lesson.quizMinutes} นาที เวลาจะไม่บังคับส่งเมื่อครบกำหนด จึงทำต่อได้หากต้องการ</p><div className="exam-parts">{[...new Set(lesson.questions.map(partOf))].map((part) => <div key={part}><strong>{part}</strong><span>{lesson.questions.filter((item) => partOf(item) === part).length} ข้อ</span></div>)}</div><button className="primary-button" onClick={beginQuiz}><Play size={17} /> เริ่มข้อสอบข้อที่ 1</button></div> : !running ? <div className="exam-gate paused"><span className="eyebrow">PAUSED</span><h2>พักการทำข้อสอบ</h2><p>เวลาหยุดแล้ว คำตอบและข้อที่ทำเครื่องหมายไว้ยังอยู่</p><button className="primary-button" onClick={() => setRunning(true)}><Play size={17} /> ทำต่อข้อ {questionIndex + 1}</button></div> : question && <div className="quiz-layout"><div className="quiz-card"><div className="quiz-meta"><span className="eyebrow">{partOf(question)} · ข้อ {questionIndex + 1} / {lesson.questions.length}</span><span className="topic-pill">{kindLabel[question.kind ?? "single"]} · {question.topic}</span></div><div className="question-timing"><span><Timer size={16} /> ข้อนี้ {time(currentAnswer.timeSeconds)} / {time(question.targetSeconds ?? 120)}</span>{question.section && <span className="section-timing">{question.section} {time(lesson.questions.filter((item) => item.section === question.section).reduce((sum, item) => sum + (answers[item.id]?.timeSeconds ?? 0), 0))} / {time((question.sectionMinutes ?? 0) * 60)}</span>}<span className={elapsed > lesson.quizMinutes * 60 ? "overtime" : ""}>รวม {time(elapsed)} / {time(lesson.quizMinutes * 60)}{elapsed > lesson.quizMinutes * 60 ? " · เกินเวลาแนะนำ" : ""}</span></div>{question.passage && <div className="passage">{question.passage}</div>}{question.imageUrl && question.kind !== "hotspot" && <img className="question-image" src={question.imageUrl} alt="ภาพประกอบคำถาม" />}{(question.kind === "listening" || question.audioText || question.audioUrl) && <div className="audio-prompt"><Headphones size={19} /><div><strong>ฟังโจทย์ก่อนตอบ</strong><p>เสียงตัวอย่างอ่านโดยเครื่องของคุณ{question.groupId ? " · เสียงชุดเดียวใช้ตอบหลายข้อ" : ""}</p></div>{question.audioUrl ? <audio controls preload="none" src={question.audioUrl} /> : question.audioText && <button className="secondary-button" onClick={() => speak(question.audioText!)}>▶ ฟังอีกครั้ง</button>}{audioUnavailable && question.audioText && <details open><summary>บทพูดเมื่อเสียงใช้ไม่ได้</summary><p>{question.audioText}</p></details>}{audioUnavailable && <p>เครื่องนี้เล่นเสียงอ่านอัตโนมัติไม่ได้ ใช้บทพูดด้านบนแทนได้</p>}</div>}<h2>{question.prompt}</h2><QuestionResponse question={question} answer={currentAnswer} onPatch={patchAnswer} onSave={() => save(answers, elapsed).catch((reason: Error) => setError(reason.message))} /><div className="reflection-box"><label className="guess-check"><input type="checkbox" checked={currentAnswer.guessed} onChange={() => patchAnswer({ guessed: !currentAnswer.guessed })} /> ข้อนี้ไม่มั่นใจ / เดา</label><small>ทำเครื่องหมายไว้ก่อน หลังส่งข้อสอบและหยุดเวลาแล้วค่อยกลับมาจดเหตุผล</small></div><div className="quiz-footer"><button className="secondary-button" disabled={questionIndex === 0} onClick={() => moveQuestion(questionIndex - 1)}>ข้อก่อนหน้า</button>{questionIndex < lesson.questions.length - 1 ? <button className="primary-button" onClick={() => moveQuestion(questionIndex + 1)}>เปิดข้อถัดไป</button> : <button className="primary-button" disabled={saving || answered === 0} onClick={finish}>{saving ? "กำลังบันทึก..." : "ส่งข้อสอบและทบทวนข้อที่ไม่มั่นใจ"}</button>}</div></div><aside className="quiz-side"><span className="eyebrow">YOUR PROGRESS</span><strong>{answered} / {lesson.questions.length}</strong><p>ข้อที่ตอบแล้ว · เปิดได้ทีละข้อ</p><div className="question-dots">{lesson.questions.map((item, index) => <button key={item.id} aria-label={`ไปข้อ ${index + 1}`} disabled={index > maxReached} className={`${index === questionIndex ? "current" : ""} ${isAnswered(item, answers[item.id]) ? "answered" : ""}`} onClick={() => moveQuestion(index)}>{index + 1}</button>)}</div><p>จุดสีเขียวคือข้อที่ตอบแล้ว ข้อเขียนจะรอตรวจตามเกณฑ์หลังส่ง</p></aside></div>}</>}

      {screen === "reflect" && result && <div className="post-exam">
        <span className="eyebrow">AFTER THE TEST</span>
        <h1>กลับมาดูข้อที่ไม่มั่นใจ</h1>
        <p>ส่งข้อสอบแล้ว ตัวจับเวลาหยุดที่ {time(result.elapsedSeconds)} ตอนนี้จดเหตุผลได้โดยไม่เสียเวลาทำข้อสอบ เฉลยจะแสดงในหน้าถัดไป</p>
        <div className="post-exam-list">{result.details.filter((item) => item.guessed).map((detail) => <section className="post-exam-card" key={detail.id}>
          <span className="eyebrow">ข้อ {result.details.findIndex((item) => item.id === detail.id) + 1} · {detail.topic}</span>
          <h2>{detail.prompt ?? detail.topic}</h2>
          <p>คำตอบที่เลือก: {answerSummary(detail)}</p>
          <label htmlFor={`note-${detail.id}`}>ตอนทำข้อนี้รู้อะไร คิดอย่างไร และติดตรงไหน?</label>
          <textarea id={`note-${detail.id}`} rows={4} maxLength={1500} value={reflectionNotes[detail.id] ?? ""} onChange={(event) => setReflectionNotes((current) => ({ ...current, [detail.id]: event.target.value }))} placeholder="เขียนสั้น ๆ ได้ เช่น รู้คำศัพท์นี้แต่ไม่แน่ใจเรื่องเวลา หรือไม่รู้ว่าจะเริ่มแก้โจทย์ตรงไหน" />
        </section>)}</div>
        <button className="primary-button" disabled={saving} onClick={finishReflection}>{saving ? "กำลังบันทึก..." : "บันทึกโน้ตและดูผล"}</button>
      </div>}

      {screen === "result" && result && <><div className="result-hero"><span className="result-icon"><Check size={27} /></span><span className="eyebrow">SESSION COMPLETE</span><h1>บันทึกผลแล้ว</h1><p>ตรวจอัตโนมัติถูก {result.correct} จาก {result.autoTotal ?? result.total} ข้อ · ใช้เวลา {time(result.elapsedSeconds)}</p><div className="result-stats"><span><strong>{result.correct}</strong> ถูก</span><span><strong>{result.details.filter((item) => item.correct === false && !item.skipped).length}</strong> ผิด</span><span><strong>{result.pendingReview ?? 0}</strong> ข้อเขียนรอตรวจ</span><span><strong>{result.guessed}</strong> ไม่มั่นใจ</span><span><strong>{result.skipped}</strong> ข้าม</span></div><SectionScores details={result.details} /></div>{result.details.some((detail) => detail.correct === false || detail.guessed) && <div className="result-card-action"><div><strong>ทวนข้อที่ผิดหรือเดาต่อ</strong><p>บันทึกเป็นการ์ดเพื่อกลับมาจำซ้ำในวันถัดไป</p>{cardNotice && <small role="status">{cardNotice}</small>}</div><button className="secondary-button" disabled={saving} onClick={addWeakCards}><Layers3 size={17} /> {saving ? "กำลังบันทึก..." : "เพิ่มเป็นการ์ด"}</button></div>}{plan && <PlanCard plan={plan} />}<div className="review-list"><h2>ทบทวนทีละข้อ</h2>{result.details.map((detail, index) => <div className={`review-item ${detail.correct === true ? "right" : "wrong"}`} key={detail.id}><div className="review-head"><span>{detail.correct === true ? <Check size={16} /> : <RotateCcw size={16} />}</span><strong>ข้อ {index + 1} · {detail.topic}</strong><em>{detail.skipped ? "ข้าม" : detail.correct === null ? "ตรวจคำตอบเอง" : detail.correct ? "ถูก" : "ผิด"}{detail.guessed ? " · ไม่มั่นใจ" : ""}</em></div><p>ใช้เวลา {time(detail.timeSeconds ?? 0)}{detail.note ? ` · โน้ต: ${detail.note}` : ""}</p>{["written", "paper", "checklist"].includes(detail.kind ?? "") ? <><p>คำตอบของคุณ: {answerSummary(detail)}</p>{detail.rubric && <div className="rubric"><strong>เกณฑ์ตรวจทาน</strong><ul>{detail.rubric.map((item) => <li key={item}>{item}</li>)}</ul></div>}</> : <p>คำตอบที่ถูก: {correctSummary(detail)}</p>}<small>{detail.explanation}</small>{detail.kind === "paper" && learnerId && courseId && result.day && <PaperAttachment learnerId={learnerId} courseId={courseId} day={result.day} questionId={detail.id} initialAttached={Boolean(detail.hasAttachment)} />}</div>)}</div><button className="primary-button result-button" onClick={() => courseId && learnerId && openCourse(learnerId, courseId)}>กลับไปหน้าเรียน</button></>}
    </div></div>
    <nav className="mobile-nav" aria-label="เมนูหลักบนมือถือ">
      <button className={screen === "home" ? "active" : ""} onClick={showHome}><BookOpen size={20} /><span>หน้าเรียน</span></button>
      <button className={screen === "cards" ? "active" : ""} disabled={!learnerId} onClick={showCards}><Layers3 size={20} /><span>การ์ด</span></button>
      <button onClick={() => { pause(); selectLearner(null); }}><span className="avatar tiny">{learner?.initials ?? "?"}</span><span>ผู้เรียน</span></button>
    </nav>
  </main>;
}

function PlanCard({ plan }: { plan: Plan }) {
  return <div className="next-plan"><div className="next-plan-head"><span className="plan-icon"><Sparkles size={20} /></span><div><span className="eyebrow">AUTO PLAN · DAY {plan.day}</span><h2>พรุ่งนี้: {plan.title}</h2><p>{plan.reason}</p></div></div><div className="step-list">{plan.steps.map((step, index) => <div className="step" key={step.title}><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{step.title} <small>{step.minutes} นาที</small></strong><p>{step.description}</p>{step.sourceUrl && <a href={step.sourceUrl} target="_blank" rel="noreferrer">เปิดสื่อ</a>}</div></div>)}</div></div>;
}
