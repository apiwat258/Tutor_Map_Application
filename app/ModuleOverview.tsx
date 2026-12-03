"use client";

import { ArrowLeft, BookOpen, CalendarDays, Check, Clock3, Play, RotateCcw, Target } from "lucide-react";

export type RoadmapDay = { day: number; title: string; subtitle: string; duration: number; quizMinutes: number; questionCount: number; reviewQuestionCount?: number; scheduledOn: string | null; completedAt: string | null; status: "completed" | "current" | "upcoming" };
export type ModuleProgress = { currentDay: number | null; roadmap: RoadmapDay[]; completedDays: number[]; lastResult: { correct: number; autoTotal?: number; total: number; elapsedSeconds: number; reflectionDone?: boolean } | null; startedOn: string | null };

function dateLabel(date: string | null) {
  if (!date) return "ยังไม่กำหนด";
  return new Date(`${date.slice(0, 10)}T12:00:00.000Z`).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" });
}

export function ModuleOverview({ courseId, title, description, learnerName, progress, planReason, quizStarted, onBack, onOpenLesson, onResumeQuiz, onOpenResult }: {
  courseId: string; title: string; description: string; learnerName: string; progress: ModuleProgress | null; planReason?: string; quizStarted: boolean;
  onBack: () => void; onOpenLesson: () => void; onResumeQuiz: () => void; onOpenResult: () => void;
}) {
  const roadmap = progress?.roadmap ?? [];
  const current = roadmap.find((day) => day.status === "current");
  const completed = progress?.completedDays.length ?? 0;
  const percent = roadmap.length ? Math.round(completed / roadmap.length * 100) : 0;

  return <div className="module-page">
    <button className="back-button" onClick={onBack}><ArrowLeft size={17} /> ทุกโมดูล</button>
    <header className="module-hero">
      <span className="eyebrow">LEARNING MODULE · {learnerName}</span>
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="module-summary">
        <span><CalendarDays size={17} /> {roadmap.length} วันเรียน</span>
        <span><Check size={17} /> เรียนแล้ว {completed} วัน</span>
        <span><Clock3 size={17} /> {roadmap.reduce((total, day) => total + day.duration, 0)} นาทีโดยประมาณ</span>
      </div>
      <div className="module-progress" role="progressbar" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={roadmap.length} aria-label="ความคืบหน้าโมดูล"><span style={{ width: `${percent}%` }} /></div>
    </header>

    {courseId === "dp900" && current && <section className="module-next" aria-labelledby="module-next-title">
      <div className="module-next-main">
        <span className="module-next-day">เริ่มตรงนี้ · Day {current.day} · {dateLabel(current.scheduledOn)}</span>
        <h2 id="module-next-title">{current.title}</h2>
        <p>{current.subtitle}{current.reviewQuestionCount ? ` · รวมข้อทวนจากครั้งก่อน ${current.reviewQuestionCount} ข้อ` : ""}</p>
        <div className="module-next-actions"><button className="primary-button" onClick={onResumeQuiz}>{quizStarted ? <RotateCcw size={17} /> : <Play size={17} />}{quizStarted ? "ทำข้อสอบต่อ" : "เริ่มแบบทดสอบ"}</button><button className="secondary-button" onClick={onOpenLesson}><BookOpen size={17} /> อ่านเนื้อหาวันนี้</button></div>
      </div>
      <ol className="module-next-steps"><li>ทำแบบทดสอบ {current.questionCount} ข้อ · {current.quizMinutes} นาที</li><li>ดูข้อผิด เวลา และข้อที่ไม่มั่นใจ</li><li>รับหัวข้อทวนและโจทย์วันถัดไปจากผล</li></ol>
    </section>}

    {!progress ? <div className="loading-card">กำลังโหลดแผนการเรียน...</div> : <div className="module-layout">
      <section className="module-roadmap" aria-labelledby="roadmap-title">
        <div className="module-section-head"><div><span className="eyebrow">YOUR ROADMAP</span><h2 id="roadmap-title">แผนการเรียนรายวัน</h2></div><small>วันที่แนะนำเริ่มนับจากวันที่เปิดโมดูล</small></div>
        <div className="roadmap-list">{roadmap.map((day) => <article className={`roadmap-day ${day.status}`} key={day.day}>
          <div className="roadmap-index">{day.status === "completed" ? <Check size={18} /> : String(day.day).padStart(2, "0")}</div>
          <div className="roadmap-copy">
            <div className="roadmap-meta"><span>DAY {day.day}</span><span><CalendarDays size={14} /> {dateLabel(day.scheduledOn)}</span></div>
            <h3>{day.title}</h3><p>{day.subtitle}</p>
            <div className="roadmap-details"><span>{day.duration} นาทีเรียน</span><span>{day.questionCount} ข้อทดสอบ</span>{Boolean(day.reviewQuestionCount) && <span>มีข้อทวน {day.reviewQuestionCount} ข้อ</span>}{day.completedAt && <span>บันทึกผล {dateLabel(day.completedAt)}</span>}</div>
            {day.status === "current" && (courseId === "dp900" ? <div className="roadmap-actions"><button className="text-button" onClick={onOpenLesson}>อ่านเนื้อหา <span aria-hidden="true">→</span></button></div> : <div className="roadmap-actions"><button className="primary-button" onClick={onResumeQuiz}>{quizStarted ? <RotateCcw size={17} /> : <Play size={17} />}{quizStarted ? "ทำข้อสอบต่อ" : "เริ่มแบบทดสอบ"}</button><button className="secondary-button" onClick={onOpenLesson}><BookOpen size={17} /> อ่านเนื้อหา</button></div>)}
          </div>
          <span className={`roadmap-status ${day.status}`}>{day.status === "completed" ? "ทำแล้ว" : day.status === "current" ? (quizStarted ? "เรียนต่อ" : "วันนี้") : "ถัดไป"}</span>
        </article>)}</div>
        {!current && <div className="module-finished"><Check size={22} /><strong>เรียนครบทุกวันที่เตรียมไว้แล้ว</strong><p>กลับไปดูผลและเฉลยล่าสุดได้</p></div>}
      </section>

      <aside className="module-aside">
        <div className="module-side-card assessment"><Target size={22} /><h2>ผลสอบใช้วางแผนต่อ</h2><p>ระบบดูคำตอบ เวลา และข้อที่ไม่มั่นใจ เพื่อเลือกหัวข้อทวนและเพิ่มโจทย์จากจุดที่พลาดในรอบถัดไป</p></div>
        {planReason && <div className="module-side-card"><span className="eyebrow">แผนจากผลครั้งก่อน</span><p>{planReason}</p></div>}
        {progress.lastResult && <div className="module-side-card"><span className="eyebrow">ผลครั้งล่าสุด</span><strong className="result-number">{progress.lastResult.correct}/{progress.lastResult.autoTotal ?? progress.lastResult.total}</strong><p>ข้อที่ตรวจอัตโนมัติ</p><button className="text-button" onClick={onOpenResult}>ดูผลและเฉลย</button></div>}
      </aside>
    </div>}
  </div>;
}
