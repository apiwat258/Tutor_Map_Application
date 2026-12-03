export const learners = [
  { id: "mark", name: "มาร์ค", initials: "ม", description: "DP-900 · IT · AI · TOEIC · NL" },
  { id: "sister", name: "พี่สาว", initials: "พ", description: "New HSK ระดับ 4" },
] as const;

export const courses = [
  { id: "dp900", learnerId: "mark", title: "Microsoft DP-900", accent: "blue", description: "ความเข้าใจข้อมูลและบริการ Azure" },
  { id: "it_fundamentals", learnerId: "mark", title: "IT Fundamentals", accent: "blue", description: "พื้นฐานคอมพิวเตอร์ เครือข่าย และเว็บ" },
  { id: "ai_fundamentals", learnerId: "mark", title: "AI Fundamentals", accent: "coral", description: "AI, Machine Learning และการใช้อย่างรับผิดชอบ" },
  { id: "toeic", learnerId: "mark", title: "TOEIC", accent: "blue", description: "ฝึกฟังและอ่านภาษาอังกฤษสำหรับการทำงาน" },
  { id: "nl", learnerId: "mark", title: "NL · ใบประกอบวิชาชีพเวชกรรม", accent: "coral", description: "สาธิตโจทย์สำหรับการสอบใบประกอบวิชาชีพเวชกรรมของแพทย์" },
  { id: "hsk4", learnerId: "sister", title: "New HSK ระดับ 4", accent: "coral", description: "ฝึกอ่าน ฟัง ศัพท์ และการใช้ภาษาจีน" },
  { id: "hsk4_formats", learnerId: "sister", title: "ลองรูปแบบ HSK 4 (3.0)", accent: "coral", description: "ฟัง อ่าน เรียงข้อความ และเขียนบนกระดาษ", sample: true },
  { id: "nl_formats", learnerId: "mark", title: "ลองรูปแบบ NL แพทย์", accent: "coral", description: "NL1–2, MEQ ต่อเนื่อง, OSCE และ Long case ฝึกซ้อม", sample: true },
  { id: "dp900_formats", learnerId: "mark", title: "ลองรูปแบบ DP-900", accent: "blue", description: "เลือก ลากวาง คลิกภาพ สถานการณ์ และหน้าจอโต้ตอบ", sample: true },
  { id: "toeic_formats", learnerId: "mark", title: "ลองรูปแบบ TOEIC L&R", accent: "blue", description: "ฟัง Part 1–4 อ่าน Part 5–7 และหลายเอกสาร", sample: true },
] as const;
