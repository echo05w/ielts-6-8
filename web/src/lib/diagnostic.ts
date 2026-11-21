/**
 * Diagnostic assessment: one reading set, one listening set and one writing prompt.
 *
 * All text is original, written for this programme (not IELTS examination material).
 * Listening audio is not included: record the script yourself and save it at
 * web/public/audio/<audioFile>. Until then the listening section is skipped and the estimate is
 * based on reading alone (and says so).
 *
 * The band range is an ESTIMATE from a short practice test. It is not an official IELTS result and
 * must always be shown as a range with that warning. Writing is never turned into a band: it gets
 * the automated checks from writing-feedback.ts only.
 */
import { withSpreadReading, type ReadingPassage, type ReadingQuestion } from "@/lib/reading-passages";
import { withSpreadAnswers, type ListeningSet } from "@/lib/listening-items";

export type DiagnosticForm = {
  id: string;
  reading: ReadingPassage;
  listening: ListeningSet;
  writing: { task: "task2"; prompt: string; minWords: number };
};

const RAW_FORMS: DiagnosticForm[] = [
  {
    id: "diag-a",
    reading: {
      id: "diag-a-reading",
      title: "The Return of the Urban Orchard",
      source: "authored",
      paragraphs: [
        "In the middle of the twentieth century, most of the fruit trees that once lined the streets of European towns were removed. Councils considered them untidy: fallen fruit made pavements slippery, attracted wasps and had to be cleared at public expense. Ornamental trees that produced no fruit, or only small berries, were planted in their place.",
        "Over the past fifteen years, that decision has been quietly reversed in a number of cities. In Bristol, a volunteer group mapped more than four hundred apple, pear and plum trees growing on public land, many of them survivors of older planting schemes. The group now organises harvest days, and the fruit is shared among local schools and food banks rather than left to rot.",
        "Supporters argue that urban orchards do more than provide free food. Researchers at a Danish university found that streets with fruit trees had higher numbers of pollinating insects than similar streets planted only with ornamental species. They were careful to add, however, that their study covered a single summer and that weather may have influenced the results.",
        "Not every resident is enthusiastic. Some householders worry that ripe fruit will be picked by strangers in front of their homes, and maintenance remains a real cost: fruit trees need pruning at least once a year if they are to stay healthy. A few councils have responded by asking residents to adopt individual trees, agreeing to prune them and to report any disease.",
        "Whether the trend will last is uncertain. Planting a tree is cheap; caring for it over thirty years is not. Several of the schemes started in the 2010s depend on grants that run for only five years, and their organisers admit that they have not yet found a way to pay for long-term care.",
      ],
      questions: [
        { id: "da-r1", type: "tfng", text: "Fruit trees were removed from many town streets partly because of the cost of clearing fallen fruit.", answer: "TRUE", explanation: "Paragraph 1: fallen fruit 'had to be cleared at public expense'." },
        { id: "da-r2", type: "mcq", text: "What did the Bristol volunteer group do first?", options: ["Planted four hundred new trees", "Recorded where existing fruit trees were growing", "Sold fruit to local schools", "Asked the council to remove ornamental trees"], answer: 1, explanation: "Paragraph 2: the group 'mapped more than four hundred' trees already growing on public land." },
        { id: "da-r3", type: "tfng", text: "Most of the Bristol trees had been planted by the volunteer group.", answer: "FALSE", explanation: "Paragraph 2: many were 'survivors of older planting schemes', not planted by the group." },
        { id: "da-r4", type: "mcq", text: "What limitation did the Danish researchers point out?", options: ["They studied only one type of insect", "The study lasted a single summer", "They studied only one street", "Their equipment was unreliable"], answer: 1, explanation: "Paragraph 3: the study 'covered a single summer' and weather may have affected it." },
        { id: "da-r5", type: "tfng", text: "The Danish study found that fruit trees reduce air pollution.", answer: "NOT GIVEN", explanation: "The study is about pollinating insects; air pollution is not mentioned." },
        { id: "da-r6", type: "mcq", text: "How have some councils dealt with the cost of maintenance?", options: ["By charging residents for fruit", "By removing the trees again", "By asking residents to look after individual trees", "By hiring more gardeners"], answer: 2, explanation: "Paragraph 4: councils ask residents to 'adopt individual trees' and prune them." },
        { id: "da-r7", type: "tfng", text: "Fruit trees need pruning less than once a year to stay healthy.", answer: "FALSE", explanation: "Paragraph 4: they need pruning 'at least once a year'." },
        { id: "da-r8", type: "mcq", text: "What is the writer's main concern about the future of urban orchards?", options: ["Residents will steal the fruit", "There is no reliable money for long-term care", "Ornamental trees will return", "Insects will damage the fruit"], answer: 1, explanation: "Paragraph 5: grants run for five years and organisers have no way to pay for long-term care." },
      ],
    },
    listening: {
      id: "diag-a-listening",
      title: "Booking a community course",
      audioFile: "listening/diagnostic-a.mp3",
      transcript: [
        "Adviser: Good afternoon, Riverside Community Centre. How can I help?",
        "Caller: Hello. I'm calling about the evening photography course. Is it still running this term?",
        "Adviser: It is. It starts on the fourteenth of March and runs for eight weeks, every Tuesday from seven until nine.",
        "Caller: Great. Do I need my own camera?",
        "Adviser: A phone camera is fine for the first four weeks. After that you'll need a camera with manual settings, but we can lend you one if you pay a small deposit of fifteen pounds.",
        "Caller: And the fee for the course?",
        "Adviser: It's ninety pounds, or sixty for students and people over sixty-five.",
        "Caller: I'm a student, so sixty. Can I pay when I arrive?",
        "Adviser: We ask for payment when you book, because places are limited to twelve. You can pay online or by card over the phone.",
        "Caller: Over the phone, then. Where exactly is the class held?",
        "Adviser: Room 4, on the first floor. The main entrance closes at six, so please use the side door next to the car park.",
      ],
      questions: [
        { id: "da-l1", text: "How long does the course run?", options: ["Four weeks", "Eight weeks", "Twelve weeks"], answer: 1, explanation: "It runs for eight weeks." },
        { id: "da-l2", text: "What do learners need after the first four weeks?", options: ["A phone with a good camera", "A camera with manual settings", "A tripod"], answer: 1, explanation: "After four weeks a camera with manual settings is needed." },
        { id: "da-l3", text: "What is the deposit for borrowing a camera?", options: ["£15", "£60", "£90"], answer: 0, explanation: "The deposit is fifteen pounds." },
        { id: "da-l4", text: "How much will the caller pay for the course?", options: ["£15", "£60", "£90"], answer: 1, explanation: "The caller is a student, so the fee is sixty pounds." },
        { id: "da-l5", text: "Why must the course be paid for when booking?", options: ["The centre has no card machine", "Places are limited", "The price will rise soon"], answer: 1, explanation: "Places are limited to twelve." },
        { id: "da-l6", text: "Which entrance should learners use in the evening?", options: ["The main entrance", "The side door next to the car park", "The door on the first floor"], answer: 1, explanation: "The main entrance closes at six; use the side door by the car park." },
      ],
    },
    writing: {
      task: "task2",
      prompt:
        "Some people think that cities should spend money on planting trees and creating parks, while others believe this money would be better spent on housing. Discuss both views and give your own opinion.",
      minWords: 250,
    },
  },
  {
    id: "diag-b",
    reading: {
      id: "diag-b-reading",
      title: "Why We Misjudge Time",
      source: "authored",
      paragraphs: [
        "Most people have noticed that a holiday seems to pass quickly while it is happening, yet feels long when they look back on it. Psychologists call this the 'holiday paradox'. It arises because the brain uses two different methods to judge time: one while an experience is taking place, and another when it is remembered later.",
        "While we are busy, we pay little attention to time itself, so the hours seem to fly. In memory, however, duration is judged largely by the number of new and distinct events we can recall. A week spent exploring an unfamiliar city produces many separate memories and therefore seems long afterwards; a routine week at work produces few and seems to have vanished.",
        "This explains a common complaint of adults: that the years pass faster as they grow older. Children meet new situations constantly, from the first day at school to learning to ride a bicycle, and each leaves a clear memory. Adult life, by contrast, contains more repetition. One researcher has suggested that the feeling of acceleration is not inevitable, and that people who regularly try unfamiliar activities report that time seems to slow down.",
        "Laboratory studies support part of this account. In one experiment, volunteers watched two films of equal length; the one containing more scene changes was later judged to have been longer. The researchers noted, though, that the volunteers were all university students and that older people might respond differently.",
        "None of this means that clocks are unreliable. The point is rather that our sense of time is constructed by the mind, and that we have some control over it. Variety, it seems, is the simplest way to make a life feel longer.",
      ],
      questions: [
        { id: "db-r1", type: "tfng", text: "According to the passage, the brain judges time in the same way during and after an experience.", answer: "FALSE", explanation: "Paragraph 1: the brain uses two different methods." },
        { id: "db-r2", type: "mcq", text: "In memory, what mainly makes a period seem long?", options: ["How tired we felt", "The number of new and distinct events we recall", "How much we enjoyed it", "How often we checked the time"], answer: 1, explanation: "Paragraph 2: duration is judged by the number of new and distinct events recalled." },
        { id: "db-r3", type: "tfng", text: "A routine working week usually seems long when remembered.", answer: "FALSE", explanation: "Paragraph 2: a routine week 'seems to have vanished'." },
        { id: "db-r4", type: "mcq", text: "Why do children's years seem to pass slowly?", options: ["They sleep more than adults", "They experience many new situations", "They have no sense of time", "They spend less time at school"], answer: 1, explanation: "Paragraph 3: children meet new situations constantly, each leaving a clear memory." },
        { id: "db-r5", type: "tfng", text: "One researcher believes adults can make time seem to slow down.", answer: "TRUE", explanation: "Paragraph 3: the feeling is 'not inevitable' and unfamiliar activities make time seem slower." },
        { id: "db-r6", type: "mcq", text: "In the film experiment, which film was judged longer?", options: ["The one with more scene changes", "The one watched first", "The one with music", "The longer film"], answer: 0, explanation: "Paragraph 4: the film with more scene changes was judged longer; both were equal length." },
        { id: "db-r7", type: "tfng", text: "The film experiment included volunteers of all ages.", answer: "FALSE", explanation: "Paragraph 4: the volunteers were all university students." },
        { id: "db-r8", type: "tfng", text: "The writer recommends replacing clocks with personal judgement.", answer: "NOT GIVEN", explanation: "Paragraph 5 says clocks are not unreliable; it makes no such recommendation." },
      ],
    },
    listening: {
      id: "diag-b-listening",
      title: "A volunteer induction talk",
      audioFile: "listening/diagnostic-b.mp3",
      transcript: [
        "Coordinator: Welcome, everyone, and thank you for volunteering at the Greenway Nature Reserve. I'll go through a few practical points before we start.",
        "Coordinator: Volunteer sessions run on Saturdays and Wednesdays. Saturday sessions are the busiest, so if you can only come once a fortnight, we'd prefer you to choose Wednesday.",
        "Coordinator: Everyone must sign in at the visitor centre, not at the car park gate, so we know who is on site in an emergency.",
        "Coordinator: We provide gloves and tools, but please bring your own waterproof boots. The paths near the lake flood after rain.",
        "Coordinator: Lunch isn't provided, although there's a kettle in the volunteers' room and you're welcome to use it.",
        "Coordinator: Finally, if you find an injured animal, don't move it yourself. Note where it is and call the ranger on the number printed on your badge.",
      ],
      questions: [
        { id: "db-l1", text: "Which day are occasional volunteers asked to choose?", options: ["Saturday", "Wednesday", "Sunday"], answer: 1, explanation: "Volunteers coming once a fortnight should choose Wednesday." },
        { id: "db-l2", text: "Where must volunteers sign in?", options: ["At the car park gate", "At the visitor centre", "In the volunteers' room"], answer: 1, explanation: "Sign in at the visitor centre, not the car park gate." },
        { id: "db-l3", text: "Why does the centre need volunteers to sign in?", options: ["To pay them", "To know who is on site in an emergency", "To give out badges"], answer: 1, explanation: "So they know who is on site in an emergency." },
        { id: "db-l4", text: "What must volunteers bring themselves?", options: ["Gloves", "Tools", "Waterproof boots"], answer: 2, explanation: "Gloves and tools are provided; bring waterproof boots." },
        { id: "db-l5", text: "What is available in the volunteers' room?", options: ["Lunch", "A kettle", "Spare boots"], answer: 1, explanation: "There is a kettle; lunch is not provided." },
        { id: "db-l6", text: "What should a volunteer do if they find an injured animal?", options: ["Take it to the visitor centre", "Call the ranger and say where it is", "Move it somewhere safe"], answer: 1, explanation: "Don't move it; note where it is and call the ranger." },
      ],
    },
    writing: {
      task: "task2",
      prompt:
        "Many people now work longer hours than in the past and have less free time. What are the causes of this, and what effects does it have on individuals and society?",
      minWords: 250,
    },
  },
];

