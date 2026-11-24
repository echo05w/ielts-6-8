/**
 * Listening coach: after a learner submits, find WHERE in the recording's script each answer was and say how
 * to do better. Pure functions (no network). The line is found by word overlap with the question, the right
 * answer and its explanation, so it is a strong pointer, not a guarantee.
 */
import type { ListeningSet } from "@/lib/listening-items";
import type { GapQuestion } from "@/lib/listening-gaps";
import { locate } from "@/lib/reading-evidence";

export type ListeningEvidence = { line: number; speaker: string; text: string };
export type ListeningQuestionCoach = { evidence: ListeningEvidence | null; tip: string };
export type ListeningCoach = { questions: Record<string, ListeningQuestionCoach>; summary: string[] };

function split(line: string): { speaker: string; text: string } {
  const m = line.match(/^([A-Za-z][A-Za-z ]{0,24}):\s+(.*)$/);
  return m ? { speaker: m[1], text: m[2] } : { speaker: "Narrator", text: line };
}

const BASE_MCQ =
  "Read the options before the audio starts and underline the key idea in each. Speakers usually mention every option, so wait for the one that is confirmed at the end, and listen for corrections such as actually, instead, no wait.";

export function buildListeningCoach(
  set: ListeningSet,
  gaps: GapQuestion[],
  answers: { id: string; given: string; isCorrect: boolean }[],
  seconds?: number | null,
): ListeningCoach {
  const bodies = set.transcript.map((l) => split(l).text);
  const questions: Record<string, ListeningQuestionCoach> = {};

  for (const q of set.questions) {
    const a = answers.find((x) => x.id === q.id);
    const hit = locate(bodies, { text: q.text, explanation: q.explanation, correct: q.options[q.answer] ?? "" });
    let tip = BASE_MCQ;
    if (a && !a.isCorrect) {
      const chosen = q.options[Number(a.given)];
      tip = chosen
        ? `You chose "${chosen}". It was probably mentioned as a distractor, so the speaker said it but then moved on or changed it. ${BASE_MCQ}`
        : `You did not choose an option. ${BASE_MCQ}`;
    }
    questions[q.id] = { evidence: hit ? { line: hit.block, speaker: split(set.transcript[hit.block]).speaker, text: hit.text } : null, tip };
  }

  for (const g of gaps) {
    const a = answers.find((x) => x.id === g.id);
    // The gap sentence comes from the script, so the line that contains its text before the blank is the source.
    const head = g.text.split("________")[0].trim();
    const idx = bodies.findIndex((b) => head.length > 0 && b.startsWith(head.slice(0, Math.min(head.length, 30))));
    const line = idx >= 0 ? idx : bodies.findIndex((b) => b.includes(g.answers[0]));
    let tip = "Write exactly what you hear. Numbers and times are tested often: check you did not swap pairs that sound alike, such as 13 and 30 (the stress is on -teen or on -ty), or 15 and 50.";
    if (a && !a.isCorrect && a.given.trim() === "") tip = `You left this blank. Always write something: a guess costs nothing. ${tip}`;
    questions[g.id] = { evidence: line >= 0 ? { line, speaker: split(set.transcript[line]).speaker, text: bodies[line] } : null, tip };
  }

  const wrongMc = set.questions.filter((q) => !answers.find((x) => x.id === q.id)?.isCorrect).length;
  const wrongGaps = gaps.filter((g) => !answers.find((x) => x.id === g.id)?.isCorrect).length;
  const summary: string[] = [];
  if (wrongMc + wrongGaps === 0) {
    summary.push("All correct. Next step: listen once more without the transcript and write down every number you hear, then check yourself against the script.");
  } else {
    if (wrongMc) summary.push(`${wrongMc} multiple choice missed. Before the audio, read the options and predict what the speaker might say. During it, mark an option only when the speaker confirms it, not when it is first mentioned.`);
    if (wrongGaps) summary.push(`${wrongGaps} gap-fill missed. Check the transcript below for the exact words, then replay that line slowly and write it from memory (dictation).`);
    summary.push("Tap each highlighted line in the transcript, listen again at slow speed, and notice the word that sounded different from what you expected.");
  }
  if (seconds && seconds > 0 && Math.round(seconds / 60) > 15) {
    summary.push("You took a long time. In the real test you hear the audio once with no pause, so practise answering while listening, not afterwards.");
  }
  summary.push("Missed questions are saved to your review notebook automatically. Redo them in two days.");
  return { questions, summary };
}
