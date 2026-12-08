import StudyWorkspace from "./StudyWorkspace";
import { lessons } from "@/lib/content";

export default function Home() {
  const lessonCounts = Object.fromEntries(Object.entries(lessons).map(([id, days]) => [id, days.length]));
  return <StudyWorkspace lessonCounts={lessonCounts} />;
}
