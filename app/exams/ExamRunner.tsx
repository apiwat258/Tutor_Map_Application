"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, Timer } from "lucide-react";
import { QuestionResponse } from "@/app/QuestionResponse";
import { QuestionContext } from "@/app/QuestionContext";
import { ListeningAudio } from "@/app/ListeningAudio";
import { ManualReview } from "@/app/ManualReview";
import { emptyAnswer, isAnswered, type Answer } from "@/lib/assessment";
import { publicExam, summarizeExam, type CustomExam } from "@/lib/custom-exams";
import { questionKindLabel } from "./QuestionEditor";
import { AnswerPhoto } from "./AnswerPhoto";
import { HskStudyRecommendations } from "./HskStudyRecommendations";

type PublicExam = ReturnType<typeof publicExam>;
type Result = ReturnType<typeof summarizeExam>["result"];
export type AttemptView = { id: string; examId: string; learnerId: string; pretest?: boolean; revision: number; exam: PublicExam | CustomExam; answers: Record<string, Answer> | null; elapsedSeconds: number; questionIndex: number; status: string; result: Result | null; createdAt: string; completedAt: string | null; serverNow?: number };
const time = (seconds: number) => `${Math.floor(Math.max(0, seconds) / 60).toString().padStart(2, "0")}:${(Math.max(0, seconds) % 60).toString().padStart(2, "0")}`;
const manual = (kind?: string) => ["written", "paper", "checklist"].includes(kind ?? "");

function chosen(detail: Result["details"][number]) {
  if (detail.kind === "paper") return detail.text === "paper" ? "เขียนบนกระดาษแล้ว" : "ไม่ได้ตอบ";
  if (detail.kind === "written" || detail.kind === "fill") return detail.text || "ไม่ได้ตอบ";
  if (detail.kind === "order") return detail.selectedMany.map((index) => detail.options?.[index]).filter(Boolean).join(" → ") || "ไม่ได้ตอบ";
  if (detail.kind === "match") return detail.items?.map((item, index) => `${item} → ${detail.options?.[detail.selectedMany[index]] ?? "—"}`).join(" · ") || "ไม่ได้ตอบ";
  if (detail.kind === "screen") return detail.screen?.fields.map((field, index) => `${field.label}: ${field.options[detail.selectedMany[index]] ?? "—"}`).join(" · ") || "ไม่ได้ตอบ";
  if (detail.kind === "hotspot") return detail.regions?.[detail.selected ?? -1]?.label ?? "ไม่ได้ตอบ";
  if (detail.selectedMany.length) return detail.selectedMany.map((index) => detail.options?.[index]).filter(Boolean).join(" · ");
  return detail.selected !== null ? detail.options?.[detail.selected] ?? "ไม่ได้ตอบ" : "ไม่ได้ตอบ";
}

function correctAnswer(detail: Result["details"][number]) {
  if (detail.kind === "fill") return detail.answerText?.join(" / ") || "—";
  if (detail.kind === "order") return detail.answers?.map((index) => detail.options?.[index]).join(" → ") || "—";
  if (detail.kind === "match") return detail.items?.map((item, index) => `${item} → ${detail.options?.[detail.answers?.[index] ?? -1] ?? "—"}`).join(" · ") || "—";
  if (detail.kind === "screen") return detail.screen?.fields.map((field, index) => `${field.label}: ${field.options[detail.answers?.[index] ?? -1] ?? "—"}`).join(" · ") || "—";
  if (detail.kind === "hotspot") return detail.regions?.[detail.answer ?? -1]?.label ?? "—";
  if (detail.kind === "multiple") return detail.answers?.map((index) => detail.options?.[index]).join(" · ") || "—";
  return detail.options?.[detail.answer ?? -1] ?? "—";
}

