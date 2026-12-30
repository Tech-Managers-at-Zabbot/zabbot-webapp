// Browser-only lesson state. Unscoped legacy keys have no reliable owner.
export function learnerLessonKey(kind: "lesson_progress" | "user_course" | "quiz_results", learnerId: unknown, resourceId: unknown): string {
  return typeof learnerId === "string" && learnerId.trim() &&
    typeof resourceId === "string" && resourceId.trim()
    ? `${kind}_${learnerId}_${resourceId}` : "";
}

export function parseStoredJson(raw: string | null): unknown {
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

type Step = "intro" | "content" | "lesson-completed" | "quiz" | "completed";
export function restoreLessonPosition(raw: string | null, contentCount: number, quizCount: number, contentIds: readonly string[] = []): { contentIndex: number; quizIndex: number; step: Step } {
  const fallback = { contentIndex: -1, quizIndex: -1, step: "intro" as Step };
  const saved = parseStoredJson(raw);
  if (!saved || typeof saved !== "object") return fallback;
  const { contentIndex, quizIndex, step, contentId } = saved as Record<string, unknown>;
  if (typeof contentIndex !== "number" || !Number.isInteger(contentIndex) ||
      typeof quizIndex !== "number" || !Number.isInteger(quizIndex) ||
      contentIndex < -1 || contentIndex > contentCount || quizIndex < -1 || quizIndex >= quizCount) return fallback;
  if (step === "intro") return fallback;
  if (step === "content") {
    if (typeof contentId === "string" && contentIds.length > 0) {
      const position = contentIds.indexOf(contentId);
      if (position < 0 || position >= contentCount) return fallback;
      return { contentIndex: position, quizIndex, step };
    }
    // Older saved records without an ID retain their existing index fallback.
    if (contentIndex < 0 || contentIndex >= contentCount) return fallback;
  }
  if (step === "quiz" && quizIndex < 0) return fallback;
  if (step !== "content" && step !== "lesson-completed" && step !== "quiz" && step !== "completed") return fallback;
  return { contentIndex: Math.min(contentIndex, contentCount - 1), quizIndex, step };
}

export interface StoredQuizResult {
  quizId: string;
  userAnswer: string;
  isCorrect: boolean;
  attemptNumber: number;
  scoreEarned: number;
  timestamp: string;
}

export function restoreQuizResults(raw: string | null, quizIds?: readonly string[]): StoredQuizResult[] {
  const parsed = parseStoredJson(raw);
  if (!Array.isArray(parsed)) return [];
  const valid = parsed.filter((r): r is StoredQuizResult =>
    !!r && typeof r.quizId === "string" && r.quizId.length > 0 &&
    (!quizIds || quizIds.includes(r.quizId)) &&
    typeof r.userAnswer === "string" && typeof r.isCorrect === "boolean" &&
    Number.isInteger(r.attemptNumber) && r.attemptNumber >= 1 && r.attemptNumber <= 3 &&
    typeof r.scoreEarned === "number" && Number.isFinite(r.scoreEarned) && r.scoreEarned >= 0 &&
    typeof r.timestamp === "string" && Number.isFinite(Date.parse(r.timestamp)));
  return [...new Map(valid.map(r => [r.quizId, r])).values()];
}

export function ownsStoredCourse(value: unknown, learnerId: string, courseId: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return !!learnerId && record.userId === learnerId && record.courseId === courseId &&
    typeof record.id === "string" && typeof record.progress === "number" &&
    Number.isFinite(record.progress) && record.progress >= 0 && record.progress <= 100;
}
