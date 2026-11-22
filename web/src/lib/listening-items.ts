/**
 * Listening sets. The scripts and questions below are original, written for this programme.
 *
 * Audio is NOT included. To use a set, record or generate the script yourself (or use your own
 * licensed audio) and save it as an MP3 at web/public/audio/<audioFile>. Until a file exists the
 * page says so and no questions can be submitted. Learners never see the transcript before submitting.
 */

import { spreadAnswer } from "@/lib/answer-spread";
import { LISTENING_BANK_2 } from "@/lib/content/listening-bank-2";

export type ListeningQuestion = {
  id: string;
  text: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type ListeningSet = {
  id: string;
  title: string;
  audioFile: string;
  transcript: string[];
  questions: ListeningQuestion[];
};

export const LISTENING_SETS: ListeningSet[] = [
  {
    id: "library-join",
    title: "Joining the city library",
    audioFile: "listening/library-join.mp3",
    transcript: [
      "Receptionist: Good morning, City Library. How can I help?",
      "Student: Hi. I'd like to join and borrow books for the term. Do I need an ID?",
      "Receptionist: You'll need a photo ID and proof of address, such as a utility bill from the last three months.",
      "Student: Okay. And how many books can I take out?",
      "Receptionist: Members can borrow up to eight books at once for three weeks. Reference books and DVDs stay in the building.",
      "Student: Can I renew online?",
      "Receptionist: Yes, from our website, as long as nobody else has requested the book. You can renew twice.",
      "Student: What about fines?",
      "Receptionist: Late returns cost twenty pence a day. If you're going to be late, just tell us.",
    ],
    questions: [
      {
        id: "lib-1",
        text: "What must the student show to join?",
        options: ["A passport only", "A photo ID and proof of address", "A student card and a library card"],
        answer: 1,
        explanation: "The receptionist asks for a photo ID and proof of address.",
      },
      {
        id: "lib-2",
        text: "How many books can a member borrow at once?",
        options: ["Four", "Eight", "Twelve"],
        answer: 1,
        explanation: "Members can borrow up to eight books at once.",
      },
      {
        id: "lib-3",
        text: "Which items must stay in the building?",
        options: ["Novels", "Reference books and DVDs", "Magazines"],
        answer: 1,
        explanation: "Reference books and DVDs stay in the library.",
      },
      {
        id: "lib-4",
        text: "How many times can a loan be renewed?",
        options: ["Once", "Twice", "Never"],
        answer: 1,
        explanation: "The receptionist says you can renew twice.",
      },
      {
        id: "lib-5",
        text: "How much is a late fine per day?",
        options: ["Ten pence", "Twenty pence", "Fifty pence"],
        answer: 1,
        explanation: "Late returns cost twenty pence a day.",
      },
    ],
  },
  {
    id: "botanic-garden",
    title: "Visiting the botanic garden",
    audioFile: "listening/botanic-garden.mp3",
    transcript: [
      "Guide: Welcome to Riverside Botanic Garden. The glasshouse is closed on Mondays for maintenance, so today is a good day for the outdoor beds.",
      "The water garden, near the north gate, is the oldest part of the site. It was built in 1890.",
      "Please keep to the paths. The bulbs in the spring borders are fragile.",
      "Photography is allowed everywhere except the seed archive, which holds dried samples and is kept dark.",
      "The café closes at four. The gift shop stays open until half past five.",
      "Guided walks leave from the visitor centre at eleven and at two. They last about fifty minutes.",
    ],
    questions: [
      {
        id: "bot-1",
        text: "Why is the glasshouse closed today?",
        options: ["It is Monday, when it is closed for maintenance", "It is being repaired after a storm", "It is closed for a private event"],
        answer: 0,
        explanation: "The glasshouse closes on Mondays for maintenance.",
      },
      {
        id: "bot-2",
        text: "When was the water garden built?",
        options: ["1809", "1890", "1908"],
        answer: 1,
        explanation: "The guide says the water garden was built in 1890.",
      },
      {
        id: "bot-3",
        text: "Why should visitors keep to the paths?",
        options: ["The ground is wet", "The spring bulbs are fragile", "It is a safety rule for children"],
        answer: 1,
        explanation: "The bulbs in the spring borders are fragile.",
      },
      {
        id: "bot-4",
        text: "Where is photography not allowed?",
        options: ["The seed archive", "The glasshouse", "The gift shop"],
        answer: 0,
        explanation: "Photography is allowed everywhere except the seed archive.",
      },
      {
        id: "bot-5",
        text: "What time does the café close?",
        options: ["Four o'clock", "Half past five", "Eleven o'clock"],
        answer: 0,
        explanation: "The café closes at four; the gift shop closes later.",
      },
    ],
  },
  {
    id: "train-change",
    title: "Changing a train booking",
    audioFile: "listening/train-change.mp3",
    transcript: [
      "Agent: Hello, Northgate Travel, Imran speaking.",
      "Caller: Hi, I booked a train to Leeds for next Thursday, but I need to change the departure time.",
      "Agent: Certainly. Can I take your booking reference?",
      "Caller: It's NG four seven two one.",
      "Agent: Thanks. Your train leaves at eight fifteen. The next one is at nine forty, but it arrives in Leeds an hour later.",
      "Caller: That's a problem. Is there one at about ten?",
      "Agent: There's a ten-oh-five. Standard class is full, but first class has seats, which costs twelve pounds extra.",
      "Caller: Then I'll take the ten-oh-five in first class.",
      "Agent: No problem. There's no change fee because it's a schedule change. I'll email the new ticket within the hour.",
    ],
    questions: [
      {
        id: "trn-1",
        text: "What is the caller's main purpose?",
        options: ["To cancel a trip", "To change a departure time", "To ask for a refund"],
        answer: 1,
        explanation: "The caller needs to change the departure time.",
      },
      {
        id: "trn-2",
        text: "What does the agent ask the caller for?",
        options: ["A passport number", "A booking reference", "A home address"],
        answer: 1,
        explanation: "The agent asks for the booking reference.",
      },
      {
        id: "trn-3",
        text: "Why does the caller reject the nine-forty train?",
        options: ["It is too expensive", "It arrives too late", "It is sold out"],
        answer: 1,
        explanation: "It arrives in Leeds an hour later than the caller wants.",
      },
      {
        id: "trn-4",
        text: "How much extra does first class cost?",
        options: ["Nothing", "Twelve pounds", "Twenty pounds"],
        answer: 1,
        explanation: "First class costs twelve pounds extra.",
      },
      {
        id: "trn-5",
        text: "What happens to the change fee?",
        options: ["It is charged to the card", "It is not charged", "It is half price"],
        answer: 1,
        explanation: "There is no change fee for a schedule change.",
      },
    ],
  },
];

/** Moves correct answers off the always-second position (see answer-spread.ts). */
export function withSpreadAnswers(set: ListeningSet): ListeningSet {
  return { ...set, questions: set.questions.map((q) => spreadAnswer(`${set.id}:${q.id}`, q)) };
}

/** Every daily set: the three originals first (so days 1–3 are unchanged), then the second bank. */
export const ALL_LISTENING_SETS: ListeningSet[] = [...LISTENING_SETS, ...LISTENING_BANK_2];

const SPREAD_SETS = ALL_LISTENING_SETS.map(withSpreadAnswers);

/** Rotates through the sets so each day gets one. */
export function listeningSetForDay(day: number): ListeningSet {
  // Listening is the focus skill every third day, so count its own occurrences (day 2 → 0, day 5 → 1, …).
  return SPREAD_SETS[Math.floor((day - 1) / 3) % SPREAD_SETS.length];
}

/** A set by index (wraps around); used by the mock test. */
export function listeningSetByIndex(i: number): ListeningSet {
  return SPREAD_SETS[((i % SPREAD_SETS.length) + SPREAD_SETS.length) % SPREAD_SETS.length];
}

/** Scores answers against the answer key. Answers are option indexes as strings. */
export function scoreListening(set: ListeningSet, answers: Record<string, string>) {
  const detail = set.questions.map((q) => {
    const given = answers[q.id];
    return { id: q.id, given: given ?? "", isCorrect: given === String(q.answer) };
  });
  const correct = detail.filter((d) => d.isCorrect).length;
  const total = set.questions.length;
  return { correct, total, percent: Math.round((correct / total) * 100), detail };
}
