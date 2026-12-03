export type TopicDetail = { topic: string; correct: boolean | null; skipped: boolean; guessed: boolean; timeSeconds?: number };

export function topicResults(details: TopicDetail[]) {
  const topics = new Map<string, { topic: string; correct: number; graded: number; total: number; uncertain: number; skipped: number; pending: number; seconds: number }>();
  for (const detail of details) {
    const row = topics.get(detail.topic) ?? { topic: detail.topic, correct: 0, graded: 0, total: 0, uncertain: 0, skipped: 0, pending: 0, seconds: 0 };
    row.total += 1;
    row.correct += Number(detail.correct === true);
    row.graded += Number(detail.correct !== null);
    row.uncertain += Number(detail.guessed);
    row.skipped += Number(detail.skipped);
    row.pending += Number(detail.correct === null && !detail.skipped);
    row.seconds += detail.timeSeconds ?? 0;
    topics.set(detail.topic, row);
  }
  return [...topics.values()].sort((a, b) => (b.graded - b.correct + b.uncertain + b.skipped) - (a.graded - a.correct + a.uncertain + a.skipped) || a.topic.localeCompare(b.topic));
}
