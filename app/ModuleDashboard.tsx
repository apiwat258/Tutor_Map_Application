"use client";

import Link from "next/link";
import { BookOpen, Brain, Database, GraduationCap, Languages, Laptop, Stethoscope } from "lucide-react";
import { courses } from "@/lib/catalog";

const moduleInfo: Record<string, { days: number; label: string; icon: typeof BookOpen }> = {
  dp900: { days: 2, label: "ข้อมูลและ Azure", icon: Database },
  it_fundamentals: { days: 2, label: "พื้นฐาน IT", icon: Laptop },
  ai_fundamentals: { days: 2, label: "พื้นฐาน AI", icon: Brain },
  toeic: { days: 2, label: "ภาษาอังกฤษ", icon: Languages },
  nl: { days: 1, label: "แพทย์", icon: Stethoscope },
  hsk4: { days: 2, label: "ภาษาจีน", icon: Languages },
};

export function ModuleDashboard({ learnerId, learnerName, onOpenCourse }: { learnerId: string; learnerName: string; onOpenCourse: (courseId: string) => void }) {
  const modules = courses.filter((course) => course.learnerId === learnerId && !("sample" in course && course.sample));
  const samples = learnerId === "sister"
    ? []
    : courses.filter((course) => course.learnerId === learnerId && "sample" in course && course.sample);
  return <div className="dashboard-page">
    <header className="dashboard-hero"><span className="eyebrow">LEARNING MODULE</span><h1>เลือกวิชาที่จะทดสอบ</h1><p>สวัสดี {learnerName} {learnerId === "sister" ? "เริ่มจากแบบประเมินก่อนเรียน HSK 4 แล้วใช้ผลเลือกหัวข้อที่จะทวน" : "เปิดแบบทดสอบ จับเวลา แล้วใช้ผลที่บันทึกไว้วางแผนเรียนและโจทย์ครั้งถัดไป"}</p><span className="dashboard-count"><GraduationCap size={17} /> {modules.length} โมดูลพร้อมเรียน</span><div className="dashboard-hero-links"><Link className="dashboard-builder-link" href="/exams">ดูและทำแบบทดสอบของฉัน</Link><Link className="dashboard-guide-link" href="/guide">อ่านคู่มือการใช้งาน</Link></div></header>
    <div className="module-section-head dashboard-head"><div><span className="eyebrow">YOUR COURSES</span><h2>โมดูลของคุณ</h2></div><small>เริ่มจากวิชาที่ต้องการได้เลย</small></div>
    <div className="module-grid">{modules.map((course) => {
      const info = moduleInfo[course.id] ?? { days: 1, label: "บทเรียน", icon: BookOpen };
      const Icon = info.icon;
      return <button key={course.id} className={`module-tile ${course.accent}`} onClick={() => onOpenCourse(course.id)}><span className="module-tile-icon"><Icon size={25} /></span><span className="module-tile-label">{info.label}</span><strong>{course.title}</strong><span className="module-tile-description">{course.description}</span><span className="module-tile-footer"><span>{info.days} วันเรียน</span><span>{course.id === "hsk4" ? "เปิดโมดูล" : "ดูแผนการเรียน"}</span></span></button>;
    })}</div>
    {samples.length > 0 && <details className="sample-exams module-samples"><summary>ชุดสาธิตรูปแบบข้อสอบ <span>เลือกลองแยกจากโมดูล</span></summary><div className="format-grid">{samples.map((course) => <button key={course.id} className="format-card" onClick={() => onOpenCourse(course.id)}><BookOpen size={20} /><span><strong>{course.title}</strong><small>{course.description}</small></span></button>)}</div></details>}
  </div>;
}