/** Correct answers spread across positions (see answer-spread.ts); every use goes through this list. */
export const DIAGNOSTIC_FORMS: DiagnosticForm[] = RAW_FORMS.map((f) => ({
  ...f,
  reading: withSpreadReading(f.reading),
  listening: withSpreadAnswers(f.listening),
}));

/** Programme days on which the diagnostic is recommended. Learners may also take it at any time. */
export const CHECKPOINT_DAYS = [1, 30, 60, 90, 120, 150, 180];

/** Minimum gap before another diagnostic is suggested, so the estimate is not retaken daily. */
export const DIAGNOSTIC_GAP_DAYS = 21;

/** Alternates forms so a repeat attempt does not reuse the passage just seen. */
export function formForAttempt(previousAttempts: number): DiagnosticForm {
  return DIAGNOSTIC_FORMS[previousAttempts % DIAGNOSTIC_FORMS.length];
}

export function formById(id: string): DiagnosticForm | undefined {
  return DIAGNOSTIC_FORMS.find((f) => f.id === id);
}

/** Is a diagnostic suggested now? Day 1, and at each checkpoint, if none was taken recently. */
export function diagnosticDue(programmeDay: number | null, lastCompletedAt: Date | null, now: Date): boolean {
  if (!lastCompletedAt) return true;
  const days = (now.getTime() - lastCompletedAt.getTime()) / 86_400_000;
  if (days < DIAGNOSTIC_GAP_DAYS) return false;
  if (programmeDay === null) return true;
  return CHECKPOINT_DAYS.some((d) => programmeDay >= d && programmeDay < d + DIAGNOSTIC_GAP_DAYS);
}

