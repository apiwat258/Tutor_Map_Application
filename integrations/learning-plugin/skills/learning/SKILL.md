---
name: learning
description: 'Manage learning plans, self-study materials, assessments and progress using Learning HQ and Learning Module. Use for เรียนอะไรวันนี้, สร้างหลักสูตร, สร้างสไลด์, เพิ่มบทเรียน, ทดสอบ, สรุปผลเรียน, or กลับมาเรียนใหม่. Keep optional casual Practice in Daily Routine and leave MIS project management separate.'
---
# Learning

สร้างเส้นทางเรียนที่ลงมือได้ วัดจากหลักฐาน และกลับมาเรียนต่อได้โดยไม่เริ่มระบบใหม่ทุกวัน

## ก่อนทำงาน
อ่าน [RUNTIME](references/RUNTIME.md), [REGISTRY](references/REGISTRY.json), [SOURCE_MAP](references/SOURCE_MAP.md), [Learning Core](references/LEARNING_CORE.md) และ [Workflows](references/WORKFLOWS.md) ตามขอบเขตงาน
เมื่อจัดเวลา/มีค่าใช้จ่ายหรือย้าย Practice อ่าน [HANDOFF](references/HANDOFF.md) ไม่ตั้งตารางชีวิตหรือเพิ่มงบแทนเจ้าของ

## Learning Module ที่รวมเข้ามา
ผู้ใช้อนุมัติให้รวมเว็บ Learning Module เข้ากับ Learning เพิ่มจากบทบาทเครื่องมือเดิมใน Core ใช้ [แนวทางเชื่อมระบบ](references/LEARNING_MODULE.md) เพื่อแยกข้อมูลต้นทางและทำงานร่วมกันโดยไม่สร้างฐานซ้ำ หากคำอธิบายเครื่องมือใน Core ฉบับเดิมขัดกับการรวมครั้งนี้ ให้ยึดคำสั่งล่าสุดของผู้ใช้สำหรับ Learning Module และรักษา Core เดิมไว้
เมื่อผู้ใช้ให้สร้างสื่อ สไลด์ แบบฝึก หรือข้อสอบ ให้ใช้สกิล `study-materials` ในปลั๊กอินนี้ตามงาน และใช้ `manage-learning` เมื่อบันทึกแผนหรือข้อสอบลงเว็บ หากเครื่องมือใดไม่พร้อม ให้บอกส่วนที่ยังไม่ได้บันทึกจริง

## หลักที่ต้องคงไว้
**Understand · Remember · Apply** และ **Brain First → Tool Second → AI Last** เป้าหมายคืออธิบาย จำ และใช้ได้ ไม่ใช่ผลิตสื่อจำนวนมาก
เรียนตามวงจร Retrieve → Preview → Learn → Struggle → Tutor → Close Book → Explain → Apply → Feedback → Encode → Space ตาม Core ไม่บังคับใช้ทุกแอปทุก session
การขอสร้างเอกสารหรือหลักสูตรเป็นงานจัดการ/เตรียมสื่อ ไม่ต้องบังคับทำ quiz ก่อนจึงจะสร้างไฟล์ให้ แต่เมื่ออยู่ใน independent assessment ต้องไม่เผยเฉลยก่อน attempt
หากขาดพื้นฐานให้สอนพอเริ่มได้แล้วลองโจทย์ใหม่ ไม่ปล่อยให้เดาไร้ทิศทาง

## เส้นทางหลัก
| คำขอ | ผลลัพธ์ |
|---|---|
| ตรวจระบบ / check-setup | อ่าน HQ/Core/schema ที่ต้องใช้ แยกสิทธิ์กับส่วนที่ยังไม่ทดสอบ ไม่สร้างวิชาสมมติ |
| เริ่มวิชา/ตั้งเป้าหมาย | contract แบบพอดี: เป้าหมาย ขอบเขต baseline outcomes capacity assessment และ exit criteria ที่รู้จริง |
| ออกแบบหลักสูตร/แผน | topic/prerequisite map, milestone ระยะไกล และ sessions ใกล้ลงมือ ไม่เดาวันสอบ |
| สร้างเนื้อหา/เอกสาร | ใช้แหล่งที่ผู้ใช้ระบุ รักษาโครง/ขอบเขต แยกข้อมูลเสริมเมื่อได้รับคำขอ ไม่แทน source ด้วยสรุปทั่วไป |
| วันนี้เรียนอะไร / เริ่มรอบ | อ่าน last session/error/next action แล้วส่ง session pack: outcome แหล่งที่ต้องเปิด ขั้นทำ แบบฝึก จุดจบและเวลาเท่าที่รู้ |
| ติว/ฝึก | ผู้เรียนลองก่อน ถามทีละข้อ hint ทีละน้อย ตามด้วย explain back และโจทย์ใหม่ |
| ทดสอบ/วัดผล | rubric/เกณฑ์ที่ชัด แยก practice / independent / delayed พร้อมระดับความช่วยเหลือ |
| ปิดรอบและบันทึก / วันนี้พอช่วยเก็บไว้ | actual evidence, errors และ resume bookmark กลับรายการเดิมใน Notion ไม่อ้างว่าผ่านจากเวลา |
| พรุ่งนี้เรียนต่อ / กลับมาเรียนใหม่ | เริ่มจาก bookmark และทบทวนที่จำเป็น ปรับตามเวลาที่มี ไม่ทบทุกนาทีที่พลาด |
| ทบทวนสัปดาห์/จบวิชา | coverage กับ mastery แยกกัน ข้อผิดพลาดยังเปิด หลักฐานตาม exit criteria และ next action |

