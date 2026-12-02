export type Question = { id: string; topic: string; prompt: string; passage?: string; options: string[]; answer: number; explanation: string };
export type Lesson = { day: number; title: string; subtitle: string; duration: number; sourceUrl: string; contentUrl?: string; audioUrl?: string; intro: string; notes: string[]; questions: Question[] };

export const lessons: Record<string, Lesson[]> = {
  hsk4: [
    { day: 1, title: "จับจุดอ่อนจากการอ่าน", subtitle: "การนัดหมาย เหตุผล และเวลา", duration: 120,
      sourceUrl: "https://drive.google.com/drive/folders/1ED2kAVEb5-_oYetoAb8aY10OhfixslSm",
      contentUrl: "https://drive.google.com/file/d/1sRy7Ahs29w1eaKQSsfQfZ6MNS_BhKGV2/preview",
      audioUrl: "https://drive.google.com/file/d/1TNW9BdKGjRAM7JMGvj-3f5p_WJQoDbI9/view?usp=drivesdk",
      intro: "ลองตอบส่วนอ่านก่อนเปิดเฉลย จากนั้นเปิดแพ็กต้นฉบับเพื่อฝึกฟังด้วยเสียงจริง แล้วจดข้อที่เดาหรือยังไม่เข้าใจ",
      notes: ["อ่านเหตุการณ์ตามลำดับ: เวลาเดิม → เวลาเปลี่ยนครั้งแรก → เวลาที่ตกลงสุดท้าย คำว่า 原来, 改为 และ 最后 ช่วยบอกลำดับ", "ข้อถามเรื่องเวลามาถึงต้องคำนวณจากเวลานัด: นัด 10 โมง ขอให้มาก่อน 10 นาที จึงถึง 9:50", "ในข้อความยาว ให้หาประโยคที่ระบุเหตุผลหรือเงื่อนไขก่อนเลือกคำตอบ อย่าเลือกจากคำที่คุ้นเพียงคำเดียว"],
      questions: [
        { id: "h1q1", topic: "ลำดับเวลา", passage: "林女士原来预约了周三下午两点的咨询。工作人员通知她，咨询时间改为下午四点。林女士四点有别的安排，问能不能换到周四上午。工作人员查过时间后，同意改到周四十点，并请她提前十分钟到达。", prompt: "最后确认的咨询时间是什么？", options: ["周三两点", "周三四点", "周四十点", "周四九点"], answer: 2, explanation: "ตกลงครั้งสุดท้ายเป็นวันพฤหัสบดี 10 โมง (周四十点)" },
        { id: "h1q2", topic: "เหตุผล", prompt: "林女士为什么不能接受第一次调整后的时间？", options: ["她四点另有安排", "她要参加会议", "她忘了预约", "她找不到地址"], answer: 0, explanation: "ข้อความระบุว่าเธอมีธุระอื่นตอน 4 โมง" },
        { id: "h1q3", topic: "ลำดับเวลา", prompt: "工作人员希望她几点到达？", options: ["九点四十", "九点五十", "十点", "十点十分"], answer: 1, explanation: "นัด 10 โมงและขอให้มาก่อน 10 นาที จึงเป็น 9:50" },
        { id: "h1q4", topic: "อ่านจับใจความ", passage: "一家图书馆过去只在工作日开放。为了方便上班族，图书馆决定从下个月起增加周六服务。由于工作人员有限，周六只开放一楼，借书服务也比平时提前一小时结束。如果使用人数持续增加，他们会考虑延长周末的开放时间。", prompt: "增加周六服务主要是为了谁？", options: ["工作人员", "上班族", "小学生", "游客"], answer: 1, explanation: "เพื่ออำนวยความสะดวกให้คนทำงาน (上班族)" },
        { id: "h1q5", topic: "เงื่อนไข", prompt: "关于周六，哪项正确？", options: ["所有楼层开放", "借书服务更早结束", "只允许还书", "不需要工作人员"], answer: 1, explanation: "บริการยืมหนังสือเลิกเร็วกว่าวันปกติหนึ่งชั่วโมง" },
        { id: "h1q6", topic: "เงื่อนไข", prompt: "什么情况下图书馆会考虑延长周末开放时间？", options: ["工作人员减少", "使用人数持续增加", "图书价格降低", "工作日关闭"], answer: 1, explanation: "จะพิจารณาขยายเวลาเมื่อจำนวนผู้ใช้เพิ่มขึ้นต่อเนื่อง" },
      ] },
    { day: 2, title: "สื่อสารเรื่องคนให้แม่นยำ", subtitle: "บุคลิก ความสัมพันธ์ และหน้าที่", duration: 120,
      sourceUrl: "https://drive.google.com/drive/folders/1HIWn4YLIBL-Z0Gwle7Dkt06QoIoNsQEs",
      contentUrl: "https://drive.google.com/file/d/1PLYZVZ4tD_Gg54ZnOm8Xu09h5LEGbE_n/preview",
      audioUrl: "https://drive.google.com/file/d/1ApCn0DGLI-e2UHDC_ipLQOvgIaF-X7DE/view?usp=drivesdk",
      intro: "ทวนจุดที่พลาดเมื่อวานก่อน แล้วเปิดบทเรียน Day 2 ใน Drive แบบฝึกสั้นด้านล่างช่วยตรวจศัพท์หลังเรียน",
      notes: ["负责 = รับผิดชอบ ใช้กับงานหรือหน้าที่", "误会 = เข้าใจผิด จัดเป็นเหตุการณ์หรือความเข้าใจที่คลาดเคลื่อน", "耐心 = ความอดทน/อดทน ใช้บรรยายวิธีรับมือกับคนหรือปัญหา"],
      questions: [
        { id: "h2q1", topic: "ศัพท์", prompt: "负责 ใกล้กับความหมายใดที่สุด?", options: ["รับผิดชอบ", "เข้าใจผิด", "ติดต่อ", "อดทน"], answer: 0, explanation: "负责 หมายถึงรับผิดชอบ" },
        { id: "h2q2", topic: "ศัพท์", prompt: "误会 ใกล้กับความหมายใดที่สุด?", options: ["นัดหมาย", "เข้าใจผิด", "ช่วยเหลือ", "ยืนยัน"], answer: 1, explanation: "误会 หมายถึงเข้าใจผิด" },
        { id: "h2q3", topic: "ศัพท์", prompt: "耐心 ใช้บรรยายคุณสมบัติใด?", options: ["ความอดทน", "ความเร็ว", "ความสูง", "ความเหนื่อย"], answer: 0, explanation: "耐心 หมายถึงอดทน/มีความอดทน" },
      ] },
  ],
  dp900: [
    { day: 1, title: "พื้นฐานข้อมูลและวัดจุดเริ่ม", subtitle: "Core data concepts · แบบประเมินก่อนเรียน", duration: 60,
      sourceUrl: "https://drive.google.com/drive/folders/1W2-jDTCCJCJ_IHuriveJW8RPfJP237oV",
      contentUrl: "https://drive.google.com/file/d/17NMg_-lUJRFtmAFKE6UiMXF1MAyul7v5/preview",
      audioUrl: "https://drive.google.com/file/d/14mYxZNDZnKY_WVHca_Cf3eVIfHDgHbN_/view?usp=drivesdk",
      intro: "ลองตอบก่อนเปิดเนื้อหาเพื่อเห็นพื้นฐานจริง จากนั้นอ่านเนื้อหาและตรวจเหตุผล แพ็ก Drive มีสไลด์ แบบทดสอบฉบับเต็ม เสียงทบทวน และเฉลย",
      notes: ["Structured data มี schema ชัด เช่น ตารางยอดขายที่แต่ละแถวมีคอลัมน์เดียวกัน; semi-structured มีโครงสร้างยืดหยุ่น เช่น JSON", "Transactional workload เน้นบันทึก/แก้ธุรกรรมแต่ละรายการ ส่วน analytical workload เน้นรวมข้อมูลเพื่อหาความหมายหรือแนวโน้ม", "Data Engineer มักเตรียมและเคลื่อนย้ายข้อมูล, Data Analyst ใช้ข้อมูลเพื่อตอบคำถามและสื่อสารผล"],
      questions: [
        { id: "d1q1", topic: "ชนิดข้อมูล", prompt: "รายการขายในตารางที่มีคอลัมน์รหัสสินค้า วันที่ และจำนวน เป็นข้อมูลแบบใด?", options: ["Structured", "Semi-structured", "Unstructured", "Streaming"], answer: 0, explanation: "ข้อมูลมี schema และคอลัมน์ชัดเจน จึงเป็น structured data" },
        { id: "d1q2", topic: "ชนิดข้อมูล", prompt: "ไฟล์ JSON ที่แต่ละรายการมี field เพิ่มต่างกันได้ เป็นข้อมูลแบบใด?", options: ["Structured", "Semi-structured", "Unstructured", "Relational"], answer: 1, explanation: "JSON มีโครงสร้าง key-value แต่ยืดหยุ่นเรื่อง field จึงเป็น semi-structured" },
        { id: "d1q3", topic: "Workload", prompt: "ระบบรับคำสั่งซื้อทีละรายการและอัปเดตยอดคงเหลือทันทีเป็น workload แบบใด?", options: ["Analytical", "Transactional", "Batch analytics", "Data warehousing"], answer: 1, explanation: "การบันทึกและแก้รายการธุรกรรมแต่ละรายการเป็น transactional workload" },
        { id: "d1q4", topic: "Workload", prompt: "ดูแนวโน้มยอดขายย้อนหลังหลายปีจากข้อมูลจำนวนมากเป็น workload แบบใด?", options: ["Transactional", "Analytical", "Operational logging", "File serving"], answer: 1, explanation: "การรวมและวิเคราะห์ข้อมูลย้อนหลังเป็น analytical workload" },
        { id: "d1q5", topic: "บทบาท", prompt: "ใครมักสร้าง pipeline เพื่อรวบรวมและแปลงข้อมูลเข้าสู่ระบบวิเคราะห์?", options: ["Data Engineer", "Data Analyst", "End user", "App designer"], answer: 0, explanation: "Data Engineer ดูแลการเคลื่อนย้ายและแปลงข้อมูล" },
      ] },
    { day: 2, title: "รูปแบบข้อมูลและการเลือกใช้", subtitle: "Structured · semi-structured · unstructured", duration: 60,
      sourceUrl: "https://drive.google.com/file/d/1J8ctwtNcpSXsqWoKWc1YMLiwT1NyRuK-/view?usp=drivesdk",
      intro: "เริ่มจากทวนจุดผิด Day 1 แล้วเปรียบเทียบข้อมูลตาราง JSON และไฟล์ภาพ/เสียง ก่อนเลือกวิธีเก็บตามโจทย์",
      notes: ["CSV แบบคอลัมน์สม่ำเสมอเป็น structured; JSON มักเป็น semi-structured; ภาพ/เสียงตัวไฟล์เป็น unstructured", "เลือกวิธีเก็บตามความสัมพันธ์และวิธีใช้ข้อมูล: ข้อมูลที่มีคีย์และข้อกำหนดความถูกต้องชัดเหมาะให้พิจารณาฐานข้อมูลเชิงสัมพันธ์", "อธิบายเหตุผลของตัวเลือกที่ไม่เหมาะด้วย จะช่วยแยกโจทย์สถานการณ์ได้แม่นขึ้น"],
      questions: [
        { id: "d2q1", topic: "ชนิดข้อมูล", prompt: "ภาพถ่ายสินค้าโดยไม่มี metadata ที่กำหนดเป็นคอลัมน์ จัดเป็นข้อมูลแบบใด?", options: ["Structured", "Semi-structured", "Unstructured", "Relational"], answer: 2, explanation: "ตัวภาพเองไม่มี schema แบบตาราง จึงเป็น unstructured" },
        { id: "d2q2", topic: "ชนิดข้อมูล", prompt: "CSV ที่ทุกแถวใช้คอลัมน์เดียวกันเหมาะกับคำอธิบายใด?", options: ["Structured", "Unstructured", "Binary only", "Streaming only"], answer: 0, explanation: "คอลัมน์สม่ำเสมอเป็นรูปแบบข้อมูลมีโครงสร้าง" },
        { id: "d2q3", topic: "การเลือกใช้", prompt: "ข้อมูลลูกค้ามีความสัมพันธ์ชัดและต้องตรวจความถูกต้องของรายการ ควรเริ่มพิจารณาอะไร?", options: ["Relational database", "ไฟล์เสียง", "ภาพนิ่ง", "ข้อความล้วน"], answer: 0, explanation: "ฐานข้อมูลเชิงสัมพันธ์เหมาะกับข้อมูลที่มี relation และ constraints ชัด" },
      ] },
  ],
};

export function lessonFor(courseId: string, day: number) { return lessons[courseId]?.find((lesson) => lesson.day === day); }
