"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, BookOpen, Check, ChevronRight, ExternalLink, LockKeyhole } from "lucide-react";
import type { buildStructuredRoadmap, StructuredExam } from "@/lib/structured-policy";

type Chapter = ReturnType<typeof buildStructuredRoadmap>[number];

const selection = () => {
  if (typeof window === "undefined") return { chapter: null, lesson: null };
  const params = new URLSearchParams(window.location.search);
  return { chapter: params.get("chapter"), lesson: params.get("lesson") };
};

export function StructuredRoadmap({ moduleId, chapters, busy, onProgress, onNestedChange, renderExam, heading = "แผนการเรียน" }: {
  moduleId: string;
  chapters: Chapter[];
  busy: boolean;
  onProgress: (action: "finishContent" | "finishPractice", lessonId: string) => void;
  onNestedChange: (nested: boolean) => void;
  renderExam: (exam: StructuredExam) => ReactNode;
  heading?: string;
}) {
  const [chapterId, setChapterId] = useState<string | null>(() => selection().chapter);
  const [lessonId, setLessonId] = useState<string | null>(() => selection().lesson);
  const currentSelection = useRef({ chapter: chapterId, lesson: lessonId });
  const focusRequest = useRef<{ kind: "heading" | "chapter" | "lesson"; id?: string } | null>(chapterId ? { kind: "heading" } : null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const chapterButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const lessonButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const chapter = chapters.find((item) => item.id === chapterId && item.unlocked);
  const lesson = chapter?.lessons.find((item) => item.id === lessonId && item.unlocked);
  const nested = Boolean(chapter);

  useEffect(() => { onNestedChange(nested); }, [nested, onNestedChange]);
  useEffect(() => {
    const request = focusRequest.current;
    if (!request) return;
    const target = request.kind === "heading" ? headingRef.current : request.kind === "chapter" ? chapterButtons.current[request.id ?? ""] : lessonButtons.current[request.id ?? ""];
    target?.focus();
    focusRequest.current = null;
  }, [chapterId, lessonId, chapter?.id, lesson?.id]);
  useEffect(() => {
    const onPop = () => {
      const before = currentSelection.current;
      const next = selection();
      focusRequest.current = before.lesson && before.chapter === next.chapter && !next.lesson ? { kind: "lesson", id: before.lesson }
        : before.chapter && !next.chapter ? { kind: "chapter", id: before.chapter }
          : next.chapter ? { kind: "heading" } : null;
      currentSelection.current = next;
      setChapterId(next.chapter); setLessonId(next.lesson);
      onNestedChange(Boolean(next.chapter));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [onNestedChange]);

  function navigate(chapter: string | null, lesson: string | null, replace = false) {
    const url = new URL(window.location.href);
    if (chapter) url.searchParams.set("chapter", chapter); else url.searchParams.delete("chapter");
    if (lesson) url.searchParams.set("lesson", lesson); else url.searchParams.delete("lesson");
    const state = { ...window.history.state, learningNavigation: !replace, learningModule: moduleId };
    if (replace) window.history.replaceState(state, "", url); else window.history.pushState(state, "", url);
    currentSelection.current = { chapter, lesson };
    setChapterId(chapter); setLessonId(lesson); onNestedChange(Boolean(chapter));
    window.scrollTo(0, 0);
  }

  function back() {
    if (window.history.state?.learningNavigation && window.history.state?.learningModule === moduleId) { window.history.back(); return; }
    focusRequest.current = lessonId ? { kind: "lesson", id: lessonId } : { kind: "chapter", id: chapterId ?? "" };
    navigate(lessonId ? chapterId : null, null, true);
  }

  if (!chapters.length) return <div className="study-empty small"><h2>ยังไม่มีบทเรียน</h2><p>บอกแชตให้ช่วยจัดบทเรียนตามเป้าหมายได้เลย</p></div>;

  if (chapter && lesson) return <section className="learning-detail">
    <button className="study-back" type="button" onClick={back}><ArrowLeft size={18} /> กลับไปที่บท</button>
    <div className="learning-detail-heading"><h1 ref={headingRef} tabIndex={-1}>{lesson.title}</h1><p>{lesson.goal}</p></div>
    <div className="learning-step">
      <div className="learning-step-heading"><h3>เนื้อหา</h3>{lesson.contentDone && <span><Check size={16} /> เสร็จแล้ว</span>}</div>
      {lesson.resources.length ? <><div className="study-resources">{lesson.resources.map((resource) => <a key={`${resource.title}:${resource.url}`} href={resource.url} target="_blank" rel="noopener noreferrer"><BookOpen size={18} /><span>{resource.title}</span><ExternalLink size={16} /></a>)}</div><button type="button" className={lesson.contentDone ? "study-read-done" : "study-read-button"} disabled={lesson.contentDone || busy} onClick={() => onProgress("finishContent", lesson.id)}><Check size={17} /> {lesson.contentDone ? "อ่านเนื้อหาแล้ว" : "อ่านเนื้อหาเสร็จแล้ว"}</button></> : <p className="learning-pending">รอเนื้อหา</p>}
    </div>
    <div className="learning-step">
      <div className="learning-step-heading"><h3>แบบฝึกหัด</h3>{lesson.practiceDone && <span><Check size={16} /> เสร็จแล้ว</span>}</div>
      {lesson.practice ? <><p className="learning-practice">{lesson.practice}</p><button type="button" className={lesson.practiceDone ? "study-read-done" : "study-read-button"} disabled={!lesson.contentDone || lesson.practiceDone || busy} onClick={() => onProgress("finishPractice", lesson.id)}><Check size={17} /> {lesson.practiceDone ? "ทำแบบฝึกหัดแล้ว" : "ยืนยันว่าทำแบบฝึกหัดแล้ว"}</button>{!lesson.contentDone && <p className="learning-pending">อ่านเนื้อหาให้เสร็จก่อน</p>}</> : <p className="learning-pending">รอแบบฝึกหัด</p>}
    </div>
    <div className="learning-step">
      <div className="learning-step-heading"><h3>แบบทดสอบย่อย</h3>{lesson.quiz?.passed && <span><Check size={16} /> ผ่านแล้ว</span>}</div>
      {!lesson.quiz ? <p className="learning-pending">รอแบบทดสอบ</p> : !lesson.quizUnlocked ? <p className="learning-pending">ทำเนื้อหาและแบบฝึกหัดให้เสร็จก่อน</p> : renderExam(lesson.quiz)}
    </div>
  </section>;

  if (chapter) return <section className="learning-detail">
    <button className="study-back" type="button" onClick={back}><ArrowLeft size={18} /> ทุกบท</button>
    <div className="learning-detail-heading"><h1 ref={headingRef} tabIndex={-1}>{chapter.title}</h1>{chapter.description && <p>{chapter.description}</p>}<p>{chapter.goal}</p></div>
    <div className="study-section-heading"><div><h3>บทย่อย</h3><p>{chapter.lessons.filter((item) => item.complete).length} / {chapter.lessons.length} เสร็จแล้ว</p></div></div>
    {!chapter.lessons.length ? <p className="learning-pending">รอบทย่อย</p> : <div className="learning-list">{chapter.lessons.map((item) => <button type="button" key={item.id} ref={(element) => { lessonButtons.current[item.id] = element; }} className="learning-row" disabled={!item.unlocked} onClick={() => { focusRequest.current = { kind: "heading" }; navigate(chapter.id, item.id); }}>
      <span className={`learning-row-number ${item.complete ? "done" : ""}`}>{item.complete ? <Check size={18} /> : item.unlocked ? item.position : <LockKeyhole size={16} />}</span>
      <span><strong>{item.title}</strong><small>{item.complete ? "เสร็จแล้ว" : !item.unlocked ? "ทำบทย่อยก่อนหน้าให้เสร็จ" : item.configured ? "พร้อมเรียน" : "รอจัดเตรียม"}</small></span>{item.unlocked && <ChevronRight size={18} />}
    </button>)}</div>}
    <div className="learning-final"><h3>ข้อสอบท้ายบท</h3>{chapter.finalUnlocked && chapter.finalExam ? renderExam(chapter.finalExam) : <p className="learning-pending">{chapter.finalReady ? "ทำบทย่อยให้ครบก่อน" : "รอจัดเตรียมข้อสอบ"}</p>}</div>
  </section>;

  return <section className="learning-roadmap">
    <div className="study-section-heading"><div><h2>{heading}</h2><p>{chapters.filter((item) => item.complete).length} / {chapters.length} บทเสร็จแล้ว</p></div></div>
    <div className="learning-list">{chapters.map((item, index) => <button type="button" key={item.id} ref={(element) => { chapterButtons.current[item.id] = element; }} className="learning-row" disabled={!item.unlocked} onClick={() => { focusRequest.current = { kind: "heading" }; navigate(item.id, null); }}>
      <span className={`learning-row-number ${item.complete ? "done" : ""}`}>{item.complete ? <Check size={18} /> : item.unlocked ? item.position : <LockKeyhole size={16} />}</span>
      <span><strong>{item.title}</strong><small>{item.complete ? "เสร็จแล้ว" : item.unlocked ? `${item.lessons.length} บทย่อย` : index === 0 ? "ทำแผนก่อนหน้าให้เสร็จ" : "ทำบทก่อนหน้าให้เสร็จ"}</small></span>{item.unlocked && <ChevronRight size={18} />}
    </button>)}</div>
  </section>;
}
