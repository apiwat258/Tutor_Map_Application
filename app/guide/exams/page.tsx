import type { Metadata } from "next";
import ReactMarkdown from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import guideSource from "@/docs/EXAM_GUIDE_TH.md?raw";
import "../style.css";

export const metadata: Metadata = {
  title: "คู่มือแบบทดสอบ — Learning Module",
  description: "วิธีให้ผู้ช่วยจัดแบบทดสอบ โครงสร้าง JSON และ CSV พร้อมตัวอย่างและวิธีแก้ปัญหา",
};

const sections = [
  ["เริ่มสั่งผู้ช่วย", "เริ่มสั่งผู้ช่วย"],
  ["วิธีนำเข้า", "วิธีนำเข้า"],
  ["โครงสร้าง-json", "โครงสร้าง JSON"],
  ["ชนิดข้อสอบและตัวอย่าง", "ชนิดข้อสอบและตัวอย่าง"],
  ["โครงสร้าง-csv", "โครงสร้าง CSV"],
  ["การตั้งเวลาและการผ่าน", "การตั้งเวลาและการผ่าน"],
  ["เสียงและรูปภาพ", "เสียงและรูปภาพ"],
  ["ตรวจสอบและแก้ปัญหา", "ตรวจสอบและแก้ปัญหา"],
  ["ตัวอย่างสำหรับผู้ช่วย", "ตัวอย่างสำหรับผู้ช่วย"],
] as const;

const guide = guideSource.replace(/^# คู่มือแบบทดสอบและการนำเข้าข้อสอบ\s*\r?\n/, "");

export default function ExamGuidePage() {
  return <main className="guide-page">
    <header className="guide-topbar">
      <a className="guide-brand" href="/"><span className="guide-mark">L</span><strong>Learning Module</strong></a>
      <a className="guide-home" href="/guide">คู่มือหลัก</a>
    </header>
    <div className="guide-shell">
      <div className="guide-intro">
        <h1>คู่มือแบบทดสอบ</h1>
        <p>วิธีสั่งผู้ช่วย เตรียมข้อสอบ และตรวจการนำเข้า</p>
      </div>
      <details className="guide-index">
        <summary>เลือกหัวข้อที่ต้องการอ่าน <span aria-hidden="true">+</span></summary>
        <nav aria-label="สารบัญคู่มือแบบทดสอบ">
          {sections.map(([id, title]) => <a href={`#${id}`} key={id}>{title}</a>)}
        </nav>
      </details>
      <article className="guide-content">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSlug]}
          components={{
            table: ({ node: _node, ...props }) => <div className="guide-table-wrap"><table {...props} /></div>,
          }}
        >{guide}</ReactMarkdown>
      </article>
      <a className="guide-end-link" href="/guide">กลับคู่มือหลัก</a>
    </div>
  </main>;
}
