import type { TopicDetail } from "@/lib/result-insights";

type HskDetail = TopicDetail & { section?: string; kind?: string };
const skillLabels = {
  listening: "การฟัง",
  reading: "การอ่าน",
  writing: "การเขียน",
  speaking: "การพูด",
} as const;
type Skill = keyof typeof skillLabels;
const skillOrder = Object.keys(skillLabels) as Skill[];
const manualKinds = new Set(["written", "paper", "checklist"]);

export function HskStudyRecommendations({ details }: { details: HskDetail[] }) {
  const topics = new Map<string, { topic: string; wrong: number; uncertain: number }>();
  const skills = skillOrder.map((skill) => {
    const questions = details.filter((detail) => detail.section?.trim().toLowerCase() === skill);
    const automatic = questions.filter((detail) => !manualKinds.has(detail.kind ?? "") && detail.correct !== null);
    const reviewed = questions.filter((detail) => manualKinds.has(detail.kind ?? "") && !detail.skipped && detail.correct !== null);
    return {
      skill,
      total: questions.length,
      correct: automatic.filter((detail) => detail.correct).length,
      graded: automatic.length,
      reviewedCorrect: reviewed.filter((detail) => detail.correct).length,
      reviewed: reviewed.length,
      skipped: questions.filter((detail) => detail.skipped).length,
      pending: questions.filter((detail) => !detail.skipped && detail.correct === null).length,
    };
  }).filter((skill) => skill.total > 0);

  for (const detail of details) {
    if (detail.skipped || detail.correct === null || (detail.correct && !detail.guessed)) continue;
    const topic = detail.topic.trim() || "ข้อที่ยังไม่ระบุหัวข้อ";
    const counts = topics.get(topic) ?? { topic, wrong: 0, uncertain: 0 };
    if (detail.correct) counts.uncertain++;
    else counts.wrong++;
    topics.set(topic, counts);
  }

  const ranked = [...topics.values()].sort((a, b) => b.wrong + b.uncertain - a.wrong - a.uncertain || b.wrong - a.wrong || a.topic.localeCompare(b.topic, "th"));
  const skipped = details.filter((detail) => detail.skipped).length;
  const pending = details.filter((detail) => !detail.skipped && detail.correct === null).length;
  const hasAssessedAnswers = details.some((detail) => !detail.skipped && detail.correct !== null);
  const adviceList = (rows: typeof ranked) => (
    <ol className="hsk-review-topics">
      {rows.map(({ topic, wrong, uncertain }, index) => (
        <li key={topic}>
          <strong>{index + 1}. {topic}</strong>
          <span>{[wrong ? `ผิด ${wrong} ข้อ` : "", uncertain ? `ตอบถูกแต่ไม่มั่นใจ ${uncertain} ข้อ` : ""].filter(Boolean).join(" · ")}</span>
        </li>
      ))}
    </ol>
  );

  return (
    <section className="builder-result-plan" aria-labelledby="hsk-review-title">
      <h2 id="hsk-review-title">แผนอ่านจากผลประเมิน</h2>
      {skills.length > 0 && <div className="hsk-review-group">
        <h3>ผลแยกตามทักษะ</h3>
        <div className="hsk-skill-grid">
          {skills.map((skill) => <article className="hsk-skill-card" key={skill.skill}>
            <div className="hsk-skill-heading"><h4>{skillLabels[skill.skill]}</h4><span>{skill.total} ข้อ</span></div>
            {skill.graded > 0 && <p className="hsk-skill-score"><strong>{skill.correct}/{skill.graded}</strong><span>ถูก · ตรวจอัตโนมัติ</span></p>}
            {skill.reviewed > 0 && <p className="hsk-skill-reviewed">ผ่านเกณฑ์ {skill.reviewedCorrect}/{skill.reviewed} ข้อที่ตรวจด้วยคน</p>}
            {skill.graded === 0 && skill.reviewed === 0 && <p className="hsk-skill-status">{skill.pending > 0 ? "รอผลตรวจตามเกณฑ์" : "ยังไม่มีคำตอบที่ตรวจแล้ว"}</p>}
            <div className="hsk-skill-counts"><span>ข้าม {skill.skipped} ข้อ</span><span>รอตรวจ {skill.pending} ข้อ</span></div>
          </article>)}
        </div>
      </div>}
      {ranked.length > 0 && <div className="hsk-review-group">
        <h3>ลำดับหัวข้อที่ควรทวน</h3>
        <p className="hsk-priority-hint">เริ่มจากหัวข้อที่ตอบผิดหรือไม่มั่นใจมากที่สุด</p>
        {adviceList(ranked)}
      </div>}
      {ranked.length === 0 && <p>{hasAssessedAnswers ? "ข้อที่ตรวจแล้ว ยังไม่พบหัวข้อที่ตอบผิดหรือไม่มั่นใจ" : "ยังไม่มีคำตอบที่ตรวจแล้วสำหรับจัดลำดับทบทวน"}</p>}
      {skipped > 0 && <small>ข้าม {skipped} ข้อ · ทำเพิ่มเพื่อประเมินหัวข้อที่ยังไม่ได้ลอง</small>}
      {pending > 0 && <small>รอตรวจ {pending} ข้อ · ใช้เกณฑ์ท้ายข้อช่วยตรวจคำตอบ</small>}
    </section>
  );
}
