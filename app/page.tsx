"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, ChevronLeft, Download, FileText, Headphones, LockKeyhole, LogOut, Pause, Play, RotateCcw, Sparkles, Timer } from "lucide-react";
import { courses, learners } from "@/lib/catalog";
import { QuestionResponse } from "@/app/QuestionResponse";
import { QuestionContext } from "@/app/QuestionContext";
import { ManualReview } from "@/app/ManualReview";
import { PaperAttachment } from "@/app/PaperAttachment";
import { ModuleOverview, type RoadmapDay } from "@/app/ModuleOverview";
import { ModuleDashboard } from "@/app/ModuleDashboard";
import { Dp900DayOne } from "@/app/Dp900DayOne";
import { ankiRows, ankiTsv } from "@/lib/anki-export";
import { topicResults } from "@/lib/result-insights";
import { emptyAnswer, isAnswered, type Answer, type Question } from "@/lib/assessment";
import type { Hsk4PretestGate } from "@/lib/hsk4-pretest";

type PublicQuestion = Omit<Question, "answer" | "answers" | "answerText" | "explanation" | "rubric">;
type Lesson = { day: number; title: string; subtitle: string; duration: number; quizMinutes: number; sourceUrl: string; audioUrl?: string; intro: string; notes: string[]; questions: PublicQuestion[] };
type Detail = { id: string; passage?: string; passages?: Question["passages"]; caseStudy?: Question["caseStudy"]; screen?: Question["screen"]; audioText?: string; imageUrl?: string; audioUrl?: string; answerText?: string[]; items?: string[]; regions?: Question["regions"]; section?: string; hasAttachment?: boolean; prompt?: string; topic: string; kind?: string; part?: string; selected: number | null; selectedMany?: number[]; text?: string; answer?: number; answers?: number[]; correct: boolean | null; skipped: boolean; guessed: boolean; note?: string; manualFeedback?: string; reviewedAt?: string | null; timeSeconds?: number; explanation: string; options: string[]; rubric?: string[] };
type Result = { day?: number; answered: number; correct: number; autoTotal?: number; pendingReview?: number; total: number; guessed: number; skipped: number; elapsedSeconds: number; focus: string[]; reflectionDone?: boolean; details: Detail[] };
type Plan = { day: number; title: string; focus: string[]; reviewNotes?: { topic: string; note: string }[]; reason: string; ready: boolean; steps: { title: string; minutes: number; description: string; sourceUrl?: string }[] };
type Progress = { currentDay: number | null; lesson: Lesson | null; progress: { answers: Record<string, Answer>; elapsedSeconds: number; quizStarted: boolean; maxReached: number } | null; lastResult: Result | null; nextPlan: Plan | null; completedDays: number[]; roadmap: RoadmapDay[]; startedOn: string | null };
type Screen = "home" | "overview" | "learn" | "quiz" | "reflect" | "result";
const time = (seconds: number) => `${Math.floor(Math.max(0, seconds) / 60).toString().padStart(2, "0")}:${(Math.max(0, seconds) % 60).toString().padStart(2, "0")}`;
const partOf = (question: PublicQuestion) => question.part ?? (question.kind === "reading" ? "อ่าน" : "ข้อกา");
const kindLabel: Record<string, string> = { single: "เลือกคำตอบ", multiple: "เลือกหลายข้อ", reading: "อ่าน", listening: "ฟัง", written: "เขียน", fill: "เติมคำ", order: "จัดลำดับ", match: "จับคู่", hotspot: "คลิกภาพ", screen: "หน้าจอโต้ตอบ", checklist: "รายการฝึก", paper: "เขียนบนกระดาษ" };

