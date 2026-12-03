import type { Question } from "@/lib/assessment";

type ContextQuestion = Pick<Question, "caseStudy" | "passages">;

export function QuestionContext({ question }: { question: ContextQuestion }) {
  return <>
    {question.caseStudy && <section className="case-study" aria-label={question.caseStudy.title}>
      <strong>{question.caseStudy.title}</strong>
      {question.caseStudy.sections.map((section, index) => <div key={`${section.title}-${index}`} className="case-study-section"><h3>{section.title}</h3><p>{section.text}</p></div>)}
    </section>}
    {question.passages && <div className="document-set" aria-label="เอกสารประกอบโจทย์">
      {question.passages.map((passage, index) => <article key={`${passage.title}-${index}`} className="document-card"><h3>{passage.title}</h3><p>{passage.text}</p></article>)}
    </div>}
  </>;
}