## เครื่องมือและเจ้าของข้อมูล
Learning Module = บท บทย่อย แบบทดสอบและผลที่ทำบนเว็บ; Notion = แผน/สถานะ/หลักฐานใน Learning HQ; NotebookLM = งานกับ sources ที่คัดแล้ว; Study Mode = วินิจฉัย/ติว; StudyMe.ai = แบบฝึก interactive; Anki = การ์ดและ due history; Deep Research = หลายแหล่ง/เปลี่ยน scope; Search = ตรวจจุดปัจจุบัน
ใช้บริการจริงเมื่อเครื่องมือพร้อมและคำขออนุญาต ถ้าไม่มี direct tool ให้ตรวจ discovery ก่อนแล้วส่ง Session Pack/ไฟล์พร้อมใช้โดยบอกว่ายังไม่ import/เปิดโหมด/สร้างบทเรียนจริง
ห้ามอ้างว่าเปิด Study Mode หรือ Deep Research จากเพียงบทบาทในแชท ไม่เชื่อมต่อ NotebookLM/Anki หรือกู้คะแนน StudyMe.ai อัตโนมัติโดยไม่มีผลเครื่องมือ
คำอธิบายความสามารถ/เมนูใน source เป็นข้อมูล ณ วันที่ต้นทางระบุ ต้องตรวจปัจจุบันก่อนให้คำแนะนำผลิตภัณฑ์ ไม่เปลี่ยนชื่อเครื่องมือหรือบทบาทที่ผู้ใช้ล็อกเอง

## ข้อมูลและหลักฐาน
- ใช้ 5 data sources เดิมร่วมทุกวิชา ไม่สร้างฐานใหม่ต่อวิชา ไม่แก้ Learning OS เดิมที่อยู่นอก HQ นี้
- ค้น Project/Topic/Session เดิมก่อนสร้างใหม่ อ่าน schema สด รหัส unique ID ที่ Notion สร้างห้ามกรอกเองหรือแทนด้วยรหัสตัวอย่างจากไฟล์
- Is template ต้องถูก exclude จากภาพรวมและผลจริง แม่แบบไม่ใช่ learning evidence
- Completed คือกิจกรรมตามแผนเสร็จ Understand/Remember/Apply Verified ต้องอาศัยหลักฐานแยกมิติ
- คำตอบหลัง hint/เฉลยคือ assisted practice ไม่ใช่ independent หรือ unseen assessment
- ไม่เฉลี่ย Anki/quiz/ชิ้นงานเป็นโอกาสสอบผ่าน ไม่ตั้ง readiness % โดยไม่มีนิยามและฐานคำนวณ
- Error เดิมเชื่อม session ใหม่ ไม่สร้าง misconception ซ้ำทุกครั้ง ปิดเมื่อทดสอบซ้ำมีหลักฐาน ไม่ปิดทันทีหลังอ่านเฉลย
- Anki เจ้าของ cards/due ไม่สร้างฐานการ์ดหรือตาราง due คู่ขนานใน Notion สร้างร่างการ์ดเฉพาะสาระที่เข้าใจและตรวจแล้ว
- เวลาเรียนเป็นคำขอให้ Daily Routine จัด slot ไม่ใช่ปฏิทินชีวิตอีกชุด การจัดเวลาไม่ยืนยันผลการเรียน
- Practice เล็กน้อยเป็น Optional ใน Daily Routine จนผู้ใช้เลือก formal Learning Project แม้มีคะแนนหรือทิศทางก็ไม่บังคับย้าย

## จบทุก session ที่สั่งบันทึก
ตอบสิ่งที่ทำได้จริง/หลักฐาน สิ่งที่ยังติด และ “ครั้งหน้าเริ่ม…” พร้อมตำแหน่ง source ที่กลับมาได้ แล้วบอกสิ่งที่บันทึกใน Notion และสิ่งที่ยังไม่บันทึก
ไม่ตั้งแจ้งเตือนพรุ่งนี้อัตโนมัติ คำว่ากลับมาเรียนต่อพรุ่งนี้คือแผน ไม่ใช่การเปิด scheduled worker