// ---- Scoring ----------------------------------------------------------------

export function readingAnswerIsCorrect(q: ReadingQuestion, given: string | undefined): boolean {
  if (given === undefined) return false;
  return q.type === "tfng" ? given === q.answer : given === String(q.answer);
}

/**
 * Raw-score-to-band guides on the 40-question scale, as commonly published for practice use.
 * Each row: [minimum raw score out of 40, band]. Approximate; real conversions vary by test.
 */
const READING_GUIDE: [number, number][] = [
  [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 2],
];
const LISTENING_GUIDE: [number, number][] = [
  [39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 2],
];

function bandFromFraction(fraction: number, guide: [number, number][]): number {
  const raw = Math.max(0, Math.min(40, fraction * 40));
  for (const [min, band] of guide) if (raw >= min) return band;
  return guide[guide.length - 1][1];
}

export type SkillEstimate = { skill: "reading" | "listening"; correct: number; total: number; low: number; high: number };

/**
 * A short test is noisy, so the estimate is a range: the band for the score plus and minus one
 * standard error of the proportion (with p held away from 0 and 1 so a perfect or zero score still
 * gets a range).
 */
export function estimateSkill(skill: "reading" | "listening", correct: number, total: number): SkillEstimate {
  const guide = skill === "reading" ? READING_GUIDE : LISTENING_GUIDE;
  const p = correct / total;
  const pc = Math.min(0.9, Math.max(0.1, p));
  const se = Math.sqrt((pc * (1 - pc)) / total);
  return {
    skill,
    correct,
    total,
    low: bandFromFraction(p - se, guide),
    high: bandFromFraction(p + se, guide),
  };
}

