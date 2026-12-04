import type { Metadata } from "next";
import Link from "next/link";
import "./style.css";

export const metadata: Metadata = {
  title: "คู่มือการใช้งาน — Learning Module",
  description: "วิธีเข้าเรียน สร้างข้อสอบ ตั้งเวลา นำเข้า CSV ทำข้อสอบ และดูผลใน Learning Module",
};

const formats = [
  ["เลือกคำตอบเดียว", "single", "ใส่ตัวเลือกแล้วกดวงกลมหน้าคำตอบที่ถูก"],
  ["เลือกหลายคำตอบ", "multiple", "ใส่ตัวเลือกแล้วติ๊กคำตอบที่ถูกทุกข้อ"],
  ["อ่านแล้วตอบ", "reading", "ใส่บทอ่านหรือเอกสารในบริบทเพิ่มเติม แล้วสร้างตัวเลือก"],
  ["ฟังแล้วตอบ", "listening", "พิมพ์บทพูดสำหรับเสียงอ่าน หรืออัปโหลดไฟล์เสียง"],
  ["เติมคำ", "fill", "ใส่คำตอบที่ยอมรับได้ทุกแบบ"],
  ["จัดลำดับ", "order", "ใส่ตัวเลือก แล้วเลือกตามลำดับคำตอบที่ถูก"],
  ["จับคู่", "match", "ใส่รายการด้านซ้าย ตัวเลือกด้านขวา และเลือกคู่ให้ครบ"],
  ["คลิกตำแหน่งในภาพ", "hotspot", "อัปโหลดภาพ ลากกรอบพื้นที่ แล้วเลือกพื้นที่คำตอบ"],
  ["หน้าจอโต้ตอบ", "screen", "สร้างช่องบนหน้าจอจำลอง ตัวเลือก และค่าที่ถูกแต่ละช่อง"],
  ["ข้อเขียน", "written", "ใส่โจทย์และเกณฑ์ตรวจทาน ตรวจด้วยคนหลังส่ง"],
  ["เขียนบนกระดาษ", "paper", "ใส่โจทย์และเกณฑ์ หลังส่งถ่ายรูปคำตอบแนบได้"],
  ["สถานีฝึก / รายการตรวจ", "checklist", "ใส่รายการขั้นตอนและเกณฑ์ แล้วตรวจด้วยคน"],
] as const;

const sections = [
  ["start", "เริ่มใช้งาน"], ["roadmap", "เรียนตามแผน"], ["create", "สร้างข้อสอบเอง"],
  ["formats", "รูปแบบข้อสอบ"], ["import", "เพิ่มหลายข้อ"], ["take", "ทำข้อสอบและดูผล"],
  ["storage", "ข้อมูลและข้อควรรู้"],
] as const;

