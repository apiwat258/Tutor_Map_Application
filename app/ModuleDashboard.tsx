"use client";

import Link from "next/link";
import { BookOpen, FileText } from "lucide-react";
import { courses } from "@/lib/catalog";

type Props = {
  learnerId: string;
  learnerName: string;
  lessonCounts: Record<string, number>;
  onOpenCourse: (courseId: string) => void;
};

export function ModuleDashboard({ learnerId, learnerName, lessonCounts, onOpenCourse }: Props) {
  const modules = courses.filter((course) => course.learnerId === learnerId && lessonCounts[course.id] > 0);
  return <div className="dashboard-page">
    <header className="dashboard-hero">
      <h1>บทเรียนของ{learnerName}</h1>
      {modules.length === 0 && <p>ยังไม่มีบทเรียนในพื้นที่นี้</p>}
      <p>สร้างชุดข้อสอบเองหรือนำเข้าไฟล์ CSV / JSON เพื่อทำแบบทดสอบและดูผลได้</p>
      <div className="dashboard-hero-links">
        <Link className="dashboard-builder-link" href="/exams"><FileText size={17} /> สร้างหรือจัดการข้อสอบ</Link>
      </div>
    </header>
    {modules.length > 0 && <div className="module-grid">{modules.map((course) => (
      <button key={course.id} className={`module-tile ${course.accent}`} onClick={() => onOpenCourse(course.id)}>
        <span className="module-tile-icon"><BookOpen size={25} /></span>
        <strong>{course.title}</strong>
        <span className="module-tile-description">{course.description}</span>
        <span className="module-tile-footer">{lessonCounts[course.id]} วันเรียน</span>
      </button>
    ))}</div>}
  </div>;
}