const floorHalf = (n: number) => Math.floor(n * 2) / 2;
const ceilHalf = (n: number) => Math.ceil(n * 2) / 2;

export type BandEstimate = {
  low: number;
  high: number;
  basedOn: ("reading" | "listening")[];
  skills: SkillEstimate[];
};

/** Combined range across the skills that were measured. Always at least one band wide. */
export function estimateBand(reading: { correct: number; total: number }, listening: { correct: number; total: number } | null): BandEstimate {
  const skills = [estimateSkill("reading", reading.correct, reading.total)];
  if (listening) skills.push(estimateSkill("listening", listening.correct, listening.total));
  let low = floorHalf(skills.reduce((s, k) => s + k.low, 0) / skills.length);
  let high = ceilHalf(skills.reduce((s, k) => s + k.high, 0) / skills.length);
  if (high - low < 1) {
    // Widen around the middle, staying inside 0..9.
    const mid = (low + high) / 2;
    low = Math.max(0, floorHalf(mid - 0.5));
    high = Math.min(9, ceilHalf(mid + 0.5));
    if (high - low < 1) low = Math.max(0, high - 1);
  }
  return { low, high, basedOn: skills.map((s) => s.skill), skills };
}

export function formatBand(n: number): string {
  return n.toFixed(1);
}
