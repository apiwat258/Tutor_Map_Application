import type { Question } from "@/lib/assessment";
import { formatLessons } from "@/lib/format-content";
import { moduleLessons } from "@/lib/module-content";

export type Lesson = { day: number; title: string; subtitle: string; duration: number; quizMinutes: number; sourceUrl: string; contentUrl?: string; audioUrl?: string; intro: string; notes: string[]; questions: Question[] };

export const lessons: Record<string, Lesson[]> = {
  hsk4: [
    { day: 1, title: "จับจุดอ่อนจากการอ่าน", subtitle: "การนัดหมาย เหตุผล และเวลา", duration: 120, quizMinutes: 18,
      sourceUrl: "https://drive.google.com/drive/folders/1ED2kAVEb5-_oYetoAb8aY10OhfixslSm",
      contentUrl: "https://drive.google.com/file/d/1sRy7Ahs29w1eaKQSsfQfZ6MNS_BhKGV2/preview",
      audioUrl: "https://drive.google.com/file/d/1TNW9BdKGjRAM7JMGvj-3f5p_WJQoDbI9/view?usp=drivesdk",
      intro: "ลองตอบส่วนอ่านก่อนเปิดเฉลย จากนั้นเปิดแพ็กต้นฉบับเพื่อฝึกฟังด้วยเสียงจริง แล้วจดข้อที่เดาหรือยังไม่เข้าใจ",
      notes: ["อ่านเหตุการณ์ตามลำดับ: เวลาเดิม → เวลาเปลี่ยนครั้งแรก → เวลาที่ตกลงสุดท้าย คำว่า 原来, 改为 และ 最后 ช่วยบอกลำดับ", "ข้อถามเรื่องเวลามาถึงต้องคำนวณจากเวลานัด: นัด 10 โมง ขอให้มาก่อน 10 นาที จึงถึง 9:50", "ในข้อความยาว ให้หาประโยคที่ระบุเหตุผลหรือเงื่อนไขก่อนเลือกคำตอบ อย่าเลือกจากคำที่คุ้นเพียงคำเดียว"],
      questions: [
        { id: "h1q1", part: "อ่าน", kind: "reading", topic: "ลำดับเวลา", passage: "林女士原来预约了周三下午两点的咨询。工作人员通知她，咨询时间改为下午四点。林女士四点有别的安排，问能不能换到周四上午。工作人员查过时间后，同意改到周四十点，并请她提前十分钟到达。", prompt: "最后确认的咨询时间是什么？", options: ["周三两点", "周三四点", "周四十点", "周四九点"], answer: 2, explanation: "ตกลงครั้งสุดท้ายเป็นวันพฤหัสบดี 10 โมง (周四十点)" },
        { id: "h1q2", part: "อ่าน", kind: "reading", passage: "林女士原来预约了周三下午两点的咨询。工作人员通知她，咨询时间改为下午四点。林女士四点有别的安排，问能不能换到周四上午。工作人员查过时间后，同意改到周四十点，并请她提前十分钟到达。", topic: "เหตุผล", prompt: "林女士为什么不能接受第一次调整后的时间？", options: ["她四点另有安排", "她要参加会议", "她忘了预约", "她找不到地址"], answer: 0, explanation: "ข้อความระบุว่าเธอมีธุระอื่นตอน 4 โมง" },
        { id: "h1q3", part: "อ่าน", kind: "reading", passage: "林女士原来预约了周三下午两点的咨询。工作人员通知她，咨询时间改为下午四点。林女士四点有别的安排，问能不能换到周四上午。工作人员查过时间后，同意改到周四十点，并请她提前十分钟到达。", topic: "ลำดับเวลา", prompt: "工作人员希望她几点到达？", options: ["九点四十", "九点五十", "十点", "十点十分"], answer: 1, explanation: "นัด 10 โมงและขอให้มาก่อน 10 นาที จึงเป็น 9:50" },
        { id: "h1q4", part: "อ่าน", kind: "reading", topic: "อ่านจับใจความ", passage: "一家图书馆过去只在工作日开放。为了方便上班族，图书馆决定从下个月起增加周六服务。由于工作人员有限，周六只开放一楼，借书服务也比平时提前一小时结束。如果使用人数持续增加，他们会考虑延长周末的开放时间。", prompt: "增加周六服务主要是为了谁？", options: ["工作人员", "上班族", "小学生", "游客"], answer: 1, explanation: "เพื่ออำนวยความสะดวกให้คนทำงาน (上班族)" },
        { id: "h1q5", part: "อ่าน", kind: "reading", passage: "一家图书馆过去只在工作日开放。为了方便上班族，图书馆决定从下个月起增加周六服务。由于工作人员有限，周六只开放一楼，借书服务也比平时提前一小时结束。如果使用人数持续增加，他们会考虑延长周末的开放时间。", topic: "เงื่อนไข", prompt: "关于周六，哪项正确？", options: ["所有楼层开放", "借书服务更早结束", "只允许还书", "不需要工作人员"], answer: 1, explanation: "บริการยืมหนังสือเลิกเร็วกว่าวันปกติหนึ่งชั่วโมง" },
        { id: "h1q6", part: "อ่าน", kind: "reading", passage: "一家图书馆过去只在工作日开放。为了方便上班族，图书馆决定从下个月起增加周六服务。由于工作人员有限，周六只开放一楼，借书服务也比平时提前一小时结束。如果使用人数持续增加，他们会考虑延长周末的开放时间。", topic: "เงื่อนไข", prompt: "什么情况下图书馆会考虑延长周末开放时间？", options: ["工作人员减少", "使用人数持续增加", "图书价格降低", "工作日关闭"], answer: 1, explanation: "จะพิจารณาขยายเวลาเมื่อจำนวนผู้ใช้เพิ่มขึ้นต่อเนื่อง" },
        { id: "h1q7", part: "ฟัง", kind: "listening", topic: "ฟังจับเวลา", prompt: "听录音后回答：他们最后约在几点见面？", audioText: "我们原来约三点见面，但是我四点才下课。那就改成四点半吧。好，四点半见。", options: ["三点", "四点", "四点半", "五点"], answer: 2, explanation: "ประโยคสุดท้ายตกลงพบกันเวลา 4:30 (四点半) เสียงในข้อนี้สร้างด้วยระบบอ่านออกเสียงของเครื่อง", targetSeconds: 90 },
        { id: "h1q8", part: "เขียน", kind: "written", topic: "เรียงประโยค", prompt: "ใช้คำต่อไปนี้แต่งประโยคภาษาจีนให้มีความหมาย: 因为 / 下雨 / 所以 / 我们 / 改天 / 见面", explanation: "ตัวอย่าง: 因为下雨，所以我们改天见面。", rubric: ["ใช้ 因为…所以… แสดงเหตุและผล", "สื่อความว่าเพราะฝนตกจึงเลื่อนนัดพบ", "เรียงคำและใช้ภาษาจีนอ่านเข้าใจได้"], targetSeconds: 180 },
      ] },
    { day: 2, title: "สื่อสารเรื่องคนให้แม่นยำ", subtitle: "บุคลิก ความสัมพันธ์ และหน้าที่", duration: 120, quizMinutes: 10,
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
    { day: 1, title: "พื้นฐานข้อมูลและวัดจุดเริ่ม", subtitle: "Core data concepts · แบบประเมินวันแรก", duration: 60, quizMinutes: 12,
      sourceUrl: "https://drive.google.com/drive/folders/1W2-jDTCCJCJ_IHuriveJW8RPfJP237oV",
      contentUrl: "https://drive.google.com/file/d/17NMg_-lUJRFtmAFKE6UiMXF1MAyul7v5/preview",
      audioUrl: "https://drive.google.com/file/d/14mYxZNDZnKY_WVHca_Cf3eVIfHDgHbN_/view?usp=drivesdk",
      intro: "อ่านแนวคิดพื้นฐานเรื่องชนิดข้อมูล รูปแบบงาน และบทบาทคนทำงานข้อมูล จากนั้นทำแบบทดสอบวันแรกเพื่อดูหัวข้อที่ควรทวนต่อ แพ็ก Drive มีสไลด์ เสียงทบทวน และไฟล์ประกอบ",
      notes: ["Structured data มี schema ชัด เช่น ตารางยอดขายที่แต่ละแถวมีคอลัมน์เดียวกัน; semi-structured มีโครงสร้างยืดหยุ่น เช่น JSON", "Transactional workload เน้นบันทึก/แก้ธุรกรรมแต่ละรายการ ส่วน analytical workload เน้นรวมข้อมูลเพื่อหาความหมายหรือแนวโน้ม", "Data Engineer มักเตรียมและเคลื่อนย้ายข้อมูล, Data Analyst ใช้ข้อมูลเพื่อตอบคำถามและสื่อสารผล"],
      questions: [
        { id: "d1q1", topic: "ชนิดข้อมูล", prompt: "รายการขายในตารางที่มีคอลัมน์รหัสสินค้า วันที่ และจำนวน เป็นข้อมูลแบบใด?", options: ["Structured", "Semi-structured", "Unstructured", "Streaming"], answer: 0, explanation: "ข้อมูลมี schema และคอลัมน์ชัดเจน จึงเป็น structured data" },
        { id: "d1q2", topic: "ชนิดข้อมูล", prompt: "ไฟล์ JSON ที่แต่ละรายการมี field เพิ่มต่างกันได้ เป็นข้อมูลแบบใด?", options: ["Structured", "Semi-structured", "Unstructured", "Relational"], answer: 1, explanation: "JSON มีโครงสร้าง key-value แต่ยืดหยุ่นเรื่อง field จึงเป็น semi-structured" },
        { id: "d1q3", topic: "Workload", prompt: "ระบบรับคำสั่งซื้อทีละรายการและอัปเดตยอดคงเหลือทันทีเป็น workload แบบใด?", options: ["Analytical", "Transactional", "Batch analytics", "Data warehousing"], answer: 1, explanation: "การบันทึกและแก้รายการธุรกรรมแต่ละรายการเป็น transactional workload" },
        { id: "d1q4", topic: "Workload", prompt: "ดูแนวโน้มยอดขายย้อนหลังหลายปีจากข้อมูลจำนวนมากเป็น workload แบบใด?", options: ["Transactional", "Analytical", "Operational logging", "File serving"], answer: 1, explanation: "การรวมและวิเคราะห์ข้อมูลย้อนหลังเป็น analytical workload" },
        { id: "d1q5", topic: "บทบาท", prompt: "ใครมักสร้าง pipeline เพื่อรวบรวมและแปลงข้อมูลเข้าสู่ระบบวิเคราะห์?", options: ["Data Engineer", "Data Analyst", "End user", "App designer"], answer: 0, explanation: "Data Engineer ดูแลการเคลื่อนย้ายและแปลงข้อมูล" },
      ] },
    { day: 2, title: "รูปแบบข้อมูลและการเลือกใช้", subtitle: "Structured · semi-structured · unstructured", duration: 60, quizMinutes: 10,
      sourceUrl: "https://drive.google.com/file/d/1J8ctwtNcpSXsqWoKWc1YMLiwT1NyRuK-/view?usp=drivesdk",
      intro: "เริ่มจากทวนจุดผิด Day 1 แล้วเปรียบเทียบข้อมูลตาราง JSON และไฟล์ภาพ/เสียง ก่อนเลือกวิธีเก็บตามโจทย์",
      notes: ["CSV แบบคอลัมน์สม่ำเสมอเป็น structured; JSON มักเป็น semi-structured; ภาพ/เสียงตัวไฟล์เป็น unstructured", "เลือกวิธีเก็บตามความสัมพันธ์และวิธีใช้ข้อมูล: ข้อมูลที่มีคีย์และข้อกำหนดความถูกต้องชัดเหมาะให้พิจารณาฐานข้อมูลเชิงสัมพันธ์", "อธิบายเหตุผลของตัวเลือกที่ไม่เหมาะด้วย จะช่วยแยกโจทย์สถานการณ์ได้แม่นขึ้น"],
      questions: [
        { id: "d2q1", topic: "ชนิดข้อมูล", prompt: "ภาพถ่ายสินค้าโดยไม่มี metadata ที่กำหนดเป็นคอลัมน์ จัดเป็นข้อมูลแบบใด?", options: ["Structured", "Semi-structured", "Unstructured", "Relational"], answer: 2, explanation: "ตัวภาพเองไม่มี schema แบบตาราง จึงเป็น unstructured" },
        { id: "d2q2", topic: "ชนิดข้อมูล", prompt: "CSV ที่ทุกแถวใช้คอลัมน์เดียวกันเหมาะกับคำอธิบายใด?", options: ["Structured", "Unstructured", "Binary only", "Streaming only"], answer: 0, explanation: "คอลัมน์สม่ำเสมอเป็นรูปแบบข้อมูลมีโครงสร้าง" },
        { id: "d2q3", topic: "การเลือกใช้", prompt: "ข้อมูลลูกค้ามีความสัมพันธ์ชัดและต้องตรวจความถูกต้องของรายการ ควรเริ่มพิจารณาอะไร?", options: ["Relational database", "ไฟล์เสียง", "ภาพนิ่ง", "ข้อความล้วน"], answer: 0, explanation: "ฐานข้อมูลเชิงสัมพันธ์เหมาะกับข้อมูลที่มี relation และ constraints ชัด" },
        { id: "d2q4", part: "เลือกหลายข้อ", kind: "multiple", topic: "ชนิดข้อมูล", prompt: "ข้อใดเป็นตัวอย่างข้อมูลที่โดยทั่วไปไม่มี schema แบบตาราง? เลือกได้มากกว่าหนึ่งข้อ", options: ["ไฟล์ภาพสินค้า", "ไฟล์เสียงสัมภาษณ์", "ตาราง CSV ที่มีคอลัมน์แน่นอน", "ตารางคำสั่งซื้อในฐานข้อมูล"], answers: [0, 1], explanation: "ภาพและเสียงเป็นตัวอย่าง unstructured data; CSV และตารางฐานข้อมูลมีโครงสร้างคอลัมน์", targetSeconds: 120 },
      ] },
  ],
  nl: [
    { day: 1, title: "NL แพทย์ · ทดลองระบบข้อสอบ", subtitle: "สถานการณ์คลินิกจำลองและข้อเขียนแนว MEQ", duration: 25, quizMinutes: 12,
      sourceUrl: "https://www.tmc.or.th/pdf/e-book-04-10-24.pdf",
      intro: "NL ในที่นี้หมายถึงการสอบเพื่อขอรับใบประกอบวิชาชีพเวชกรรมของแพทย์ในไทย ชุดโจทย์วันนี้แต่งขึ้นเพื่อทดลองระบบ ไม่ใช่ข้อสอบจริงหรือคำแนะนำสำหรับดูแลผู้ป่วย",
      notes: ["โครงสร้างการสอบมีขั้นความรู้พื้นฐานทางการแพทย์ (NL1), ความรู้ทางคลินิก (NL2) และทักษะทางคลินิก (NL3); ชุดสาธิตวันนี้เน้นสถานการณ์คลินิกและข้อเขียนแนว MEQ ยังไม่ใช่ชุดเตรียมสอบครบทุกขั้น", "ลองทำข้อกาและข้อเลือกหลายคำตอบเพื่อทดสอบรูปแบบหน้าจอ ไม่ใช่การจำลองรูปแบบข้อสอบทางการทุกส่วน", "ข้อเขียนแนว MEQ จะบันทึกคำตอบ แต่ไม่ให้คะแนนอัตโนมัติ ให้ใช้เกณฑ์ที่แสดงหลังส่งเพื่อตรวจทาน", "ระบบเก็บเวลารายข้อและเหตุผลของข้อที่ไม่มั่นใจ เพื่อใช้วางแผนทวน"],
      questions: [
        { id: "n1q1", part: "สถานการณ์", kind: "single", topic: "การสื่อสาร", prompt: "ผู้ป่วยจำลองถามถึงเหตุผลของการตรวจเพิ่มเติม คำตอบใดเหมาะกับการสื่อสารมากที่สุด?", options: ["อธิบายวัตถุประสงค์ ทางเลือก และเปิดโอกาสให้ถาม", "บอกเพียงว่าต้องทำตามคำสั่ง", "เปลี่ยนเรื่องคุย", "ให้ลงชื่อโดยไม่อธิบาย"], answer: 0, explanation: "ตัวอย่างนี้วัดการสื่อสารและการเปิดโอกาสให้ผู้ป่วยซักถาม ไม่ใช่การตัดสินใจรักษาจริง", targetSeconds: 75 },
        { id: "n1q2", part: "เลือกหลายข้อ", kind: "multiple", topic: "ส่งต่อข้อมูล", prompt: "ในการส่งต่อข้อมูลผู้ป่วยจำลอง ข้อใดเป็นข้อมูลสำคัญที่ควรสื่อสาร? เลือกทุกข้อที่เหมาะสม", options: ["อาการสำคัญและระยะเวลา", "สัญญาณชีพล่าสุด", "ประวัติแพ้ยาที่ทราบ", "สีที่ผู้ป่วยชอบ"], answers: [0, 1, 2], explanation: "การสื่อสารข้อมูลที่เกี่ยวกับอาการ สัญญาณชีพ และการแพ้ยาช่วยให้ผู้รับช่วงมีบริบทที่จำเป็น", targetSeconds: 100 },
        { id: "n1q3", part: "ข้อเขียน MEQ", kind: "written", topic: "สรุปเคส", passage: "ผู้ป่วยสมมติอายุ 35 ปี มีไข้มา 2 วัน ชีพจร 110 ครั้ง/นาที แจ้งว่าแพ้ penicillin และกำลังรอแพทย์ประเมินต่อ", prompt: "เขียนข้อความสั้น ๆ สำหรับส่งต่อข้อมูลที่ทราบ และระบุสิ่งที่ยังต้องประเมินเพิ่ม โดยไม่สรุปการวินิจฉัยจากข้อมูลที่ยังไม่พอ", explanation: "คำตอบตัวอย่างควรสรุปข้อมูลที่มี แยกข้อมูลที่ยังไม่ทราบ และส่งต่อเพื่อประเมินต่อ ไม่ด่วนสรุปโรคหรือการรักษา", rubric: ["ระบุไข้ 2 วันและชีพจร 110 ครั้ง/นาที", "ระบุประวัติแพ้ penicillin", "บอกอย่างชัดเจนว่าข้อมูลยังไม่พอสำหรับสรุปการวินิจฉัย", "ระบุว่าต้องประเมินต่อและส่งต่อข้อมูลอย่างครบถ้วน"], targetSeconds: 300 },
      ] },
  ],
  ...formatLessons,
  ...moduleLessons,
  toeic: [{ ...moduleLessons.toeic[0], questions: formatLessons.toeic_formats[0].questions }, moduleLessons.toeic[1]],
};

export function lessonFor(courseId: string, day: number) { return lessons[courseId]?.find((lesson) => lesson.day === day); }
