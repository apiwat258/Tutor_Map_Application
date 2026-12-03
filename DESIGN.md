---
name: Learning Module
description: โมดูลเรียนรายวิชาพร้อม roadmap แบบทดสอบและการ์ดทบทวน
colors:
  ink: "#132b36"
  paper: "#f5f7f7"
  white: "#ffffff"
  teal: "#0b857e"
  deep-teal: "#0b4852"
  soft-teal: "#e9f6f1"
  coral: "#a9513b"
typography:
  body:
    fontFamily: "Arial, Noto Sans Thai, Tahoma, sans-serif"
    fontSize: "16px"
    fontWeight: 400
  title:
    fontFamily: "Arial, Noto Sans Thai, Tahoma, sans-serif"
    fontSize: "2.45rem"
    fontWeight: 700
rounded:
  control: "10px"
  card: "14px"
  feature: "16px"
spacing:
  tight: "8px"
  standard: "16px"
  section: "24px"
components:
  button-primary:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.white}"
    rounded: "{rounded.card}"
    padding: "0 22px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "0 22px"
    height: "48px"
---

## Overview

**Creative North Star: "โต๊ะสอบที่พร้อมเริ่ม"**

เว็บเป็นเครื่องมือทำแบบทดสอบประจำวัน ผู้เรียนควรเห็นปุ่มเริ่มข้อสอบและเวลาที่แนะนำทันที สีเข้มใช้กับการกระทำหลัก สีพื้นอ่อนทำให้อ่านโจทย์และผลวิเคราะห์ได้นานโดยไม่ล้า

**Key Characteristics:** ปุ่มเริ่มข้อสอบเด่น, พื้นที่อ่านโจทย์โล่ง, สี teal สม่ำเสมอ, ผลแยกหัวข้อและข้อทวนครั้งถัดไปชัดเจน

## Colors

Teal เป็นสีสำหรับปุ่มหลักและสถานะที่ทำได้ Deep teal ใช้กับแถบด้านข้างและทางลัดทบทวน Coral ใช้ระบุวิชาที่ต่างกลุ่ม ไม่ใช้แทนสถานะผิดพลาด

## Typography

ใช้ตระกูล sans ที่รองรับภาษาไทยและจีน หัวข้อในหน้าทำงานใช้ขนาดคงที่และข้อความรองมีน้ำหนักพออ่านบนมือถือ ตัวเลขเวลาใช้ tabular numerals

## Layout

หน้าแรกหลังกรอกรหัสให้เลือกผู้เรียน จากนั้นเห็นโมดูลของคนนั้น หน้าคอมมีเมนูด้านซ้ายและพื้นที่งานด้านขวา iPad แนวตั้งและมือถือมีแถบนำทางด้านล่าง ภายในโมดูลให้เริ่มแบบทดสอบก่อนเนื้อหาเสริม หน้าผลแสดงคะแนนตามหัวข้อ แผนครั้งถัดไป และไฟล์ส่งออก Anki

## Elevation & Depth

พื้นหลักใช้ขอบบางและเงานุ่มเฉพาะพื้นที่ที่ต้องยกจากพื้นหลัง ไม่มีเงาหนักรอบทุกการ์ด

## Shapes

ปุ่มและแถวงานใช้มุม 10–16px วงกลมใช้เฉพาะตัวแทนผู้เรียนและตัวเลขสถานะขนาดเล็ก

## Components

ปุ่มหลักสูงอย่างน้อย 48px และบอกการกระทำชัด แถววิชาคลิกได้ทั้งแถว ข้อสอบเปิดทีละข้อและแสดงเวลารวมกับเวลารายข้อ ไฟล์ Anki ดาวน์โหลดจากผลสอบ

## Do's and Don'ts

- Do ให้ทางเข้าแบบทดสอบเป็นสิ่งแรกที่เห็นในโมดูล
- Do บอกจำนวนข้อทวนที่เพิ่มจากผลสอบก่อนหน้าอย่างชัดเจน
- Don't ซ่อนเมนูสำคัญไว้หลังแถบด้านข้างที่หายไปบนมือถือ
- Don't ใส่สถิติหรือการ์ดตกแต่งที่ขวางการเริ่มเรียน
