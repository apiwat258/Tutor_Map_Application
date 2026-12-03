"use client";

import { ArrowLeft, ArrowRight, BookOpen, Clock3, FileText, Headphones, Timer } from "lucide-react";

type Lesson = {
  day: number;
  title: string;
  subtitle: string;
  duration: number;
  quizMinutes: number;
  sourceUrl: string;
  audioUrl?: string;
  notes: string[];
  questions: unknown[];
};

const topics = ["ชนิดของข้อมูล", "งานบันทึกกับงานวิเคราะห์", "คนทำงานกับข้อมูล"];

export function Dp900DayOne({ lesson, answered, onBack, onQuiz }: {
  lesson: Lesson;
  answered: number;
  onBack: () => void;
  onQuiz: () => void;
}) {
  return <div className="day-one-page">
    <button className="back-button" onClick={onBack}><ArrowLeft size={17} /> แผนการเรียน DP-900</button>

    <header className="day-one-intro">
      <div>
        <span className="day-one-date">DP-900 / วันแรก</span>
        <h1>{lesson.title}</h1>
        <p>เริ่มจากแนวคิดพื้นฐาน 3 เรื่อง แล้วลองตอบโจทย์สั้น ๆ เพื่อให้ระบบวางแผนวันถัดไปจากผลจริง</p>
        <div className="day-one-meta"><span><BookOpen size={17} /> เรียนประมาณ {lesson.duration} นาที</span><span><Timer size={17} /> แบบทดสอบ {lesson.quizMinutes} นาที</span><span>{lesson.questions.length} ข้อ</span></div>
      </div>
      <a className="primary-button day-one-start" href="#day-one-content">เริ่มอ่านบทเรียน <ArrowRight size={18} /></a>
    </header>

    <section className="day-one-sequence" aria-label="ลำดับการเรียนวันนี้">
      <div><span>1</span><strong>อ่าน 3 แนวคิด</strong><small>ใช้ตัวอย่างสั้น ๆ แยกความหมาย</small></div>
      <div><span>2</span><strong>ทำแบบทดสอบ</strong><small>จับเวลาเมื่อกดเริ่มข้อสอบ</small></div>
      <div><span>3</span><strong>ดูผลและแผนต่อ</strong><small>จดข้อไม่มั่นใจหลังส่ง</small></div>
    </section>

    <div className="day-one-layout" id="day-one-content">
      <section className="day-one-reading" aria-labelledby="day-one-reading-title">
        <div className="day-one-section-heading"><div><h2 id="day-one-reading-title">เนื้อหาวันนี้</h2><p>อ่านทีละเรื่อง แล้วลองนึกตัวอย่างของตัวเองก่อนดูข้อสอบ</p></div><span>3 หัวข้อ</span></div>
        <div className="day-one-topics">{lesson.notes.map((note, index) => <article className="day-one-topic" key={index}>
          <span className="day-one-topic-index">{index + 1}</span>
          <div><h3>{topics[index] ?? `หัวข้อ ${index + 1}`}</h3><p>{note}</p></div>
        </article>)}</div>
        <div className="day-one-exam-callout">
          <div><span><Clock3 size={17} /> ขั้นถัดไป</span><h2>ลองทำแบบทดสอบวันแรก</h2><p>{lesson.questions.length} ข้อ · {lesson.quizMinutes} นาทีแนะนำ · ตัวจับเวลาจะเริ่มเมื่อกดเริ่มข้อที่ 1</p>{answered > 0 && <small>ตอบไว้แล้ว {answered}/{lesson.questions.length} ข้อ สามารถกลับไปทำต่อได้</small>}</div>
          <button className="primary-button" onClick={onQuiz}>{answered > 0 ? "ทำแบบทดสอบต่อ" : "ไปหน้าแบบทดสอบ"} <ArrowRight size={17} /></button>
        </div>
      </section>

      <aside className="day-one-resources" aria-label="สื่อประกอบบทเรียน">
        <h2>สื่อประกอบ</h2>
        <p>บทสรุปอยู่บนหน้านี้ เปิดไฟล์ต้นฉบับเมื่อต้องการดูรายละเอียดเพิ่ม</p>
        <a href={lesson.sourceUrl} target="_blank" rel="noreferrer"><FileText size={19} /><span><strong>แพ็กเนื้อหาใน Drive</strong><small>สไลด์และไฟล์ต้นฉบับ</small></span><ArrowRight size={16} /></a>
        {lesson.audioUrl && <a href={lesson.audioUrl} target="_blank" rel="noreferrer"><Headphones size={19} /><span><strong>เสียงทบทวน</strong><small>เปิดฟังเพิ่มเติม</small></span><ArrowRight size={16} /></a>}
      </aside>
    </div>
  </div>;
}
