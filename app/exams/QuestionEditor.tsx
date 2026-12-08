"use client";

import { useRef, useState } from "react";
import type { Question, QuestionKind } from "@/lib/assessment";

const kinds: { id: QuestionKind; label: string }[] = [
  { id: "single", label: "เลือกคำตอบเดียว" }, { id: "multiple", label: "เลือกหลายคำตอบ" },
  { id: "reading", label: "อ่านแล้วตอบ" }, { id: "listening", label: "ฟังแล้วตอบ" },
  { id: "fill", label: "เติมคำ" }, { id: "order", label: "จัดลำดับ" },
  { id: "match", label: "จับคู่" }, { id: "hotspot", label: "คลิกตำแหน่งในภาพ" },
  { id: "screen", label: "หน้าจอโต้ตอบ" }, { id: "written", label: "ข้อเขียน" },
  { id: "paper", label: "เขียนบนกระดาษ" }, { id: "checklist", label: "สถานีฝึก / รายการตรวจ" },
];

function StringRows({ label, values, onChange, placeholder = "พิมพ์ข้อความ", min = 0 }: { label: string; values: string[]; onChange: (values: string[], removedIndex?: number) => void; placeholder?: string; min?: number }) {
  return <div className="builder-rows"><strong>{label}</strong>{values.map((value, index) => <div className="builder-row" key={index}><span>{index + 1}</span><input value={value} placeholder={placeholder} onChange={(event) => onChange(values.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} /><button type="button" aria-label={`ลบ ${label} ${index + 1}`} disabled={values.length <= min} onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index), index)}>ลบ</button></div>)}<button type="button" className="builder-link" onClick={() => onChange([...values, ""])}>+ เพิ่ม{label}</button></div>;
}

function MediaInput({ examId, questionId, type, url, onChange }: { examId: string; questionId: string; type: "image" | "audio"; url: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const form = new FormData(); form.set("examId", examId); form.set("questionId", questionId); form.set("type", type); form.set("file", file);
      const response = await fetch("/api/exams/media", { method: "POST", body: form });
      const data = await response.json() as { url?: string; error?: string };
      if (!response.ok || !data.url) throw new Error(data.error ?? "อัปโหลดไม่สำเร็จ");
      onChange(data.url);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "อัปโหลดไม่สำเร็จ"); }
    finally { setBusy(false); }
  }
  return <div className="builder-media"><label>{type === "image" ? "ภาพประกอบ / ภาพสำหรับคลิก" : "ไฟล์เสียง"}<input value={url} placeholder="ลิงก์ HTTPS หรืออัปโหลดไฟล์" onChange={(event) => onChange(event.target.value)} /></label><label className="builder-upload">{busy ? "กำลังอัปโหลด..." : `อัปโหลด${type === "image" ? "ภาพ" : "เสียง"}`}<input type="file" accept={type === "image" ? "image/jpeg,image/png,image/webp" : "audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg"} disabled={busy} onChange={(event) => upload(event.target.files?.[0])} /></label>{type === "image" && url && <img src={url} alt="ภาพประกอบข้อสอบ" />}{type === "audio" && url && <audio controls src={url} />}{error && <small role="alert" className="builder-error">{error}</small>}</div>;
}

function HotspotEditor({ imageUrl, regions, answer, onChange }: { imageUrl?: string; regions: NonNullable<Question["regions"]>; answer: number; onChange: (regions: NonNullable<Question["regions"]>, answer: number) => void }) {
  const area = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  function point(event: React.PointerEvent) {
    const rect = area.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100)), y: Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100)) };
  }
  function move(event: React.PointerEvent) {
    const end = point(event);
    if (!start.current || !end) return;
    setDraft({ x: Math.min(start.current.x, end.x), y: Math.min(start.current.y, end.y), width: Math.abs(start.current.x - end.x), height: Math.abs(start.current.y - end.y) });
  }
  function finish(event: React.PointerEvent) {
    const end = point(event);
    if (!start.current || !end) return;
    const box = { x: Math.min(start.current.x, end.x), y: Math.min(start.current.y, end.y), width: Math.abs(start.current.x - end.x), height: Math.abs(start.current.y - end.y) };
    start.current = null; setDraft(null);
    if (box.width < 3 || box.height < 3) return;
    onChange([...regions, { label: `พื้นที่ ${regions.length + 1}`, ...box }], answer);
  }
  return <div className="builder-hotspot"><p>ลากกรอบบนภาพเพื่อกำหนดพื้นที่ แล้วเลือกพื้นที่ที่เป็นคำตอบ</p>{imageUrl ? <div ref={area} className="builder-hotspot-image" onPointerDown={(event) => { if (event.target !== area.current && event.target !== area.current?.firstElementChild) return; start.current = point(event); area.current?.setPointerCapture(event.pointerId); }} onPointerMove={move} onPointerUp={finish} onPointerCancel={() => { start.current = null; setDraft(null); }}><img src={imageUrl} alt="ภาพสำหรับกำหนดตำแหน่ง" draggable={false} />{regions.map((region, index) => <div key={index} className={`builder-region ${answer === index ? "correct" : ""}`} style={{ left: `${region.x}%`, top: `${region.y}%`, width: `${region.width}%`, height: `${region.height}%` }} />)}{draft && <div className="builder-region draft" style={{ left: `${draft.x}%`, top: `${draft.y}%`, width: `${draft.width}%`, height: `${draft.height}%` }} />}</div> : <p>อัปโหลดภาพก่อนวาดพื้นที่</p>}{regions.map((region, index) => <div className="builder-row" key={index}><input type="radio" name="hotspot-answer" checked={answer === index} onChange={() => onChange(regions, index)} aria-label={`พื้นที่ ${index + 1} เป็นคำตอบ`} /><input value={region.label} onChange={(event) => onChange(regions.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item), answer)} /><button type="button" onClick={() => onChange(regions.filter((_, itemIndex) => itemIndex !== index), answer === index ? -1 : answer > index ? answer - 1 : answer)}>ลบ</button></div>)}</div>;
}

