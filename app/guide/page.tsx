import type { Metadata } from "next";
import ReactMarkdown from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import guideSource from "@/docs/USER_GUIDE_TH.md?raw";
import "./style.css";

export const metadata: Metadata = {
  title: "คู่มือการใช้งาน — Learning Module",
  description: "วิธีให้ผู้ช่วยสร้างโมดูล จัดแผนเรียน เพิ่มข้อสอบ และเข้าเรียนใน Learning Module",
};

const sections = [
  ["เริ่มแบบเร็ว-บอกผู้ช่วยอย่างไร", "เริ่มแบบเร็ว"],
  ["ระบบทำงานอย่างไร", "ระบบทำงานอย่างไร"],
  ["ต้องเตรียมข้อมูลอะไรบ้าง", "ข้อมูลที่ต้องเตรียม"],
  ["ตัวอย่างข้อความที่ส่งให้ผู้ช่วย", "ตัวอย่างข้อความ"],
  ["วิธีเข้าเรียนและทำแบบทดสอบ", "เข้าเรียนและทำข้อสอบ"],
  ["สร้างโมดูลด้วยตัวเอง", "สร้างโมดูลด้วยตัวเอง"],
  ["ไฟล์ข้อสอบ-csv-และ-json", "ไฟล์ CSV และ JSON"],
  ["ปัญหาที่พบบ่อย", "ปัญหาที่พบบ่อย"],
  ["ข้อมูลสำหรับผู้ช่วยหรือผู้ดูแลระบบ", "ข้อมูลสำหรับผู้ช่วย"],
] as const;

// The Markdown file is also the Git-facing guide. Render it here so the two
// copies cannot drift apart; the page supplies its own title and navigation.
const guide = guideSource
  .replace(/^# คู่มือ Learning Module\s*\r?\n/, "")
  .replace(/^## สารบัญ\s*\r?\n[\s\S]*?(?=^## เริ่มแบบเร็ว:)/m, "");

export default function GuidePage() {
  return <main className="guide-page">
    <header className="guide-topbar">
      <a className="guide-brand" href="/"><span className="guide-mark">L</span><strong>Learning Module</strong></a>
      <a className="guide-home" href="/">กลับหน้าเรียน</a>
    </header>
    <div className="guide-shell">
      <div className="guide-intro">
        <h1>คู่มือการใช้งาน</h1>
        <p>เริ่มเรียน สร้างโมดูล และบอกผู้ช่วยให้จัดแผนได้ในที่เดียว</p>
        <a className="guide-related" href="/guide/exams">คู่มือแบบทดสอบและการนำเข้า</a>
      </div>
      <details className="guide-index">
        <summary>เลือกหัวข้อที่ต้องการอ่าน <span aria-hidden="true">+</span></summary>
        <nav aria-label="สารบัญคู่มือ">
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
      <a className="guide-end-link" href="/">กลับหน้าเรียน</a>
    </div>
  </main>;
}
