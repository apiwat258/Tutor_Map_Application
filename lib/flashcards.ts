import type { Question } from "./assessment";

export const decks = [
  { id: "dp900", learnerId: "mark", title: "DP-900", description: "แนวคิดข้อมูลและ Azure", tone: "blue" },
  { id: "it_fundamentals", learnerId: "mark", title: "IT Fundamentals", description: "คอมพิวเตอร์และเว็บ", tone: "blue" },
  { id: "ai_fundamentals", learnerId: "mark", title: "AI Fundamentals", description: "แนวคิด AI และการใช้อย่างรับผิดชอบ", tone: "coral" },
  { id: "nl", learnerId: "mark", title: "NL แพทย์", description: "ศัพท์และแนวคิดพื้นฐาน", tone: "coral" },
  { id: "toeic", learnerId: "mark", title: "TOEIC", description: "ศัพท์และไวยากรณ์", tone: "blue" },
  { id: "hsk4", learnerId: "sister", title: "HSK 4", description: "คำศัพท์และประโยคจีน", tone: "coral" },
] as const;

export type DeckId = (typeof decks)[number]["id"];
export type ReviewRating = "again" | "hard" | "good" | "easy";

// Review cards are text-only. Keep the full prompt context or leave the question in the exam review.
export function examCardFront(question: Question): string | null {
  if (question.imageUrl || question.kind === "hotspot" || question.kind === "screen") return null;
  const text = [
    question.caseStudy && `${question.caseStudy.title}:\n${question.caseStudy.sections.map((section) => `${section.title}: ${section.text}`).join("\n")}`,
    question.passage && `บทอ่าน:\n${question.passage}`,
    question.passages?.length && question.passages.map((passage) => `${passage.title}:\n${passage.text}`).join("\n\n"),
    question.audioText && `บทพูด:\n${question.audioText}`,
    question.prompt,
    question.items?.length && `รายการ:\n${question.items.map((item, index) => `${index + 1}. ${item}`).join("\n")}`,
    question.options?.length && `ตัวเลือก:\n${question.options.map((item, index) => `${String.fromCharCode(65 + index)}. ${item}`).join("\n")}`,
  ].filter(Boolean).join("\n\n");
  return text && text.length <= 500 ? text : null;
}

export function deckForCourse(courseId: string): DeckId | null {
  if (courseId === "it_fundamentals") return "it_fundamentals";
  if (courseId === "ai_fundamentals") return "ai_fundamentals";
  if (courseId.startsWith("hsk4")) return "hsk4";
  if (courseId.startsWith("dp900")) return "dp900";
  if (courseId.startsWith("nl")) return "nl";
  if (courseId.startsWith("toeic")) return "toeic";
  return null;
}

