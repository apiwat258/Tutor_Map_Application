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
] as const;
