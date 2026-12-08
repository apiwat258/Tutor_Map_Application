import { hsk4DayOne, hsk4ReviewTopics } from "@/lib/hsk4-study";
import type { TopicDetail } from "@/lib/result-insights";

export function HskStudyRecommendations({ details }: { details: TopicDetail[] }) {
  const topics = new Map<string, { topic: string; wrong: number; uncertain: number }>();

  for (const detail of details) {
    if (detail.skipped || detail.correct === null || (detail.correct && !detail.guessed)) continue;
    const counts = topics.get(detail.topic) ?? { topic: detail.topic, wrong: 0, uncertain: 0 };
    if (detail.correct) counts.uncertain++;
    else counts.wrong++;
    topics.set(detail.topic, counts);
  }

  const ranked = [...topics.values()].sort((a, b) => b.wrong + b.uncertain - a.wrong - a.uncertain);
  const dayOneTopics = ranked.filter(({ topic }) => hsk4ReviewTopics[topic]?.dayOne);
  const extraTopics = ranked.filter(({ topic }) => !hsk4ReviewTopics[topic]?.dayOne);
  const skipped = details.filter((detail) => detail.skipped).length;
  const pending = details.filter((detail) => !detail.skipped && detail.correct === null).length;
  const adviceList = (rows: typeof ranked) => (
    <ul className="hsk-review-topics">
      {rows.map(({ topic, wrong, uncertain }) => (
        <li key={topic}>
          <strong>{topic}</strong>
          <span>{[wrong ? `ผิด ${wrong} ข้อ` : "", uncertain ? `ตอบถูกแต่ไม่มั่นใจ ${uncertain} ข้อ` : ""].filter(Boolean).join(" · ")}</span>
          <div>{hsk4ReviewTopics[topic]?.tip ?? "เปิดข้อที่ทำเครื่องหมายไว้แล้วทวนคำอธิบายท้ายข้อ"}</div>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="builder-result-plan" aria-labelledby="hsk-review-title">
      <h2 id="hsk-review-title">แผนอ่านจากผลประเมิน</h2>
      {dayOneTopics.length > 0 && (
        <div className="hsk-review-group">
          <h3>วันที่ 1 · {hsk4DayOne.title}</h3>
          {adviceList(dayOneTopics)}
          <a className="secondary-button" href={hsk4DayOne.sourceUrl} target="_blank" rel="noreferrer">เปิดเอกสารวันที่ 1</a>
        </div>
      )}
      {extraTopics.length > 0 && (
        <div className="hsk-review-group">
          <h3>ทวนเพิ่มเติมจากเฉลย</h3>
          {adviceList(extraTopics)}
        </div>
      )}
      {ranked.length === 0 && <p>ยังไม่พบหัวข้อที่ควรทวนจากข้อที่ตรวจแล้ว</p>}
      {skipped > 0 && <small>ข้าม {skipped} ข้อ · ทำเพิ่มเพื่อประเมินหัวข้อที่ยังไม่ได้ลอง</small>}
      {pending > 0 && <small>รอตรวจ {pending} ข้อ · ใช้เกณฑ์ท้ายข้อช่วยตรวจคำตอบ</small>}
    </section>
  );
}