export function QuestionEditor({ examId, question, number, timed, onChange }: { examId: string; question: Question; number: number; timed: boolean; onChange: (question: Question) => void }) {
  const kind = question.kind ?? "single";
  const patch = (value: Partial<Question>) => onChange({ ...question, ...value });
  const options = question.options ?? [];
  const answers = question.answers ?? [];
  const choice = ["single", "multiple", "reading", "listening"].includes(kind);
  const manual = ["written", "paper", "checklist"].includes(kind);
  const setOptions = (next: string[]) => patch({ options: next, answer: (question.answer ?? -1) >= next.length ? -1 : question.answer, answers: answers.filter((value) => value < next.length) });
  const setScreenFieldOptions = (fieldIndex: number, values: string[], removedIndex?: number) => {
    const previous = answers[fieldIndex] ?? -1;
    const nextAnswer = removedIndex === undefined ? previous : previous === removedIndex ? -1 : previous > removedIndex ? previous - 1 : previous;
    patch({
      screen: { ...question.screen!, fields: question.screen!.fields.map((field, index) => index === fieldIndex ? { ...field, options: values } : field) },
      answers: question.screen!.fields.map((_, index) => index === fieldIndex ? (nextAnswer >= values.length ? -1 : nextAnswer) : answers[index] ?? -1),
    });
  };
  return <div className="builder-question-editor"><div className="builder-editor-heading"><span className="eyebrow">QUESTION {number}</span><h2>แก้โจทย์</h2></div>
    <div className="builder-fields two"><label>รูปแบบข้อสอบ<select value={kind} onChange={(event) => patch({ kind: event.target.value as QuestionKind })}>{kinds.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>{timed && <label>เวลาเฉพาะข้อนี้ (วินาที)<input type="number" min="1" max="7200" value={question.targetSeconds || ""} onChange={(event) => patch({ targetSeconds: Number(event.target.value) })} /></label>}</div>
    <div className="builder-fields two"><label>หัวข้อที่วัด<input value={question.topic ?? ""} onChange={(event) => patch({ topic: event.target.value })} placeholder="เช่น ชนิดข้อมูล / คำศัพท์" /></label><label>พาร์ท / ส่วนข้อสอบ<input value={question.part ?? ""} onChange={(event) => patch({ part: event.target.value })} placeholder="เช่น TOEIC Part 3" /></label></div>
    <label className="builder-full">คำถาม<textarea rows={3} value={question.prompt} onChange={(event) => patch({ prompt: event.target.value })} placeholder="พิมพ์โจทย์ที่ผู้เรียนจะเห็น" /></label>
    {(choice || kind === "order" || kind === "match" || kind === "checklist") && <div className="builder-choice-block"><strong>ตัวเลือก</strong>{options.map((option, index) => <div className="builder-row" key={index}>{choice && <input type={kind === "multiple" ? "checkbox" : "radio"} name={`correct-${question.id}`} checked={kind === "multiple" ? answers.includes(index) : question.answer === index} onChange={() => kind === "multiple" ? patch({ answers: answers.includes(index) ? answers.filter((item) => item !== index) : [...answers, index] }) : patch({ answer: index })} aria-label={`ตัวเลือก ${index + 1} ถูกต้อง`} />}<span>{String.fromCharCode(65 + index)}</span><input value={option} onChange={(event) => setOptions(options.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} placeholder={`ตัวเลือก ${index + 1}`} /><button type="button" disabled={options.length <= 1} onClick={() => { const next = options.filter((_, itemIndex) => itemIndex !== index); const shift = (value: number) => value > index ? value - 1 : value; patch({ options: next, answer: question.answer === index ? -1 : shift(question.answer ?? -1), answers: answers.filter((value) => value !== index).map(shift) }); }}>ลบ</button></div>)}<button type="button" className="builder-link" onClick={() => setOptions([...options, ""])}>+ เพิ่มตัวเลือก</button>{choice && <small>เลือกวงกลมหรือช่องหน้าคำตอบที่ถูก</small>}</div>}
    {kind === "order" && <div className="builder-order"><strong>ลำดับคำตอบที่ถูก</strong><p>เพิ่มตัวเลือกด้านบน แล้วกดเพิ่มตามลำดับที่ถูก</p><div className="builder-order-picked">{answers.map((value, position) => <button key={`${position}-${value}`} type="button" onClick={() => patch({ answers: answers.filter((_, index) => index !== position) })}>{position + 1}. {options[value] || `ตัวเลือก ${value + 1}`} ×</button>)}</div><div className="builder-order-available">{options.map((option, index) => <button type="button" key={index} disabled={answers.includes(index)} onClick={() => patch({ answers: [...answers, index] })}>{option || `ตัวเลือก ${index + 1}`}</button>)}</div></div>}
    {kind === "match" && <><StringRows label="รายการด้านซ้าย" values={question.items ?? []} onChange={(items, removedIndex) => { const nextAnswers = removedIndex === undefined ? answers : answers.filter((_, index) => index !== removedIndex); patch({ items, answers: items.map((_, index) => nextAnswers[index] ?? -1) }); }} min={1} />{question.items?.map((item, index) => <label className="builder-match-row" key={index}>{item || `รายการ ${index + 1}`}<select value={answers[index] ?? -1} onChange={(event) => patch({ answers: (question.items ?? []).map((_, itemIndex) => itemIndex === index ? Number(event.target.value) : answers[itemIndex] ?? -1) })}><option value={-1}>เลือกคู่ที่ถูก</option>{options.map((option, optionIndex) => <option key={optionIndex} value={optionIndex}>{option || `ตัวเลือก ${optionIndex + 1}`}</option>)}</select></label>)}</>}
    {kind === "fill" && <StringRows label="คำตอบที่ยอมรับ" values={question.answerText ?? []} onChange={(answerText) => patch({ answerText })} min={1} />}
    {kind === "listening" && <><label className="builder-full">บทพูดสำหรับเสียงอ่านอัตโนมัติ<textarea rows={4} value={question.audioText ?? ""} onChange={(event) => patch({ audioText: event.target.value })} placeholder="พิมพ์บทพูด หรืออัปโหลดไฟล์เสียงด้านล่าง" /></label><MediaInput examId={examId} questionId={question.id} type="audio" url={question.audioUrl ?? ""} onChange={(audioUrl) => patch({ audioUrl })} /><label className="builder-check"><input type="checkbox" checked={question.audioOnlyOptions ?? false} onChange={(event) => patch({ audioOnlyOptions: event.target.checked })} /> ซ่อนข้อความตัวเลือกระหว่างทำข้อสอบ (แนว TOEIC ฟัง)</label></>}
    <MediaInput examId={examId} questionId={question.id} type="image" url={question.imageUrl ?? ""} onChange={(imageUrl) => patch({ imageUrl })} />
    {kind === "hotspot" && <HotspotEditor imageUrl={question.imageUrl} regions={question.regions ?? []} answer={question.answer ?? -1} onChange={(regions, answer) => patch({ regions, answer })} />}
    {kind === "screen" && <div className="builder-screen"><label>ชื่อหน้าจอจำลอง<input value={question.screen?.title ?? ""} onChange={(event) => patch({ screen: { title: event.target.value, description: question.screen?.description, fields: question.screen?.fields ?? [] } })} /></label><label>คำอธิบายหน้าจอ<input value={question.screen?.description ?? ""} onChange={(event) => patch({ screen: { title: question.screen?.title ?? "", description: event.target.value, fields: question.screen?.fields ?? [] } })} /></label>{question.screen?.fields.map((field, index) => <div className="builder-screen-field" key={index}><div className="builder-fields two"><label>ชื่อช่อง {index + 1}<input value={field.label} onChange={(event) => patch({ screen: { ...question.screen!, fields: question.screen!.fields.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) } })} /></label><label>ค่าที่ถูก<select value={answers[index] ?? -1} onChange={(event) => patch({ answers: question.screen!.fields.map((_, itemIndex) => itemIndex === index ? Number(event.target.value) : answers[itemIndex] ?? -1) })}><option value={-1}>เลือก</option>{field.options.map((option, optionIndex) => <option value={optionIndex} key={optionIndex}>{option || `ตัวเลือก ${optionIndex + 1}`}</option>)}</select></label></div><StringRows label="ตัวเลือกในช่อง" values={field.options} onChange={(values, removedIndex) => setScreenFieldOptions(index, values, removedIndex)} min={2} /><button type="button" className="builder-link danger" onClick={() => patch({ screen: { ...question.screen!, fields: question.screen!.fields.filter((_, itemIndex) => itemIndex !== index) }, answers: answers.filter((_, itemIndex) => itemIndex !== index) })}>ลบช่องนี้</button></div>)}<button type="button" className="builder-link" onClick={() => patch({ screen: { title: question.screen?.title ?? "", description: question.screen?.description, fields: [...question.screen?.fields ?? [], { label: "", options: ["", ""] }] }, answers: [...answers, -1] })}>+ เพิ่มช่องบนหน้าจอ</button></div>}
    {manual && <StringRows label="เกณฑ์ตรวจทาน" values={question.rubric ?? []} onChange={(rubric) => patch({ rubric })} min={1} />}
    <details className="builder-advanced"><summary>บริบทเพิ่มเติม: บทอ่าน เอกสารหลายชิ้น เคส และพาร์ท</summary><label>บทอ่าน / สถานการณ์สั้น<textarea rows={4} value={question.passage ?? ""} onChange={(event) => patch({ passage: event.target.value })} /></label><div className="builder-rows"><strong>เอกสารหลายชิ้น</strong>{question.passages?.map((passage, index) => <div className="builder-document" key={index}><input value={passage.title} placeholder="ชื่อเอกสาร" onChange={(event) => patch({ passages: question.passages!.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item) })} /><textarea rows={3} value={passage.text} placeholder="เนื้อหาเอกสาร" onChange={(event) => patch({ passages: question.passages!.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item) })} /><button type="button" onClick={() => patch({ passages: question.passages!.filter((_, itemIndex) => itemIndex !== index) })}>ลบเอกสาร</button></div>)}<button type="button" className="builder-link" onClick={() => patch({ passages: [...question.passages ?? [], { title: "", text: "" }] })}>+ เพิ่มเอกสาร</button></div><label>ชื่อกรณีศึกษา<input value={question.caseStudy?.title ?? ""} onChange={(event) => patch({ caseStudy: { title: event.target.value, sections: question.caseStudy?.sections ?? [] } })} /></label><div className="builder-rows"><strong>ข้อมูลในกรณีศึกษา</strong>{question.caseStudy?.sections.map((section, index) => <div className="builder-document" key={index}><input value={section.title} placeholder="หัวข้อข้อมูล" onChange={(event) => patch({ caseStudy: { ...question.caseStudy!, sections: question.caseStudy!.sections.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item) } })} /><textarea rows={3} value={section.text} placeholder="รายละเอียดเคส" onChange={(event) => patch({ caseStudy: { ...question.caseStudy!, sections: question.caseStudy!.sections.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item) } })} /><button type="button" onClick={() => patch({ caseStudy: { ...question.caseStudy!, sections: question.caseStudy!.sections.filter((_, itemIndex) => itemIndex !== index) } })}>ลบข้อมูล</button></div>)}<button type="button" className="builder-link" onClick={() => patch({ caseStudy: { title: question.caseStudy?.title ?? "กรณีศึกษา", sections: [...question.caseStudy?.sections ?? [], { title: "", text: "" }] } })}>+ เพิ่มข้อมูลเคส</button></div><div className="builder-fields two"><label>กลุ่มข้อสอบ (ใช้บทฟังร่วมกัน)<input value={question.groupId ?? ""} onChange={(event) => patch({ groupId: event.target.value })} /></label><label>ส่วนจับเวลา<input value={question.section ?? ""} onChange={(event) => patch({ section: event.target.value })} placeholder="Listening / Reading" /></label></div><label>เวลาส่วนนี้ (นาที)<input type="number" min="0" value={question.sectionMinutes ?? 0} onChange={(event) => patch({ sectionMinutes: Number(event.target.value) })} /></label></details>
    <label className="builder-full">เฉลย / เหตุผลหลังส่งข้อสอบ<textarea rows={3} value={question.explanation} onChange={(event) => patch({ explanation: event.target.value })} placeholder="อธิบายว่าทำไมคำตอบนี้จึงถูก" /></label>
  </div>;
}

export const questionKindLabel = (kind?: QuestionKind) => kinds.find((item) => item.id === (kind ?? "single"))?.label ?? "เลือกคำตอบเดียว";
