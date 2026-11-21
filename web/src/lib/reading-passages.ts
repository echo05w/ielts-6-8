/**
 * Authored reading passages (original text written for this programme).
 * Not IELTS examination material. Labelled "authored" wherever shown.
 */
import { READING_BANK_2 } from "@/lib/content/reading-bank-2";
import { spreadAnswer } from "@/lib/answer-spread";

export type ReadingQuestion =
  | { id: string; type: "tfng"; text: string; answer: "TRUE" | "FALSE" | "NOT GIVEN"; explanation: string }
  | { id: string; type: "mcq"; text: string; options: string[]; answer: number; explanation: string };

export type ReadingPassage = {
  id: string;
  title: string;
  paragraphs: string[];
  questions: ReadingQuestion[];
  source: "authored";
};

/** Moves multiple-choice answers off the always-second position (see answer-spread.ts). */
export function withSpreadReading(p: ReadingPassage): ReadingPassage {
  return {
    ...p,
    questions: p.questions.map((q) => (q.type === "mcq" ? spreadAnswer(`${p.id}:${q.id}`, q) : q)),
  };
}

const RAW_PASSAGES: ReadingPassage[] = [
  {
    id: "night-market",
    title: "A Market After Dark",
    source: "authored",
    paragraphs: [
      "When the council of Harlow Bay closed its old fish market in 2019, many traders feared they would lose their livelihoods. Instead, a small group of stallholders proposed something unusual: a market that opened after sunset, on the harbour front. The idea was approved on a trial basis for one summer.",
      "The first season drew far more people than anyone expected. Local families came for the cheap food, but so did students and visitors from neighbouring towns, many of whom had never considered a trip to the bay. Stallholders reported that evening sales were, on average, two and a half times higher than their daytime takings had been.",
      "Not everyone was pleased. Residents living close to the harbour complained about noise until midnight, and the council agreed to limit music and close the site at eleven. Traders accepted the restrictions, arguing that a quieter market was still a successful one.",
    ],
    questions: [
      { id: "nm1", type: "tfng", text: "Visitors from outside Harlow Bay came to the night market.", answer: "TRUE", explanation: "The passage says visitors came from neighbouring towns." },
      { id: "nm2", type: "mcq", text: "Why was the night market first approved?", options: ["To replace a failing fishing industry", "As a trial to see whether it would work", "At the request of students", "To reduce the number of traders"], answer: 1, explanation: "It was approved on a trial basis for one summer." },
      { id: "nm3", type: "tfng", text: "Evening sales were lower than daytime sales.", answer: "FALSE", explanation: "Evening sales were about two and a half times higher." },
      { id: "nm4", type: "mcq", text: "What did the council do after residents complained?", options: ["Closed the market permanently", "Moved it to another town", "Limited music and closing time", "Fined the stallholders"], answer: 2, explanation: "The council limited music and closed the site at eleven." },
      { id: "nm5", type: "tfng", text: "The traders were paid compensation for the restrictions.", answer: "NOT GIVEN", explanation: "The passage does not mention any compensation." },
    ],
  },
  {
    id: "songs-vocabulary",
    title: "Learning Words Through Songs",
    source: "authored",
    paragraphs: [
      "Many language teachers have long argued that songs can help students remember vocabulary. Repetition, rhythm and melody make words easier to recall than a list of isolated phrases. A recent classroom study in a secondary school tested this idea with two groups of students learning English over one term. The first group studied the same vocabulary through songs; the second used printed word lists.",
      "At the end of the term, the song group remembered noticeably more words when tested a month later. However, the researchers noted that the difference was mostly visible for nouns and simple verbs. Abstract words, such as 'opportunity' or 'reluctant', showed little difference between the two groups.",
      "The study's authors caution that its sample was small, and that the teachers who ran the songs lessons were more experienced. They suggest that further research should compare groups taught by teachers of similar experience.",
    ],
    questions: [
      { id: "sv1", type: "tfng", text: "Teachers have generally rejected the use of songs in language lessons.", answer: "FALSE", explanation: "The passage says many teachers have argued that songs help." },
      { id: "sv2", type: "mcq", text: "What difference did the study find for the song group?", options: ["They had better grammar", "They remembered more words a month later", "They finished the term earlier", "They wrote more essays"], answer: 1, explanation: "The song group remembered noticeably more words when tested a month later." },
      { id: "sv3", type: "tfng", text: "Students in the song group did better with abstract words.", answer: "FALSE", explanation: "Abstract words showed little difference between the groups." },
      { id: "sv4", type: "mcq", text: "Which limitation do the authors mention?", options: ["The study lasted only one day", "The sample was small", "The students were too young", "The songs were too difficult"], answer: 1, explanation: "The authors caution that the sample was small." },
      { id: "sv5", type: "tfng", text: "The study was conducted in a university.", answer: "FALSE", explanation: "The passage says the study took place in a secondary school, which contradicts the statement." },
    ],
  },
  {
    id: "urban-trees",
    title: "Trees in the City",
    source: "authored",
    paragraphs: [
      "Cities are often hotter than the countryside around them, an effect known as the urban heat island. Concrete and asphalt absorb sunlight during the day and release it slowly at night. Planting trees is one of the most effective ways to counter this, because leaves provide shade and release water vapour through transpiration.",
      "Planners in one large city began a programme to plant 40,000 street trees over ten years. Early measurements showed that streets with mature trees were, on hot afternoons, several degrees cooler than similar streets without them. The benefits were not only thermal. Residents in tree-lined streets reported feeling less stressed, and the trees reduced the amount of rainwater flowing into drains during storms.",
      "Maintenance, however, proved expensive. Young trees need regular watering for their first three years, and some species were damaged by pollution. The city therefore chose hardier varieties and linked the project to local volunteer groups.",
    ],
    questions: [
      { id: "ut1", type: "tfng", text: "Concrete and asphalt release heat quickly at night.", answer: "FALSE", explanation: "The passage says they release heat slowly." },
      { id: "ut2", type: "mcq", text: "Why do trees reduce urban temperatures?", options: ["They absorb rainwater", "They provide shade and release water vapour", "They block the wind", "They reduce traffic"], answer: 1, explanation: "Leaves provide shade and release water vapour." },
      { id: "ut3", type: "tfng", text: "The city planted 40,000 trees within five years.", answer: "FALSE", explanation: "The programme was planned over ten years." },
      { id: "ut4", type: "mcq", text: "Which problem did the city face?", options: ["Tree roots damaged pavements", "Maintenance was costly", "Residents opposed the trees", "The trees grew too slowly"], answer: 1, explanation: "The passage says maintenance proved expensive." },
      { id: "ut5", type: "tfng", text: "The city later chose different tree varieties because of earlier problems.", answer: "TRUE", explanation: "It chose hardier varieties after some species were damaged." },
    ],
  },
  ...READING_BANK_2,
];

export const READING_PASSAGES: ReadingPassage[] = RAW_PASSAGES.map(withSpreadReading);

export function passageForDay(day: number): ReadingPassage {
  // Reading is the focus skill every third day, so count its own occurrences (day 1 → 0, day 4 → 1, …).
  return READING_PASSAGES[Math.floor((day - 1) / 3) % READING_PASSAGES.length];
}

export function passageById(id: string): ReadingPassage | undefined {
  return READING_PASSAGES.find((p) => p.id === id);
}

/** Scores answers. Missing answers count as wrong. */
export function scoreReading(passage: ReadingPassage, answers: Record<string, string>) {
  let correct = 0;
  const detail = passage.questions.map((q) => {
    const given = answers[q.id] ?? "";
    let isCorrect = false;
    if (q.type === "tfng") {
      isCorrect = given === q.answer;
    } else {
      isCorrect = given !== "" && Number(given) === q.answer;
    }
    if (isCorrect) correct++;
    return { id: q.id, given, isCorrect };
  });
  const total = passage.questions.length;
  return { correct, total, percent: Math.round((correct / total) * 100), detail };
}