export default function GuidePage() {
  return <main className="guide-page">
    <header className="guide-topbar"><Link className="guide-logo" href="/"><span className="brand-mark small">L</span><strong>Learning Module</strong></Link><Link className="guide-top-link" href="/exams">ไปที่แบบทดสอบ</Link></header>
    <div className="guide-container">
      <div className="guide-hero"><span className="eyebrow">USER GUIDE</span><h1>คู่มือการใช้งาน</h1><p>เริ่มเรียนและสร้างข้อสอบได้เอง โดยไม่ต้องแก้โค้ด เปิดอ่านได้ทั้งคอมพิวเตอร์ iPad และโทรศัพท์</p><div className="guide-hero-actions"><Link className="primary-button" href="/">เริ่มเรียน</Link><Link className="secondary-button" href="/exams">จัดการแบบทดสอบ</Link></div></div>
      <nav className="guide-toc" aria-label="สารบัญคู่มือ">{sections.map(([id, title]) => <a key={id} href={`#${id}`}>{title}</a>)}</nav>
      <div className="guide-layout"><article className="guide-content">
        <section id="start" className="guide-section"><span className="guide-step">01</span><h2>เริ่มใช้งาน</h2><ol><li>เปิด <Link href="/">หน้า Learning Module</Link> แล้วใส่รหัสกลางที่ใช้กับลิงก์นี้</li><li>เลือกผู้เรียน เพื่อให้แบบทดสอบและผลแยกกัน</li><li>เลือกวิชา เช่น DP-900, IT Fundamentals, AI Fundamentals, TOEIC, NL หรือ HSK 4 ตามรายชื่อของผู้เรียน</li><li>เลือกเรียนตามแผนรายวัน หรือเปิดหน้า <Link href="/exams">แบบทดสอบของคุณ</Link> เพื่อสร้างชุดใหม่</li></ol><div className="guide-note"><strong>เริ่มเร็ว:</strong> หากต้องการลองใช้งาน ให้เลือก DP-900 แล้วเปิด Day 1 หรือสร้างแบบทดสอบสั้น ๆ 1–2 ข้อก่อน</div></section>
        <section id="roadmap" className="guide-section"><span className="guide-step">02</span><h2>เรียนตามแผนรายวัน</h2><p>เมื่อเลือกวิชา หน้าโมดูลจะแสดงลำดับวันเรียน เนื้อหา และจำนวนข้อสอบ กด <strong>อ่านเนื้อหา</strong> หรือ <strong>เริ่มแบบทดสอบ</strong> ในวันที่กำลังเรียน</p><ol><li>กดเริ่มข้อสอบเมื่อพร้อม ตัวจับเวลารวมและรายข้อจะเริ่มทำงาน</li><li>เปิดทีละข้อและกดข้อถัดไป ข้อที่ไม่มั่นใจให้ติ๊กไว้ก่อน</li><li>หลังส่งข้อสอบ ค่อยเขียนว่าเข้าใจอะไร คิดอย่างไร และติดตรงไหน</li><li>ดูเฉลย หัวข้อที่ควรทวน และแผนวันถัดไปจากผลของบทเรียนที่เตรียมไว้</li></ol><div className="guide-note"><strong>เวลาของชุดตามแผน:</strong> เป็นเวลาแนะนำ กดพักและทำต่อได้ และระบบไม่บังคับส่งเมื่อเกินเวลา</div></section>
        <section id="create" className="guide-section"><span className="guide-step">03</span><h2>สร้างแบบทดสอบเอง</h2><ol><li>เปิด <Link href="/exams">แบบทดสอบของคุณ</Link> เลือกผู้เรียนและวิชา แล้วกด <strong>สร้างแบบทดสอบ</strong></li><li>ตั้งชื่อชุด คำอธิบาย และ <strong>เวลารวม</strong> เป็นนาที (1–360 นาที)</li><li>เลือกชนิดข้อสอบแล้วกด <strong>เพิ่มข้อ</strong> กรอกหัวข้อ โจทย์ <strong>เวลารายข้อ</strong> เป็นวินาที และเฉลยหรือเกณฑ์ตรวจ</li><li>กด <strong>บันทึก</strong> เพื่อเก็บฉบับร่าง กด <strong>เผยแพร่แบบทดสอบ</strong> เมื่อกรอกครบ</li><li>กลับมาที่รายการแล้วกด <strong>เริ่มทำ</strong> หรือกด <strong>แก้ไข</strong> เพื่อเพิ่มและปรับข้อภายหลัง</li></ol><p>คัดลอก ย้ายขึ้นลง ลบข้อ เพิ่มภาพและเสียง หรือซ่อนชุดเก่าจากรายการได้ หนึ่งชุดมีได้สูงสุด 500 ข้อ</p><div className="guide-note"><strong>เวลาของชุดที่สร้างเอง:</strong> เวลารวมจะนับถอยหลังและส่งอัตโนมัติ หากเลือก “เมื่อหมดเวลารายข้อ ให้เปิดข้อถัดไปอัตโนมัติ” จะย้อนกลับไปข้อก่อนหน้าไม่ได้ และเวลายังเดินต่อเมื่อสลับแอป</div></section>
        <section id="formats" className="guide-section"><span className="guide-step">04</span><h2>รูปแบบข้อสอบที่เพิ่มได้</h2><p>เลือกชนิดข้อจากเมนูในหน้าสร้างข้อสอบ แล้วกรอกช่องที่แสดงตามชนิดนั้น</p><div className="guide-table-wrap"><table><thead><tr><th>รูปแบบ</th><th>รหัส CSV</th><th>ต้องกรอกอะไร</th></tr></thead><tbody>{formats.map(([name, code, help]) => <tr key={code}><td><strong>{name}</strong></td><td><code>{code}</code></td><td>{help}</td></tr>)}</tbody></table></div><p>ทุกข้อกำหนดพาร์ท หัวข้อ ภาพประกอบ เหตุผลเฉลย และเวลาได้ บทอ่านหลายชิ้นหรือกรณีศึกษาอยู่ในหัวข้อ <strong>บริบทเพิ่มเติม</strong></p></section>
        <section id="import" className="guide-section"><span className="guide-step">05</span><h2>เพิ่มหลายข้อด้วย CSV หรือ JSON</h2><ol><li>ในหน้าสร้างข้อสอบ กด <strong>ดาวน์โหลดแม่แบบ CSV</strong></li><li>เปิดไฟล์ด้วย Excel หรือโปรแกรมตาราง หนึ่งแถวคือหนึ่งข้อ</li><li>ใส่ <code>kind</code>, <code>topic</code>, <code>prompt</code> และ <code>seconds</code> ให้ครบ ตัวเลือกใน <code>options</code> คั่นด้วย <code>|</code> เช่น <code>แดง|เขียว|น้ำเงิน</code></li><li>ช่อง <code>correct</code> ใช้ <code>A</code> สำหรับคำตอบเดียว หรือ <code>A|C</code> สำหรับหลายคำตอบ</li><li>บันทึกเป็น CSV แล้วกด <strong>นำเข้า CSV / JSON</strong> ตรวจโจทย์ที่เข้ามา จากนั้นกด <strong>บันทึก</strong> หรือ <strong>เผยแพร่</strong></li></ol><p>ถ้ามีภาพ เสียง หน้าจอโต้ตอบ หรือโจทย์ซับซ้อน การเพิ่มผ่านแบบฟอร์มทีละข้อจะง่ายกว่า ส่วนปุ่ม <strong>สำรองชุดข้อสอบเป็น JSON</strong> ใช้เก็บและนำเข้าข้อสอบทุกชนิดได้</p><div className="guide-note"><strong>สำคัญ:</strong> หลังนำเข้าไฟล์ ข้อสอบยังอยู่ในหน้าที่กำลังแก้ ต้องกดบันทึกก่อนออก</div></section>
        <section id="take" className="guide-section"><span className="guide-step">06</span><h2>ทำข้อสอบ ดูผล และตรวจคำตอบ</h2><ol><li>กด <strong>เริ่มทำ</strong> ข้อสอบจะเปิดทีละข้อ ตัวจับเวลารวมอยู่ด้านบน และเวลารายข้ออยู่เหนือโจทย์</li><li>ตอบแล้วกด <strong>เปิดข้อถัดไป</strong> หากไม่มั่นใจให้ติ๊ก “ข้อนี้ไม่มั่นใจ / เดา”</li><li>เมื่อส่งแล้ว จดเหตุผลของข้อที่ติ๊กไว้ได้โดยไม่เสียเวลาสอบ</li><li>หน้าแสดงผลจะบอกคะแนนที่ตรวจอัตโนมัติ หัวข้อที่ควรทวน และรายละเอียดรายข้อ</li><li>ข้อเขียน ข้อกระดาษ และรายการตรวจ ใช้เกณฑ์ตรวจแล้วกด <strong>ผ่านเกณฑ์ฝึก</strong> หรือ <strong>ต้องฝึกเพิ่ม</strong> พร้อมบันทึกความเห็น ข้อกระดาษแนบภาพหลังส่งได้</li></ol><p>กลับมาดูรอบก่อนโดยกด <strong>ผลย้อนหลัง</strong> ในรายการแบบทดสอบ หากออกจากข้อสอบที่สร้างเองก่อนส่ง ให้เปิดรอบที่ขึ้นว่า <strong>ทำต่อ</strong></p></section>
        <section id="storage" className="guide-section"><span className="guide-step">07</span><h2>ข้อมูลและข้อควรรู้</h2><ul><li>ข้อสอบ คำตอบ ผลสอบ และโน้ตเก็บในฐานข้อมูลของ Site ส่วนภาพและเสียงที่อัปโหลดเก็บในพื้นที่ไฟล์ของ Site จึงเปิดต่อจากอุปกรณ์อื่นได้ด้วยลิงก์เดิม</li><li>ผู้เรียนใช้รหัสเข้าร่วมกัน โปรดเลือกชื่อผู้เรียนให้ถูกก่อนทำหรือสร้างข้อสอบ</li><li>ชุดตามแผนรายวันนำผลไปจัดหัวข้อทวนและแผนวันถัดไปได้ ส่วนชุดที่สร้างเองแสดงหัวข้อที่ควรทวน แต่ยังไม่ส่งผลไปสร้างแผนวันถัดไปอัตโนมัติ</li><li>ไฟล์สำหรับ Anki ดาวน์โหลดได้จากหน้าผลของชุดตามแผนรายวัน เมื่อมีข้อที่นำไปทำการ์ดได้</li><li>หากเปิดไฟล์เสียงไม่ได้ ให้ตรวจเสียงเครื่องหรือใช้บทพูดที่ผู้สร้างข้อสอบใส่ไว้ ข้อที่ใช้เสียงอ่านอัตโนมัติขึ้นกับความสามารถของเบราว์เซอร์</li></ul></section>
      </article><aside className="guide-aside"><h2>ทางลัด</h2><Link href="/">เปิดหน้าเรียน</Link><Link href="/exams">สร้างหรือทำข้อสอบ</Link><p>เปิดคู่มือนี้กลับมาได้จากหน้าเรียนและหน้าจัดการข้อสอบ</p><div className="guide-aside-note">คู่มือนี้อธิบายการทำงานของเวอร์ชันปัจจุบัน โดยเฉพาะความต่างของตัวจับเวลาสองประเภท</div></aside></div>
    </div>
  </main>;
}