export function ExamRunner({ initial, onBack, inModule = false }: { initial: AttemptView; onBack: () => void; inModule?: boolean }) {
  const exam = initial.exam;
  const questions = exam.questions;
  const pretest = initial.pretest === true;
  const timed = exam.minutes > 0;
  const questionTimed = timed && exam.enforceQuestionTime;
  const limit = exam.minutes * 60;
  const [clockOffset] = useState(() => typeof initial.serverNow === "number" ? initial.serverNow - Date.now() : 0);
  const initialElapsed = timed ? Math.min(limit, Math.max(initial.elapsedSeconds, Math.floor((Date.now() + clockOffset - Date.parse(initial.createdAt)) / 1000))) : 0;
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => {
    const saved = initial.answers ?? {};
    const active = questions[initial.questionIndex];
    if (initial.status === "completed" || !active || initialElapsed <= initial.elapsedSeconds) return saved;
    return { ...saved, [active.id]: { ...emptyAnswer(), ...saved[active.id], timeSeconds: (saved[active.id]?.timeSeconds ?? 0) + initialElapsed - initial.elapsedSeconds } };
  });
  const [questionIndex, setQuestionIndex] = useState(initial.questionIndex);
  const [maxReached, setMaxReached] = useState(initial.questionIndex);
  const [elapsed, setElapsed] = useState(initialElapsed);
  const [result, setResult] = useState<Result | null>(initial.result);
  const [phase, setPhase] = useState<"quiz" | "reflect" | "result">(initial.status === "completed" ? "result" : "quiz");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [conflicted, setConflicted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverExpired, setServerExpired] = useState(false);
  const answersRef = useRef(answers);
  const elapsedRef = useRef(elapsed);
  const indexRef = useRef(questionIndex);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const revision = useRef(initial.revision ?? 0);
  const conflict = useRef(false);
  const savedSnapshot = useRef(JSON.stringify([initial.answers ?? {}, initial.elapsedSeconds, initial.questionIndex]));
  const finishing = useRef(false);
  const expired = useRef<string | null>(null);
  const textSaveTimer = useRef<number | null>(null);
  const timedOut = timed && (serverExpired || elapsed >= limit);
  const question = questions[questionIndex];
  const current = question ? { ...emptyAnswer(), ...answers[question.id] } : emptyAnswer();
  const lastQuestionExpired = Boolean(questionTimed && question && questionIndex === questions.length - 1 && question.targetSeconds && current.timeSeconds >= question.targetSeconds);
  const answerLocked = timedOut || lastQuestionExpired;
  const addressed = questions.filter((item) => isAnswered(item, answers[item.id]) || answers[item.id]?.guessed).length;
  const remaining = questions.findIndex((item) => !isAnswered(item, answers[item.id]) && !answers[item.id]?.guessed);
  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { elapsedRef.current = elapsed; }, [elapsed]);
  useEffect(() => { indexRef.current = questionIndex; }, [questionIndex]);

  const save = useCallback((action: "save" | "complete", nextAnswers: Record<string, Answer>, seconds: number, index: number) => {
    const task = queue.current.catch(() => undefined).then(async () => {
      if (conflict.current) throw new Error("มีการทำต่อจากอีกหน้าหรืออุปกรณ์ กรุณาโหลดข้อมูลล่าสุด");
      const response = await fetch("/api/exams/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, id: initial.id, revision: revision.current, answers: nextAnswers, elapsedSeconds: seconds, questionIndex: index, untimed: !timed }) });
      const data = await response.json() as { result?: Result; error?: string; code?: string; revision?: number };
      if (data.code === "stale") { conflict.current = true; setConflicted(true); }
      if (data.code === "expired") setServerExpired(true);
      if (!response.ok) throw new Error(data.error ?? "บันทึกไม่สำเร็จ");
      if (typeof data.revision === "number") revision.current = data.revision;
      savedSnapshot.current = JSON.stringify([nextAnswers, seconds, index]);
      return data;
    });
    queue.current = task;
    return task;
  }, [initial.id, timed]);

  useEffect(() => {
    if (!timed || phase !== "quiz" || !question) return;
    const tick = window.setInterval(() => {
      const seconds = Math.min(limit, Math.max(0, Math.floor((Date.now() + clockOffset - Date.parse(initial.createdAt)) / 1000)));
      const delta = Math.max(0, seconds - elapsedRef.current);
      if (!delta) return;
      setElapsed(seconds); elapsedRef.current = seconds;
      setAnswers((currentAnswers) => {
        const next = { ...currentAnswers, [question.id]: { ...emptyAnswer(), ...currentAnswers[question.id], timeSeconds: (currentAnswers[question.id]?.timeSeconds ?? 0) + delta } };
        answersRef.current = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(tick);
  }, [timed, phase, question?.id, initial.createdAt, limit, clockOffset]);
  useEffect(() => {
    if (phase !== "quiz" || answerLocked) return;
    const id = window.setInterval(() => {
      const snapshot = JSON.stringify([answersRef.current, elapsedRef.current, indexRef.current]);
      if (snapshot !== savedSnapshot.current) save("save", answersRef.current, elapsedRef.current, indexRef.current).catch((reason: Error) => setError(reason.message));
    }, 8000);
    return () => window.clearInterval(id);
  }, [phase, save, answerLocked]);
  useEffect(() => () => { if (textSaveTimer.current !== null) window.clearTimeout(textSaveTimer.current); }, []);
  useEffect(() => { if (timed && phase === "quiz" && timedOut && !finishing.current) finish(); }, [timed, timedOut, phase]);
  useEffect(() => {
    if (phase !== "quiz" || !questionTimed || !question || !question.targetSeconds || current.timeSeconds < question.targetSeconds || expired.current === question.id || finishing.current) return;
    expired.current = question.id;
    if (questionIndex < questions.length - 1) move(questionIndex + 1);
    else finish();
  }, [phase, questionTimed, question?.id, current.timeSeconds, questionIndex]);

  function patchAnswer(patch: Partial<Answer>, persist = true) {
    if (!question || conflict.current || answerLocked || finishing.current) return;
    if (timed && Date.now() + clockOffset >= Date.parse(initial.createdAt) + limit * 1000) { setServerExpired(true); setElapsed(limit); return; }
    const next = { ...answersRef.current, [question.id]: { ...emptyAnswer(), ...answersRef.current[question.id], ...patch } };
    answersRef.current = next; setAnswers(next);
    if (textSaveTimer.current !== null) { window.clearTimeout(textSaveTimer.current); textSaveTimer.current = null; }
    if (persist) save("save", next, elapsedRef.current, questionIndex).catch((reason: Error) => setError(reason.message));
    else if (timed) textSaveTimer.current = window.setTimeout(() => { textSaveTimer.current = null; save("save", answersRef.current, elapsedRef.current, indexRef.current).catch((reason: Error) => setError(reason.message)); }, 500);
  }
  function move(index: number) {
    if (conflict.current || answerLocked || finishing.current || index < 0 || index >= questions.length || (!pretest && index > maxReached + 1) || questionTimed && index < questionIndex) return;
    setQuestionIndex(index); indexRef.current = index; setMaxReached((value) => Math.max(value, index));
    save("save", answersRef.current, elapsedRef.current, index).catch((reason: Error) => setError(reason.message));
  }
  async function finish() {
    if (finishing.current) return;
    if (pretest && remaining >= 0) { setError("ตอบหรือเลือกไม่มั่นใจ / ไม่รู้ให้ครบทุกข้อ"); move(remaining); return; }
    if (textSaveTimer.current !== null) { window.clearTimeout(textSaveTimer.current); textSaveTimer.current = null; }
    finishing.current = true; setBusy(true); setError("");
    try {
      const data = await save("complete", answersRef.current, elapsedRef.current, indexRef.current);
      if (!data.result) throw new Error("ส่งผลไม่สำเร็จ");
      setResult(data.result);
      setNotes(Object.fromEntries(data.result.details.filter((detail) => detail.guessed).map((detail) => [detail.id, detail.note])));
      setPhase(!pretest && data.result.details.some((detail) => detail.guessed) ? "reflect" : "result");
    } catch (reason) { setError(answerLocked ? "ส่งผลไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วกดส่งอีกครั้ง" : reason instanceof Error ? reason.message : "ส่งผลไม่สำเร็จ"); finishing.current = false; }
    finally { setBusy(false); }
  }
  async function reflect() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/exams/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reflect", id: initial.id, notes }) });
      const data = await response.json() as { result?: Result; error?: string };
      if (!response.ok || !data.result) throw new Error(data.error ?? "บันทึกโน้ตไม่สำเร็จ");
      setResult(data.result); setPhase("result");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "บันทึกโน้ตไม่สำเร็จ"); }
    finally { setBusy(false); }
  }
  async function reviewManual(questionId: string, verdict: "met" | "needs_practice", feedback: string) {
    const response = await fetch("/api/exams/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "review", id: initial.id, questionId, verdict, feedback }) });
    const data = await response.json() as { result?: Result; error?: string };
    if (!response.ok || !data.result) throw new Error(data.error ?? "บันทึกผลตรวจไม่สำเร็จ");
    setResult(data.result);
  }
  async function leave() {
    if (phase === "quiz" && JSON.stringify([answersRef.current, elapsedRef.current, indexRef.current]) !== savedSnapshot.current) await save("save", answersRef.current, elapsedRef.current, indexRef.current).catch(() => undefined);
    onBack();
  }

  return <div className="exam-runner">
    <div className="runner-top">
      <button type="button" className="back-button" onClick={leave}>
        <ChevronLeft size={18} aria-hidden="true" /> {inModule ? "แผนการเรียน" : "รายการชุดสอบ"}
      </button>
    </div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {conflicted && <button type="button" className="secondary-button" onClick={() => window.location.reload()}>โหลดข้อมูลล่าสุด</button>}
    {phase === "quiz" && question && <>
      <header className="runner-header">
        <div className="runner-progress">
          <h1>ข้อ {questionIndex + 1} <span>/ {questions.length}</span></h1>
          {timed
            ? <div className="runner-clock" role="timer" aria-label={"เวลารวมที่เหลือ " + time(limit - elapsed)}><Timer size={18} aria-hidden="true" /><strong>{time(limit - elapsed)}</strong></div>
            : <span className="runner-untimed">ไม่จับเวลา</span>}
        </div>
        <details className="runner-details">
          <summary>วิธีทำ <ChevronDown size={16} aria-hidden="true" /></summary>
          <div>
            <strong>{exam.title}</strong>
            {exam.description && <p>{exam.description}</p>}
            {pretest && <p>ตอบหรือเลือกไม่มั่นใจ / ไม่รู้ให้ครบก่อนส่ง</p>}
            {questionTimed && <p>หมดเวลาแล้วไปข้อถัดไป และย้อนกลับไม่ได้</p>}
          </div>
        </details>
      </header>
      <div className="quiz-layout">
        <section className="quiz-card">
          <div className="quiz-meta"><span className="topic-pill">{question.topic || question.part || questionKindLabel(question.kind)}</span></div>
          {timed && <div className="question-timing">
            {questionTimed
              ? <><span>เวลาข้อนี้เหลือ {time((question.targetSeconds ?? 0) - current.timeSeconds)}</span><span>หมดเวลาไปข้อถัดไป · ย้อนกลับไม่ได้</span></>
              : <span>ข้อนี้ {time(current.timeSeconds)} / {time(question.targetSeconds ?? 0)}</span>}
          </div>}
          <QuestionContext question={question} />
          {question.passage && <div className="passage">{question.passage}</div>}
          {question.imageUrl && question.kind !== "hotspot" && <img className="question-image" src={question.imageUrl} alt="ภาพประกอบโจทย์" />}
          {(question.kind === "listening" || question.audioText || question.audioUrl) && <ListeningAudio question={question} languageHint={exam.courseId.startsWith("hsk") ? "zh-CN" : "en-US"} compact />}
          <h2>{question.prompt}</h2>
          <fieldset className="runner-answer-controls" disabled={answerLocked || busy} aria-label="ตอบคำถาม">
          <QuestionResponse question={question} answer={current} onPatch={patchAnswer} onSave={() => { if (!answerLocked) save("save", answersRef.current, elapsedRef.current, questionIndex).catch((reason: Error) => setError(reason.message)); }} />
          <label className="guess-check"><input type="checkbox" checked={current.guessed} onChange={() => patchAnswer({ guessed: !current.guessed })} /> ข้อนี้ไม่มั่นใจ / ไม่รู้</label>
          <div className="quiz-footer">
            <button type="button" className="secondary-button" disabled={questionIndex === 0 || questionTimed} onClick={() => move(questionIndex - 1)}>ข้อก่อนหน้า</button>
            {questionIndex < questions.length - 1
              ? <button type="button" className="primary-button" onClick={() => move(questionIndex + 1)}>ข้อถัดไป</button>
              : <button type="button" className="primary-button" disabled={busy} onClick={finish}>{busy ? "กำลังส่ง..." : "ส่งข้อสอบ"}</button>}
          </div>
          </fieldset>
          {answerLocked && <div className="runner-timeout" role="status"><p>หมดเวลาแล้ว ระบบจะส่งคำตอบที่บันทึกไว้ล่าสุด</p><button type="button" className="primary-button" disabled={busy || conflicted} onClick={finish}>{busy ? "กำลังส่ง..." : "ส่งคำตอบอีกครั้ง"}</button></div>}
        </section>
        <details className="quiz-side runner-question-list">
          <summary><span>ดูข้อทั้งหมด</span><span>{addressed} / {questions.length} <ChevronDown size={16} aria-hidden="true" /></span></summary>
          <div className="question-dots">
            {questions.map((item, index) => <button type="button" key={item.id} className={(index === questionIndex ? "current " : "") + (isAnswered(item, answers[item.id]) || answers[item.id]?.guessed ? "answered" : "")} disabled={answerLocked || busy || questionTimed || (!pretest && index > maxReached)} onClick={() => move(index)} aria-label={"ไปข้อ " + (index + 1)}>{index + 1}</button>)}
          </div>
        </details>
      </div>
    </>}
    {phase === "reflect" && result && <section className="post-exam"><span className="eyebrow">AFTER THE TEST</span><h1>จดเหตุผลของข้อที่ไม่มั่นใจ</h1><p>{timed ? `หยุดเวลาแล้วที่ ${time(result.elapsedSeconds)} จดได้โดยไม่เสียเวลาสอบ` : "จดสิ่งที่ยังติด เพื่อกลับมาทวนหลังดูผล"}</p><div className="post-exam-list">{result.details.filter((detail) => detail.guessed).map((detail) => <div className="post-exam-card" key={detail.id}><strong>{detail.topic} · {detail.prompt}</strong><p>คำตอบที่เลือก: {chosen(detail)}</p><label htmlFor={`reflection-${detail.id}`}>รู้เรื่องไหน คิดอย่างไร และติดตรงไหน?</label><textarea id={`reflection-${detail.id}`} rows={4} maxLength={1500} value={notes[detail.id] ?? ""} onChange={(event) => setNotes((currentNotes) => ({ ...currentNotes, [detail.id]: event.target.value }))} /></div>)}</div><button className="primary-button" disabled={busy} onClick={reflect}>{busy ? "กำลังบันทึก..." : "บันทึกโน้ตและดูผล"}</button></section>}
    {phase === "result" && result && <><div className="result-hero"><span className="result-icon"><Check size={27} /></span><span className="eyebrow">RESULT SAVED</span><h1>บันทึกผลแล้ว</h1><p>ตรวจอัตโนมัติถูก {result.correct}/{result.autoTotal} ข้อ{timed && ` · ใช้เวลา ${time(result.elapsedSeconds)}`}</p>
      {inModule && <button type="button" className="primary-button" onClick={onBack}>ไปที่แผนการเรียน</button>}<div className="result-stats"><span><strong>{result.details.filter((detail) => detail.correct === true).length}</strong> ถูก</span><span><strong>{result.details.filter((detail) => !detail.skipped && detail.correct === false).length}</strong> ผิด</span><span><strong>{result.details.filter((detail) => !detail.skipped && detail.guessed).length}</strong> ไม่มั่นใจ</span><span><strong>{result.details.filter((detail) => detail.skipped && detail.guessed).length}</strong> ไม่รู้</span>{result.pendingReview > 0 && <span><strong>{result.pendingReview}</strong> รอตรวจ</span>}{result.details.some((detail) => detail.skipped && !detail.guessed) && <span><strong>{result.details.filter((detail) => detail.skipped && !detail.guessed).length}</strong> ข้าม</span>}</div></div>{exam.courseId === "hsk4" ? <HskStudyRecommendations details={result.details} /> : <section className="builder-result-plan"><h2>หัวข้อที่ควรทวนต่อ</h2>{result.weakTopics.length ? <p>{result.weakTopics.join(" · ")}</p> : <p>ไม่มีหัวข้อที่พลาดในรอบนี้ ลองทำโจทย์ชุดถัดไป</p>}<small>ระบบดูจากข้อผิด ข้าม ไม่มั่นใจ และข้อที่รอตรวจ</small></section>}<section className="review-list"><h2>ทบทวนทีละข้อ</h2>{result.details.map((detail, index) => <article className="review-item" key={detail.id}><div className="review-head"><span>{detail.correct === true ? <Check size={16} /> : index + 1}</span><strong>ข้อ {index + 1} · {detail.topic}</strong><em>{detail.skipped ? (detail.guessed ? "ไม่รู้" : "ข้าม") : detail.correct === null ? "รอตรวจ" : detail.correct ? "ถูก / ผ่านเกณฑ์" : "ผิด / ต้องฝึกเพิ่ม"}</em></div><h3>{detail.prompt}</h3><QuestionContext question={detail} /><p>คำตอบของคุณ: {chosen(detail)}</p>{!manual(detail.kind) && <p>คำตอบที่ถูก: {correctAnswer(detail)}</p>}<small>{detail.explanation}</small>{detail.rubric && detail.rubric.length > 0 && <div className="rubric"><strong>เกณฑ์ตรวจทาน</strong><ul>{detail.rubric.map((item, rubricIndex) => <li key={rubricIndex}>{item}</li>)}</ul></div>}{detail.kind === "paper" && <AnswerPhoto attemptId={initial.id} questionId={detail.id} initialAttached={detail.hasAttachment} />}{manual(detail.kind) && !detail.skipped && <ManualReview questionId={detail.id} feedback={detail.manualFeedback} verdict={detail.correct} onReview={reviewManual} />}{detail.note && <p>โน้ตของฉัน: {detail.note}</p>}{timed && <small>ใช้เวลา {time(detail.timeSeconds)}</small>}</article>)}</section><button className="primary-button result-button" onClick={onBack}>{inModule ? "กลับไปแผนการเรียน" : "กลับรายการชุดสอบ"}</button></>}
  </div>;
}