export const starterCards: Record<DeckId, { front: string; back: string }[]> = {
  it_fundamentals: [
    { front: "RAM กับ SSD ต่างกันอย่างไร?", back: "RAM เก็บข้อมูลที่กำลังใช้งานชั่วคราว ส่วน SSD เก็บไฟล์ระยะยาว" },
    { front: "ระบบปฏิบัติการทำหน้าที่อะไร?", back: "จัดการทรัพยากรเครื่องและช่วยให้แอปใช้ฮาร์ดแวร์ได้" },
    { front: "เว็บเบราว์เซอร์ทำอะไรเมื่อเปิด URL?", back: "ส่งคำขอไปยังเว็บเซิร์ฟเวอร์ แล้วแสดงข้อมูลที่ได้รับกลับมา" },
    { front: "DNS ใช้เพื่ออะไร?", back: "ช่วยจับคู่ชื่อโดเมนกับที่อยู่ของปลายทางบนเครือข่าย" },
  ],
  ai_fundamentals: [
    { front: "Machine Learning คืออะไร?", back: "แนวทางที่ฝึกโมเดลให้เรียนรูปแบบจากข้อมูล" },
    { front: "ทำไมต้องแยกข้อมูลทดสอบ?", back: "เพื่อประเมินโมเดลกับข้อมูลที่ไม่เคยเห็นระหว่างฝึก" },
    { front: "Generative AI ต้องตรวจอะไรหลังได้คำตอบ?", back: "ตรวจข้อเท็จจริงและบริบท เพราะคำตอบที่ดูมั่นใจอาจผิด" },
    { front: "Prompt ที่ดีควรระบุอะไร?", back: "งาน บริบท รูปแบบคำตอบ และข้อจำกัดที่ต้องการ" },
  ],
  hsk4: [
    { front: "免费 (miǎnfèi)", back: "ฟรี · 这本书是免费的。= หนังสือเล่มนี้ฟรี" },
    { front: "打扰 (dǎrǎo)", back: "รบกวน · 不好意思，打扰一下。= ขอโทษที่รบกวน" },
    { front: "提前 (tíqián)", back: "ล่วงหน้า / ก่อนกำหนด · 请提前告诉我。= กรุณาบอกฉันล่วงหน้า" },
    { front: "虽然…但是…", back: "แม้ว่า…แต่… · 虽然很忙，但是她每天都学习。" },
  ],
  nl: [
    { front: "Cardiac output คำนวณอย่างไร?", back: "Stroke volume × Heart rate" },
    { front: "การส่งต่อเคสควรแยกข้อมูลอย่างไร?", back: "แยกข้อมูลที่ทราบ ข้อมูลที่ยังไม่ทราบ และสิ่งที่ต้องประเมินต่อ" },
    { front: "MEQ ย่อมาจากอะไร?", back: "Modified Essay Question · ข้อเขียนตอบตามสถานการณ์และเหตุผล" },
    { front: "OSCE เน้นประเมินอะไร?", back: "การแสดงทักษะในสถานีสอบ โดยผู้ประเมินสังเกตการปฏิบัติจริง" },
  ],
  dp900: [
    { front: "Structured data คืออะไร?", back: "ข้อมูลที่มีโครงสร้างแน่นอน เช่น ตารางที่ทุกแถวใช้คอลัมน์เดียวกัน" },
    { front: "ตัวอย่าง unstructured data", back: "ไฟล์ภาพและไฟล์เสียง" },
    { front: "Relational database จัดข้อมูลอย่างไร?", back: "เป็นตารางที่เชื่อมความสัมพันธ์กันด้วยคีย์" },
    { front: "Analytics workload ใช้เพื่ออะไร?", back: "วิเคราะห์และสรุปข้อมูลเพื่อหาแนวโน้มหรือช่วยตัดสินใจ" },
  ],
  toeic: [
    { front: "The report ___ ready by Friday.", back: "will be · ใช้ will + กริยารูปปกติ" },
    { front: "Where is the meeting? ต้องตอบข้อมูลชนิดใด?", back: "สถานที่ เช่น In room four." },
    { front: "reopen แปลว่าอะไร?", back: "เปิดอีกครั้ง" },
    { front: "Part 7 ของ TOEIC L&R วัดอะไร?", back: "อ่านเอกสารแล้วตอบคำถามจากข้อมูลในเอกสาร" },
  ],
};

export type ScheduleState = { intervalDays: number; ease: number; repetitions: number; lapses: number };

// A small Anki-style scheduler. Intervals are deliberately simple and predictable.
export function scheduleReview(state: ScheduleState, rating: ReviewRating, now = new Date()) {
  let intervalDays = state.intervalDays;
  let ease = state.ease;
  let repetitions = state.repetitions;
  let lapses = state.lapses;
  let delayMs: number;
  if (rating === "again") {
    repetitions = 0;
    intervalDays = 0;
    ease = Math.max(130, ease - 20);
    lapses += 1;
    delayMs = 10 * 60_000;
  } else {
    repetitions += 1;
    if (rating === "hard") {
      ease = Math.max(130, ease - 15);
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
    } else if (rating === "easy") {
      ease = Math.min(350, ease + 15);
      intervalDays = intervalDays === 0 ? 4 : Math.max(intervalDays + 1, Math.round(intervalDays * ease / 100 * 1.3));
    } else {
      intervalDays = intervalDays === 0 ? 1 : repetitions === 2 ? 3 : Math.max(intervalDays + 1, Math.round(intervalDays * ease / 100));
    }
    delayMs = intervalDays * 86_400_000;
  }
  return { intervalDays, ease, repetitions, lapses, dueAt: new Date(now.getTime() + delayMs).toISOString() };
}
