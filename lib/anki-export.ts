export type AnkiDetail = {
  id: string;
  prompt?: string;
  topic: string;
  kind?: string;
  passage?: string;
  passages?: { title: string; text: string }[];
  caseStudy?: { title: string; sections: { title: string; text: string }[] };
  audioText?: string;
  imageUrl?: string;
  audioUrl?: string;
  options: string[];
  answer?: number;
  answers?: number[];
  correct: boolean | null;
  skipped: boolean;
  guessed: boolean;
  note?: string;
  explanation: string;
};

const oneLine = (value: string) => value.replace(/[\t\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();
const field = (value: string) => `"${oneLine(value).replace(/"/g, '""')}"`;

export function ankiRows(details: AnkiDetail[]) {
  return details.flatMap((detail) => {
    if (!(detail.correct === false || detail.guessed || detail.skipped)) return [];
    if (detail.imageUrl || detail.audioUrl || detail.kind === "hotspot" || detail.kind === "screen" || detail.kind === "paper" || detail.kind === "written" || detail.kind === "checklist") return [];
    if (detail.kind === "reading" && !detail.passage && !detail.passages?.length) return [];
    if (detail.kind === "listening" && !detail.audioText) return [];
    const correct = detail.answers?.length ? detail.answers.map((index) => detail.options[index]).filter(Boolean).join(" / ") : detail.options[detail.answer ?? -1];
    if (!correct || !detail.prompt) return [];
    const front = [detail.caseStudy && `${detail.caseStudy.title}: ${detail.caseStudy.sections.map((section) => `${section.title}: ${section.text}`).join(" · ")}`, detail.passage && `บทอ่าน: ${detail.passage}`, detail.passages?.map((passage) => `${passage.title}: ${passage.text}`).join(" · "), detail.audioText && `บทพูด: ${detail.audioText}`, detail.prompt,
      detail.options.length && `ตัวเลือก: ${detail.options.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join(" | ")}`].filter(Boolean).join(" · ");
    const back = [`คำตอบ: ${correct}`, detail.explanation, detail.note && `โน้ตของฉัน: ${detail.note}`].filter(Boolean).join(" · ");
    return [{ front, back }];
  });
}

export function ankiTsv(details: AnkiDetail[]) {
  const rows = ankiRows(details);
  return ["#separator:Tab", "#html:false", "#columns:Front\tBack", ...rows.map((row) => `${field(row.front)}\t${field(row.back)}`)].join("\n") + "\n";
}
