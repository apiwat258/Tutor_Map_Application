import type { Lesson } from "./content";

// Short original lessons for trying the Learning Module flow. They are not certification exam items.
export const moduleLessons: Record<string, Lesson[]> = {
  it_fundamentals: [
    {
      day: 1, title: "คอมพิวเตอร์ทำงานอย่างไร", subtitle: "ฮาร์ดแวร์ · ซอฟต์แวร์ · ข้อมูล", duration: 25, quizMinutes: 6,
      sourceUrl: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server",
      intro: "เริ่มจากแยกหน้าที่ของอุปกรณ์และโปรแกรม แล้วลองอธิบายเส้นทางของข้อมูลจากผู้ใช้ไปยังระบบ",
      notes: [
        "ฮาร์ดแวร์คือชิ้นส่วนที่จับต้องได้ เช่น CPU, RAM และอุปกรณ์เก็บข้อมูล ส่วนซอฟต์แวร์คือคำสั่งที่ทำให้อุปกรณ์ทำงาน",
        "RAM เก็บข้อมูลที่กำลังใช้งานชั่วคราว เมื่อปิดเครื่องข้อมูลใน RAM ไม่ใช่ที่เก็บถาวร ส่วน SSD ใช้เก็บไฟล์และระบบปฏิบัติการ",
        "ระบบปฏิบัติการจัดการทรัพยากรของเครื่องและเป็นตัวกลางให้แอปใช้ฮาร์ดแวร์ ลองยกตัวอย่าง Windows, macOS หรือ iPadOS",
      ],
      questions: [
        { id: "it1q1", kind: "single", topic: "ฮาร์ดแวร์", prompt: "ส่วนใดเก็บข้อมูลที่โปรแกรมกำลังใช้งานชั่วคราว?", options: ["RAM", "SSD", "จอภาพ", "เครื่องพิมพ์"], answer: 0, explanation: "RAM เป็นหน่วยความจำชั่วคราวขณะโปรแกรมทำงาน", targetSeconds: 60 },
        { id: "it1q2", kind: "multiple", topic: "ฮาร์ดแวร์และซอฟต์แวร์", prompt: "ข้อใดเป็นฮาร์ดแวร์? เลือกทุกข้อที่ถูก", options: ["CPU", "SSD", "เว็บเบราว์เซอร์", "ระบบปฏิบัติการ"], answers: [0, 1], explanation: "CPU และ SSD เป็นอุปกรณ์ ส่วนเบราว์เซอร์และระบบปฏิบัติการเป็นซอฟต์แวร์", targetSeconds: 75 },
        { id: "it1q3", kind: "single", topic: "ระบบปฏิบัติการ", prompt: "หน้าที่หลักอย่างหนึ่งของระบบปฏิบัติการคืออะไร?", options: ["จัดการทรัพยากรเครื่องให้แอปใช้งาน", "เพิ่มความจุ SSD โดยอัตโนมัติ", "แทนที่ CPU", "ส่งอีเมลแทนผู้ใช้เสมอ"], answer: 0, explanation: "ระบบปฏิบัติการประสานการใช้หน่วยความจำ อุปกรณ์ และโปรแกรม", targetSeconds: 70 },
      ],
    },
    {
      day: 2, title: "อินเทอร์เน็ตและเว็บ", subtitle: "เครือข่าย · เบราว์เซอร์ · เว็บเซิร์ฟเวอร์", duration: 30, quizMinutes: 7,
      sourceUrl: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server",
      intro: "ต่อจากพื้นฐานเครื่องคอมพิวเตอร์ มาดูว่าเบราว์เซอร์ขอหน้าเว็บจากเซิร์ฟเวอร์อย่างไร",
      notes: [
        "เบราว์เซอร์เป็นโปรแกรมฝั่งผู้ใช้ เมื่อเปิด URL จะส่งคำขอไปยังเว็บเซิร์ฟเวอร์ และแสดงผลจากข้อมูลที่ได้รับกลับมา",
        "DNS ช่วยแปลงชื่อโดเมนให้หาเครื่องปลายทางได้ ส่วน HTTP เป็นรูปแบบการสื่อสารแบบคำขอและคำตอบของเว็บ",
        "เว็บไซต์คือชุดหน้าและไฟล์ที่เข้าถึงได้ผ่านเว็บ เว็บเซิร์ฟเวอร์คือระบบที่ตอบคำขอและส่งไฟล์หรือข้อมูลให้เบราว์เซอร์",
      ],
      questions: [
        { id: "it2q1", kind: "single", topic: "เว็บ", prompt: "เมื่อเปิดหน้าเว็บ โปรแกรมใดเป็นผู้ส่งคำขอจากเครื่องผู้ใช้?", options: ["เว็บเบราว์เซอร์", "เครื่องพิมพ์", "SSD", "ลำโพง"], answer: 0, explanation: "เบราว์เซอร์ส่งคำขอไปยังเซิร์ฟเวอร์แล้วแสดงผลตอบกลับ", targetSeconds: 60 },
        { id: "it2q2", kind: "single", topic: "เครือข่าย", prompt: "DNS ช่วยงานใดเป็นหลัก?", options: ["จับคู่ชื่อโดเมนกับที่อยู่เครือข่าย", "เก็บไฟล์แทน SSD", "เข้ารหัสทุกไฟล์ในเครื่อง", "สร้างหน้าจอเว็บ"], answer: 0, explanation: "DNS ช่วยให้ใช้ชื่อโดเมนเพื่อค้นหาปลายทางได้", targetSeconds: 70 },
        { id: "it2q3", kind: "reading", topic: "คำขอและคำตอบ", passage: "ผู้ใช้เปิดเว็บไซต์จากแท็บเล็ต เบราว์เซอร์ส่งคำขอไปยังเซิร์ฟเวอร์ จากนั้นเซิร์ฟเวอร์ส่งข้อมูลหน้าเว็บกลับมา", prompt: "ในสถานการณ์นี้ เซิร์ฟเวอร์ทำหน้าที่ใด?", options: ["ตอบคำขอและส่งข้อมูลหน้าเว็บ", "กดลิงก์แทนผู้ใช้", "เป็นหน้าจอแท็บเล็ต", "เป็นแป้นพิมพ์"], answer: 0, explanation: "เซิร์ฟเวอร์รับคำขอและส่งข้อมูลที่เบราว์เซอร์นำไปแสดง", targetSeconds: 75 },
      ],
    },
  ],
  ai_fundamentals: [
    {
      day: 1, title: "AI และ Machine Learning", subtitle: "ความหมาย · ตัวอย่างงาน · การเรียนรู้จากข้อมูล", duration: 25, quizMinutes: 6,
      sourceUrl: "https://learn.microsoft.com/en-us/training/paths/ai-concepts",
      intro: "ทำความเข้าใจคำที่ใช้บ่อยก่อนลงมือใช้ AI: AI เป็นกลุ่มแนวคิดกว้าง และ Machine Learning เป็นวิธีหนึ่งที่ใช้ข้อมูลฝึกโมเดล",
      notes: [
        "AI คือระบบที่ทำงานซึ่งมักต้องใช้ความสามารถด้านการรับรู้ การคาดการณ์ หรือการสร้างผลลัพธ์ ส่วน Machine Learning เป็นแนวทางที่เรียนรูปแบบจากข้อมูล",
        "ตัวอย่างงาน AI ได้แก่ จำแนกภาพ แปลงเสียงเป็นข้อความ คาดการณ์ค่า และสร้างข้อความ แต่ละงานใช้ข้อมูลและวิธีประเมินต่างกัน",
        "การฝึกโมเดลใช้ข้อมูลตัวอย่าง ส่วนการทดสอบใช้ข้อมูลที่แยกไว้เพื่อดูว่าโมเดลทำงานกับข้อมูลที่ไม่เคยเห็นได้ดีเพียงใด",
      ],
      questions: [
        { id: "ai1q1", kind: "single", topic: "แนวคิด AI", prompt: "Machine Learning อธิบายได้ใกล้ที่สุดว่าอย่างไร?", options: ["วิธีให้โมเดลเรียนรูปแบบจากข้อมูล", "ฮาร์ดแวร์ชนิดหนึ่ง", "ระบบจัดเก็บไฟล์", "ชื่อของเว็บเบราว์เซอร์"], answer: 0, explanation: "Machine Learning ใช้ข้อมูลในการฝึกให้โมเดลจับรูปแบบและนำไปคาดการณ์หรือจัดหมวดหมู่", targetSeconds: 60 },
        { id: "ai1q2", kind: "multiple", topic: "ตัวอย่างงาน AI", prompt: "ข้อใดเป็นตัวอย่างงานที่ AI อาจช่วยได้?", options: ["จำแนกภาพ", "ถอดเสียงเป็นข้อความ", "เพิ่มความจุ RAM จริงโดยไม่เปลี่ยนอุปกรณ์", "คาดการณ์ยอดขาย"], answers: [0, 1, 3], explanation: "การจำแนก ถอดเสียง และคาดการณ์เป็นงาน AI ได้ แต่ AI ไม่เพิ่มความจุฮาร์ดแวร์จริง", targetSeconds: 80 },
        { id: "ai1q3", kind: "single", topic: "ข้อมูลฝึก", prompt: "เหตุใดจึงควรแยกข้อมูลทดสอบออกจากข้อมูลฝึก?", options: ["เพื่อประเมินโมเดลกับข้อมูลที่ไม่เคยเห็น", "เพื่อให้โมเดลจำคำตอบเดิมทั้งหมด", "เพื่อทำให้ไฟล์เล็กเสมอ", "เพื่อไม่ต้องตรวจผลลัพธ์"], answer: 0, explanation: "ข้อมูลทดสอบที่แยกไว้ช่วยประเมินการใช้งานกับข้อมูลใหม่", targetSeconds: 75 },
      ],
    },
    {
      day: 2, title: "Generative AI อย่างรับผิดชอบ", subtitle: "Prompt · ตรวจคำตอบ · ข้อมูลส่วนตัว", duration: 30, quizMinutes: 7,
      sourceUrl: "https://learn.microsoft.com/en-us/training/modules/intro-generative-ai-explore-basics",
      intro: "ลองใช้ AI ช่วยร่างงาน แล้วฝึกตรวจความถูกต้องและระวังข้อมูลที่ใส่เข้าไป",
      notes: [
        "Generative AI สร้างข้อความ ภาพ หรือผลลัพธ์ใหม่จากรูปแบบที่เรียนมา คำตอบที่ดูมั่นใจอาจผิด จึงต้องตรวจข้อเท็จจริงที่สำคัญ",
        "Prompt ที่ชัดเจนระบุงาน บริบท รูปแบบคำตอบ และข้อจำกัด เช่น ให้สรุปเป็น 3 ข้อพร้อมแหล่งอ้างอิง",
        "ก่อนใส่ข้อมูลส่วนตัวหรือข้อมูลลับลงเครื่องมือ AI ให้ตรวจนโยบายและสิทธิ์การใช้งานของเครื่องมือนั้น",
      ],
      questions: [
        { id: "ai2q1", kind: "single", topic: "การตรวจคำตอบ", prompt: "ถ้า AI ให้ข้อมูลที่สำคัญต่อการตัดสินใจ ควรทำอย่างไร?", options: ["ตรวจจากแหล่งที่เชื่อถือได้ก่อนใช้", "เชื่อทันทีเมื่อเขียนคล่อง", "ส่งต่อโดยไม่อ่าน", "ลบข้อมูลต้นทางทั้งหมด"], answer: 0, explanation: "ผลลัพธ์ AI อาจผิดหรือขาดบริบท แม้จะเขียนได้ลื่นไหล", targetSeconds: 60 },
        { id: "ai2q2", kind: "single", topic: "Prompt", prompt: "Prompt แบบใดช่วยให้คำตอบตรงงานมากกว่า?", options: ["สรุปบทนี้เป็น 3 ข้อสำหรับผู้เริ่มต้น พร้อมตัวอย่าง", "ทำให้หน่อย", "ตอบอะไรก็ได้", "เขียนยาวที่สุด"], answer: 0, explanation: "คำสั่งที่ระบุเป้าหมาย กลุ่มผู้อ่าน และรูปแบบผลลัพธ์ชัดเจนกว่า", targetSeconds: 70 },
        { id: "ai2q3", kind: "single", topic: "ข้อมูลส่วนตัว", prompt: "ก่อนใส่ข้อมูลลูกค้าลงเครื่องมือ AI ควรตรวจอะไร?", options: ["สิทธิ์และนโยบายการใช้ข้อมูลของเครื่องมือ", "สีของปุ่มส่ง", "จำนวนหน้าจอที่เปิด", "ชื่อไฟล์ภาพพื้นหลัง"], answer: 0, explanation: "ควรตรวจว่าข้อมูลนั้นได้รับอนุญาตให้ใช้กับเครื่องมือและปลายทางนี้หรือไม่", targetSeconds: 70 },
      ],
    },
  ],
  toeic: [
    {
      day: 1, title: "ฟังและอ่านรูปแบบ TOEIC", subtitle: "ลอง Part 1–7 ด้วยโจทย์แต่งใหม่", duration: 25, quizMinutes: 15,
      sourceUrl: "https://www.ets.org/toeic/about/listening-reading.html",
      intro: "เริ่มจากภาพรวมข้อสอบและลองแต่ละพาร์ท ชุดนี้เป็นโจทย์ฝึกที่แต่งขึ้น ไม่ใช่ข้อสอบหรือคะแนนทางการ",
      notes: ["Listening มีงานฟังภาพ คำถามตอบ บทสนทนา และบทพูด", "Reading มีเติมประโยค เติมข้อความ และอ่านเอกสารตอบคำถาม", "ระหว่างทำแบบฝึก ให้ทำเครื่องหมายข้อที่เดา แล้วค่อยกลับมาจดเหตุผลหลังหยุดเวลา"],
      questions: [],
    },
    {
      day: 2, title: "อีเมลงานและบทสนทนา", subtitle: "จับรายละเอียดเรื่องเวลา สถานที่ และการเปลี่ยนแผน", duration: 30, quizMinutes: 8,
      sourceUrl: "https://www.ets.org/toeic/about/listening-reading.html",
      intro: "ฝึกจับข้อมูลที่เปลี่ยนระหว่างบทสนทนา แล้วอ่านอีเมลเพื่อหาสิ่งที่ผู้รับต้องทำ",
      notes: ["ฟังคำบอกเวลาเดิมและเวลาที่เปลี่ยน แยกคำว่า originally, instead และ reschedule", "อ่านคำถามก่อนกวาดตาในอีเมลเพื่อหาชื่อสถานที่ เวลา หรือสิ่งที่ต้องนำมา", "อย่าเลือกคำตอบจากคำที่ได้ยินเพียงคำเดียว ตรวจว่าตรงกับคำถามทั้งประโยค"],
      questions: [
        { id: "toe2q1", kind: "listening", part: "ฟัง", topic: "การเปลี่ยนเวลา", audioText: "The team meeting was set for Tuesday at ten. It has moved to Wednesday at two in the afternoon.", prompt: "When is the meeting now?", options: ["Tuesday at ten", "Tuesday at two", "Wednesday at ten", "Wednesday at two"], answer: 3, explanation: "The meeting has moved to Wednesday at two", targetSeconds: 75 },
        { id: "toe2q2", kind: "reading", part: "อ่าน", topic: "อีเมล", passage: "Subject: Workshop update. The workshop will take place in Room 204 on Friday at 9 a.m. Please bring your registration card.", prompt: "What should participants bring?", options: ["A registration card", "A laptop", "A report", "A lunch box"], answer: 0, explanation: "The email says to bring a registration card", targetSeconds: 75 },
        { id: "toe2q3", kind: "single", part: "อ่าน", topic: "ไวยากรณ์", prompt: "The documents ___ ready before the meeting.", options: ["will be", "is", "being", "has"], answer: 0, explanation: "The plural subject documents can be followed by will be", targetSeconds: 60 },
      ],
    },
  ],
};