function answerSummary(detail: Detail) {
  if (detail.kind === "paper") return detail.text === "paper" ? "เขียนบนกระดาษแล้ว" : "ไม่ได้ตอบ";
  if (detail.kind === "written" || detail.kind === "fill") return detail.text || "ไม่ได้ตอบ";
  if (detail.kind === "order") return detail.selectedMany?.map((index) => detail.options[index]).join(" → ") || "ไม่ได้ตอบ";
  if (detail.kind === "match") return detail.items?.map((item, index) => `${item} → ${detail.options[detail.selectedMany?.[index] ?? -1] ?? "—"}`).join(" · ") || "ไม่ได้ตอบ";
  if (detail.kind === "screen") return detail.screen?.fields.map((field, index) => `${field.label}: ${field.options[detail.selectedMany?.[index] ?? -1] ?? "—"}`).join(" · ") || "ไม่ได้ตอบ";
  if (detail.kind === "hotspot") return detail.regions?.[detail.selected ?? -1]?.label ?? "ไม่ได้ตอบ";
  if (detail.selectedMany?.length) return detail.selectedMany.filter((index) => index >= 0).map((index) => detail.options[index]).join(" · ");
  return detail.selected !== null ? detail.options[detail.selected] ?? "ไม่ได้ตอบ" : "ไม่ได้ตอบ";
}
function correctSummary(detail: Detail) {
  if (detail.kind === "fill") return detail.answerText?.join(" / ") || "—";
  if (detail.kind === "order") return detail.answers?.map((index) => detail.options[index]).join(" → ") || "—";
  if (detail.kind === "match") return detail.items?.map((item, index) => `${item} → ${detail.options[detail.answers?.[index] ?? -1] ?? "—"}`).join(" · ") || "—";
  if (detail.kind === "screen") return detail.screen?.fields.map((field, index) => `${field.label}: ${field.options[detail.answers?.[index] ?? -1] ?? "—"}`).join(" · ") || "—";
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

function TopicSummary({ details }: { details: Detail[] }) {
  const rows = topicResults(details);
  return <section className="topic-summary" aria-labelledby="topic-summary-title"><div className="topic-summary-head"><h2 id="topic-summary-title">ผลแยกตามหัวข้อ</h2><p>ดูว่าควรทวนเรื่องใดก่อน แผนครั้งถัดไปใช้ข้อที่ผิด ข้าม หรือไม่มั่นใจเป็นหลัก</p></div><div className="topic-summary-list">{rows.map((row) => <div className="topic-summary-row" key={row.topic}><strong>{row.topic}</strong><span>{row.graded ? `ถูก ${row.correct}/${row.graded} ข้อ` : "รอตรวจคำตอบ"}{row.uncertain ? ` · ไม่มั่นใจ ${row.uncertain}` : ""}{row.skipped ? ` · ข้าม ${row.skipped}` : ""}{row.pending ? ` · รอตรวจ ${row.pending}` : ""}</span><small>ใช้เวลา {time(row.seconds)}</small></div>)}</div></section>;
}

export default function Home() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [learnerId, setLearnerId] = useState<string | null>(null);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [pretest, setPretest] = useState<Hsk4PretestGate | null>(null);
  const [startingPretest, setStartingPretest] = useState(false);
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
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const courseLoadRef = useRef(0);
  const learner = learners.find((item) => item.id === learnerId);
  const course = courses.find((item) => item.id === courseId);
  const lesson = progress?.lesson ?? null;
  const question = lesson?.questions[questionIndex];
  const currentAnswer = question ? { ...emptyAnswer(), ...answers[question.id] } : emptyAnswer();
  const answered = lesson?.questions.filter((item) => isAnswered(item, answers[item.id])).length ?? 0;

  useEffect(() => {
    fetch("/api/access", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ authenticated?: boolean; learnerId?: string | null }>)
      .then((data) => {
        setAuthed(Boolean(data.authenticated));
        setLearnerId(data.authenticated ? data.learnerId ?? null : null);
        if (data.authenticated && data.learnerId) openRequestedModule(data.learnerId);
      })
      .catch(() => setError("เชื่อมต่อเว็บไม่ได้"))
      .finally(() => setChecking(false));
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
    const data = await response.json() as { error?: string; learnerId?: string };
    if (!response.ok) { setError(data.error ?? "เข้าใช้ไม่ได้"); return; }
    setAuthed(true); setLearnerId(data.learnerId ?? null); setCode("");
    if (data.learnerId) openRequestedModule(data.learnerId);
  }
  function openRequestedModule(nextLearner: string) {
    if (nextLearner === "sister" && new URLSearchParams(window.location.search).get("course") === "hsk4") {
      void openCourse(nextLearner, "hsk4");
    }
  }
  async function openPretest(examId: string) {
    const requestId = courseLoadRef.current;
    setStartingPretest(true);
    setError("");
    try {
      const response = await fetch("/api/exams/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", examId }),
      });
      const data = await response.json() as { attempt?: { id: string }; error?: string };
      if (!response.ok || !data.attempt) throw new Error(data.error ?? "เปิดแบบประเมินไม่ได้");
      if (requestId === courseLoadRef.current) window.location.assign(`/exams?attempt=${encodeURIComponent(data.attempt.id)}`);
    } catch (reason) {
      if (requestId === courseLoadRef.current) setError(reason instanceof Error ? reason.message : "เปิดแบบประเมินไม่ได้");
    } finally {
      if (requestId === courseLoadRef.current) setStartingPretest(false);
    }
  }
  async function openCourse(nextLearner: string, nextCourse: string) {
    const requestId = ++courseLoadRef.current;
    setRunning(false); setError(""); setLearnerId(nextLearner); setCourseId(nextCourse); setProgress(null); setPretest(null); setStartingPretest(false); setScreen("overview");
    let response: Response;
    let data: Progress & { error?: string };
    try {
      const started = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ learnerId: nextLearner, courseId: nextCourse, action: "startModule" }) });
      if (!started.ok) {
        const blocked = await started.json() as { pretest?: Hsk4PretestGate; error?: string };
        if (requestId !== courseLoadRef.current) return;
        if (blocked.pretest) {
          setPretest(blocked.pretest);
          return;
        }
        throw new Error(blocked.error ?? "เริ่มแผนการเรียนไม่ได้");
      }
      response = await fetch(`/api/progress?learner=${encodeURIComponent(nextLearner)}&course=${encodeURIComponent(nextCourse)}`, { cache: "no-store" });
      data = await response.json() as Progress & { error?: string };
    } catch (reason) {
      if (requestId === courseLoadRef.current) setError(reason instanceof Error ? reason.message : "โหลดผลเรียนไม่ได้");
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
  function showHome() { courseLoadRef.current += 1; pause(); setScreen("home"); setCourseId(null); }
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
  async function reviewManual(questionId: string, verdict: "met" | "needs_practice", feedback: string) {
    if (!learnerId || !courseId || !result?.day) throw new Error("ไม่พบผลข้อสอบ");
    const response = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ learnerId, courseId, day: result.day, action: "review", questionId, verdict, feedback }) });
    const data = await response.json() as { result?: Result; nextPlan?: Plan; error?: string };
    if (!response.ok || !data.result || !data.nextPlan) throw new Error(data.error ?? "บันทึกผลตรวจไม่ได้");
    setResult(data.result); setPlan(data.nextPlan);
  }
  function speak(text: string) {
    if (!("speechSynthesis" in window)) { setAudioUnavailable(true); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = courseId?.startsWith("hsk4") ? "zh-CN" : "en-US"; utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }
  async function exit() { courseLoadRef.current += 1; pause(); await fetch("/api/access", { method: "DELETE" }); setAuthed(false); setLearnerId(null); setCourseId(null); setProgress(null); setScreen("home"); }

  function downloadAnki() {
    if (!result?.day || !courseId) return;
    const rows = ankiRows(result.details);
    if (!rows.length) { setError("รอบนี้ยังไม่มีข้อข้อความที่ผิดหรือไม่มั่นใจสำหรับส่งออก"); return; }
    const blob = new Blob([ankiTsv(result.details)], { type: "text/tab-separated-values;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${courseId}-day-${result.day}-anki.tsv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (checking) return <div className="center-screen">กำลังเปิดพื้นที่เรียน...</div>;
  if (!authed) return <main className="access-page"><section className="access-art"><div className="brand-mark">L</div><div><span className="eyebrow light">LEARNING MODULE</span><h1>เรียนเป็นขั้น<br />ทวนให้แม่น</h1><p>เปิดแบบทดสอบ ดูผล และวางแผนบทถัดไป<br />ได้ในที่เดียว</p></div><div className="art-ring ring-one" /><div className="art-ring ring-two" /></section><section className="access-form-wrap"><form className="access-form" onSubmit={enter}><span className="icon-box"><LockKeyhole size={22} /></span><span className="eyebrow">WELCOME BACK</span><h2>เข้าพื้นที่เรียน</h2><p>ใส่รหัสผ่านของเว็บนี้เพื่อเข้าเรียน</p><label htmlFor="code">รหัสผ่าน</label><input id="code" type="password" autoComplete="current-password" value={code} onChange={(event) => setCode(event.target.value)} placeholder="กรอกรหัสผ่าน" required /><button className="primary-button" type="submit">เข้าเรียน</button>{error && <p className="error" role="alert">{error}</p>}<Link className="access-help-link" href="/guide">อ่านคู่มือการใช้งาน</Link></form></section></main>;

  if (!learner) return <main className="center-screen">เว็บนี้ยังไม่ได้กำหนดผู้เรียน</main>;

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="side-brand"><span className="brand-mark small">L</span><strong>Learning Module</strong></div>
      <p className="side-caption">{learner.name} · โมดูลการเรียน</p>
      <nav aria-label="เมนูหลัก">
        <button className="side-link active" onClick={showHome}><BookOpen size={18} /> โมดูล</button>
        <Link className="side-link" href="/exams"><FileText size={18} /> แบบทดสอบของฉัน</Link>
      </nav>
      <div className="side-section">ผู้เรียน</div>
      <div className="side-link learner-active"><span className="avatar tiny">{learner.initials}</span>{learner.name}</div>
      <div className="side-bottom"><button className="plain-button" onClick={exit}>ออกจากพื้นที่เรียน</button></div>
    </aside>
    <div className="main-area"><header className="topbar"><div className="mobile-brand"><span className="brand-mark small">L</span><strong>Learning Module</strong></div><span>แบบทดสอบ · ผลวิเคราะห์ · แผนเรียน</span><div className="topbar-actions"><span className="topbar-learner"><span className="avatar tiny">{learner.initials}</span>{learner.name}</span><button className="topbar-exit" onClick={exit} aria-label="ออกจากพื้นที่เรียน"><LogOut size={18} /></button></div></header><div className="content-area">{error && <p className="inline-error" role="alert">{error}</p>}

      {screen === "home" && <ModuleDashboard learnerId={learner.id} learnerName={learner.name} onOpenCourse={(id) => openCourse(learner.id, id)} />}

      {screen === "overview" && course && pretest && (
        <div className="module-page">
          <button className="back-button" onClick={showHome}><ChevronLeft size={17} /> ทุกโมดูล</button>
          <section className="module-hero" aria-labelledby="pretest-title">
            <span className="eyebrow">{course.title}</span>
            <h1 id="pretest-title">แบบประเมินก่อนเรียน HSK 4</h1>
            <p>ตอบและส่งให้ครบ {pretest.questionCount} ข้อเพื่อเปิดบทเรียนรายวัน คะแนนใช้บอกหัวข้อที่ควรทวน</p>
            <div className="module-summary">
              <span><FileText size={17} /> {pretest.questionCount} ข้อ</span>
              <span>ไม่จับเวลา</span>
            </div>
            {pretest.examId ? (
              <button className="primary-button" onClick={() => pretest.examId && openPretest(pretest.examId)} disabled={startingPretest}>
                <Play size={17} /> {startingPretest ? "กำลังเปิดแบบประเมิน..." : "เปิดแบบประเมินก่อนเรียน"}
              </button>
            ) : <p>แบบประเมินยังเปิดไม่ได้ ลองรีเฟรชหน้าอีกครั้ง</p>}
          </section>
        </div>
      )}
      {screen === "overview" && course && !pretest && !progress && !error && <div className="loading-card">กำลังเปิดโมดูล...</div>}
      {screen === "overview" && course && !pretest && progress && <ModuleOverview courseId={course.id} learnerId={learner.id} title={course.title} description={course.description} learnerName={learner.name} progress={progress} planReason={plan?.reason} quizStarted={quizStarted} onBack={showHome} onOpenLesson={() => setScreen("learn")} onResumeQuiz={() => setScreen("quiz")} onOpenResult={() => { if (progress?.lastResult) { setResult(progress.lastResult); setScreen(progress.lastResult.reflectionDone === false ? "reflect" : "result"); } }} />}
      {screen === "learn" && lesson && courseId === "dp900" && lesson.day === 1 && <Dp900DayOne lesson={lesson} answered={answered} onBack={() => setScreen("overview")} onQuiz={() => setScreen("quiz")} />}
      {screen === "learn" && lesson && !(courseId === "dp900" && lesson.day === 1) && <><button className="back-button" onClick={() => setScreen("overview")}><ChevronLeft size={17} /> ภาพรวมวันนี้</button><div className="lesson-header"><span className="eyebrow">{course?.title} · DAY {lesson.day}</span><h1>{lesson.title}</h1><p>{lesson.subtitle}</p></div><div className="lesson-tabs"><button className="selected">1. เนื้อหา</button><button onClick={() => setScreen("quiz")}>2. แบบทดสอบ <span>{answered}/{lesson.questions.length}</span></button></div><div className="study-panel"><div className="study-note"><BookOpen size={20} /><p>{lesson.intro}</p></div><div className="lesson-notes">{plan?.reviewNotes && plan.reviewNotes.length > 0 && <div className="review-notes"><span className="eyebrow">ทวนจากผลครั้งก่อน</span>{plan.reviewNotes.map((item, index) => <p key={index}><strong>{item.topic}:</strong> {item.note}</p>)}</div>}{lesson.notes.map((note, index) => <div className="lesson-note" key={index}><span>{String(index + 1).padStart(2, "0")}</span><p>{note}</p></div>)}</div><div className="study-actions"><a className="secondary-button" href={lesson.sourceUrl} target="_blank" rel="noreferrer"><FileText size={17} /> เปิดแหล่งอ้างอิง</a>{lesson.audioUrl && <a className="secondary-button" href={lesson.audioUrl} target="_blank" rel="noreferrer"><Headphones size={17} /> เปิดไฟล์เสียง</a>}<button className="primary-button" onClick={() => setScreen("quiz")}>ไปทำแบบทดสอบ</button></div></div></>}

      {screen === "quiz" && lesson && <><div className="lesson-toolbar"><button className="back-button" onClick={() => { pause(); setScreen("overview"); }}><ChevronLeft size={17} /> ภาพรวมวันนี้</button><div className="timer-control"><Timer size={18} /><strong>{time(elapsed)}</strong><span>/ {time(lesson.quizMinutes * 60)}</span>{quizStarted && <button onClick={running ? pause : () => setRunning(true)}>{running ? <><Pause size={15} /> พัก</> : <><Play size={15} /> ต่อ</>}</button>}</div></div><div className="lesson-header"><span className="eyebrow">{course?.title} · DAY {lesson.day}</span><h1>ทำแบบทดสอบ</h1><p>เปิดทีละข้อ · จับเวลารวมและรายข้อ · ทำเครื่องหมายข้อไม่มั่นใจไว้ก่อน</p></div>{!quizStarted ? <div className="exam-gate"><span className="eyebrow">READY TO START</span><h2>เริ่มจับเวลาเมื่อกดเริ่ม</h2><p>เวลาข้อสอบแนะนำ {lesson.quizMinutes} นาที เวลาจะไม่บังคับส่งเมื่อครบกำหนด จึงทำต่อได้หากต้องการ</p><div className="exam-parts">{[...new Set(lesson.questions.map(partOf))].map((part) => <div key={part}><strong>{part}</strong><span>{lesson.questions.filter((item) => partOf(item) === part).length} ข้อ</span></div>)}</div><button className="primary-button" onClick={beginQuiz}><Play size={17} /> เริ่มข้อสอบข้อที่ 1</button></div> : !running ? <div className="exam-gate paused"><span className="eyebrow">PAUSED</span><h2>พักการทำข้อสอบ</h2><p>เวลาหยุดแล้ว คำตอบและข้อที่ทำเครื่องหมายไว้ยังอยู่</p><button className="primary-button" onClick={() => setRunning(true)}><Play size={17} /> ทำต่อข้อ {questionIndex + 1}</button></div> : question && <div className="quiz-layout"><div className="quiz-card"><div className="quiz-meta"><span className="eyebrow">{partOf(question)} · ข้อ {questionIndex + 1} / {lesson.questions.length}</span><span className="topic-pill">{kindLabel[question.kind ?? "single"]} · {question.topic}</span></div><div className="question-timing"><span><Timer size={16} /> ข้อนี้ {time(currentAnswer.timeSeconds)} / {time(question.targetSeconds ?? 120)}</span>{question.section && <span className="section-timing">{question.section} {time(lesson.questions.filter((item) => item.section === question.section).reduce((sum, item) => sum + (answers[item.id]?.timeSeconds ?? 0), 0))} / {time((question.sectionMinutes ?? 0) * 60)}</span>}<span className={elapsed > lesson.quizMinutes * 60 ? "overtime" : ""}>รวม {time(elapsed)} / {time(lesson.quizMinutes * 60)}{elapsed > lesson.quizMinutes * 60 ? " · เกินเวลาแนะนำ" : ""}</span></div><QuestionContext question={question} />{question.passage && <div className="passage">{question.passage}</div>}{question.imageUrl && question.kind !== "hotspot" && <img className="question-image" src={question.imageUrl} alt="ภาพประกอบคำถาม" />}{(question.kind === "listening" || question.audioText || question.audioUrl) && <div className="audio-prompt"><Headphones size={19} /><div><strong>ฟังโจทย์ก่อนตอบ</strong><p>เสียงตัวอย่างอ่านโดยเครื่องของคุณ{question.groupId ? " · เสียงชุดเดียวใช้ตอบหลายข้อ" : ""}</p></div>{question.audioUrl ? <audio controls preload="none" src={question.audioUrl} /> : question.audioText && <button className="secondary-button" onClick={() => speak(question.audioText!)}>▶ ฟังอีกครั้ง</button>}{audioUnavailable && question.audioText && <details open><summary>บทพูดเมื่อเสียงใช้ไม่ได้</summary><p>{question.audioText}</p></details>}{audioUnavailable && <p>เครื่องนี้เล่นเสียงอ่านอัตโนมัติไม่ได้ ใช้บทพูดด้านบนแทนได้</p>}</div>}<h2>{question.prompt}</h2><QuestionResponse question={question} answer={currentAnswer} onPatch={patchAnswer} onSave={() => save(answers, elapsed).catch((reason: Error) => setError(reason.message))} /><div className="reflection-box"><label className="guess-check"><input type="checkbox" checked={currentAnswer.guessed} onChange={() => patchAnswer({ guessed: !currentAnswer.guessed })} /> ข้อนี้ไม่มั่นใจ / เดา</label><small>ทำเครื่องหมายไว้ก่อน หลังส่งข้อสอบและหยุดเวลาแล้วค่อยกลับมาจดเหตุผล</small></div><div className="quiz-footer"><button className="secondary-button" disabled={questionIndex === 0} onClick={() => moveQuestion(questionIndex - 1)}>ข้อก่อนหน้า</button>{questionIndex < lesson.questions.length - 1 ? <button className="primary-button" onClick={() => moveQuestion(questionIndex + 1)}>เปิดข้อถัดไป</button> : <button className="primary-button" disabled={saving || answered === 0} onClick={finish}>{saving ? "กำลังบันทึก..." : "ส่งข้อสอบและทบทวนข้อที่ไม่มั่นใจ"}</button>}</div></div><aside className="quiz-side"><span className="eyebrow">YOUR PROGRESS</span><strong>{answered} / {lesson.questions.length}</strong><p>ข้อที่ตอบแล้ว · เปิดได้ทีละข้อ</p><div className="question-dots">{lesson.questions.map((item, index) => <button key={item.id} aria-label={`ไปข้อ ${index + 1}`} disabled={index > maxReached} className={`${index === questionIndex ? "current" : ""} ${isAnswered(item, answers[item.id]) ? "answered" : ""}`} onClick={() => moveQuestion(index)}>{index + 1}</button>)}</div><p>จุดสีเขียวคือข้อที่ตอบแล้ว ข้อเขียนจะรอตรวจตามเกณฑ์หลังส่ง</p></aside></div>}</>}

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

      {screen === "result" && result && <><div className="result-hero"><span className="result-icon"><Check size={27} /></span><span className="eyebrow">SESSION COMPLETE</span><h1>บันทึกผลแล้ว</h1><p>ตรวจอัตโนมัติถูก {result.correct} จาก {result.autoTotal ?? result.total} ข้อ · ใช้เวลา {time(result.elapsedSeconds)}</p><div className="result-stats"><span><strong>{result.correct}</strong> ถูก</span><span><strong>{result.details.filter((item) => item.correct === false && !item.skipped).length}</strong> ผิด</span><span><strong>{result.pendingReview ?? 0}</strong> รอตรวจด้วยคน</span><span><strong>{result.guessed}</strong> ไม่มั่นใจ</span><span><strong>{result.skipped}</strong> ข้าม</span></div><SectionScores details={result.details} /></div><TopicSummary details={result.details} />{ankiRows(result.details).length > 0 && <div className="result-card-action"><div><strong>ส่งข้อที่พลาดไปทวนใน Anki</strong><p>ดาวน์โหลดคำถามและเหตุผล {ankiRows(result.details).length} ใบเป็นไฟล์ TSV แล้วเปิดไฟล์ด้วยแอป Anki</p></div><button className="secondary-button" onClick={downloadAnki}><Download size={17} /> ดาวน์โหลดสำหรับ Anki</button></div>}{plan && <PlanCard plan={plan} />}<div className="review-list"><h2>ทบทวนทีละข้อ</h2>{result.details.map((detail, index) => <div className={`review-item ${detail.correct === true ? "right" : "wrong"}`} key={detail.id}><div className="review-head"><span>{detail.correct === true ? <Check size={16} /> : <RotateCcw size={16} />}</span><strong>ข้อ {index + 1} · {detail.topic}</strong><em>{detail.skipped ? "ข้าม" : detail.correct === null ? "ตรวจคำตอบเอง" : detail.correct ? "ถูก" : "ผิด"}{detail.guessed ? " · ไม่มั่นใจ" : ""}</em></div><QuestionContext question={detail} /><p>ใช้เวลา {time(detail.timeSeconds ?? 0)}{detail.note ? ` · โน้ต: ${detail.note}` : ""}</p>{["written", "paper", "checklist"].includes(detail.kind ?? "") ? <><p>คำตอบของคุณ: {answerSummary(detail)}</p>{detail.rubric && <div className="rubric"><strong>เกณฑ์ตรวจทาน</strong><ul>{detail.rubric.map((item) => <li key={item}>{item}</li>)}</ul></div>}</> : <p>คำตอบที่ถูก: {correctSummary(detail)}</p>}<small>{detail.explanation}</small>{detail.kind === "paper" && learnerId && courseId && result.day && <PaperAttachment learnerId={learnerId} courseId={courseId} day={result.day} questionId={detail.id} initialAttached={Boolean(detail.hasAttachment)} />}{["written", "paper", "checklist"].includes(detail.kind ?? "") && !detail.skipped && <ManualReview questionId={detail.id} feedback={detail.manualFeedback} verdict={detail.correct} onReview={reviewManual} />}</div>)}</div><button className="primary-button result-button" onClick={() => courseId && learnerId && openCourse(learnerId, courseId)}>กลับไปหน้าเรียน</button></>}
    </div></div>
    <nav className="mobile-nav assessment-nav" aria-label="เมนูหลักบนมือถือ">
      <button className="active" onClick={showHome}><BookOpen size={20} /><span>โมดูล</span></button>
      <button onClick={exit}><LogOut size={20} /><span>ออกจากระบบ</span></button>
    </nav>
  </main>;
}

function PlanCard({ plan }: { plan: Plan }) {
  return <div className="next-plan"><div className="next-plan-head"><span className="plan-icon"><Sparkles size={20} /></span><div><span className="eyebrow">AUTO PLAN · DAY {plan.day}</span><h2>แผนถัดไป: {plan.title}</h2><p>{plan.reason}</p></div></div><div className="step-list">{plan.steps.map((step, index) => <div className="step" key={step.title}><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{step.title} <small>{step.minutes} นาที</small></strong><p>{step.description}</p>{step.sourceUrl && <a href={step.sourceUrl} target="_blank" rel="noreferrer">เปิดสื่อ</a>}</div></div>)}</div></div>;
}
