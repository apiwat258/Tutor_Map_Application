export const learners = [
  { id: "mark", name: "มาร์ค", initials: "ม", description: "DP-900 และ NL ใบประกอบวิชาชีพเวชกรรม" },
  { id: "sister", name: "พี่สาว", initials: "พ", description: "New HSK ระดับ 4" },
] as const;

export const courses = [
  { id: "dp900", learnerId: "mark", title: "Microsoft DP-900", accent: "blue", description: "ความเข้าใจข้อมูลและบริการ Azure" },
  { id: "nl", learnerId: "mark", title: "NL · ใบประกอบวิชาชีพเวชกรรม", accent: "coral", description: "สาธิตโจทย์สำหรับการสอบใบประกอบวิชาชีพเวชกรรมของแพทย์" },
  { id: "hsk4", learnerId: "sister", title: "New HSK ระดับ 4", accent: "coral", description: "ฝึกอ่าน ฟัง ศัพท์ และการใช้ภาษาจีน" },
] as const;
