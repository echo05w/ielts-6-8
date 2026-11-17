/**
 * Authored speaking prompts (original text written for this programme).
 * Not official IELTS questions. Labelled "authored" wherever shown.
 */
export const CUE_CARDS = [
  {
    id: "cue-first-job",
    topic: "A job you would like to have in the future",
    points: [
      "what the job is",
      "what qualifications or skills it needs",
      "why you would enjoy it",
      "and explain whether you think it is realistic for you",
    ],
  },
  {
    id: "cue-local-place",
    topic: "A place in your town or city that you like to visit",
    points: [
      "where it is",
      "what you can do there",
      "how often you go there and with whom",
      "and explain why it is important to you",
    ],
  },
  {
    id: "cue-learning",
    topic: "A time you learned something difficult",
    points: [
      "what you learned",
      "how you learned it",
      "what made it difficult",
      "and explain how you felt when you succeeded",
    ],
  },
] as const;

export const PART1_QUESTIONS = [
  "What do you do in your free time?",
  "Do you prefer spending time alone or with other people? Why?",
  "How has your daily routine changed in recent years?",
];

export const PART3_QUESTIONS = [
  "Do you think young people today have more opportunities than previous generations? Why?",
  "How might technology change the way people learn in the next twenty years?",
];

export function cueForDay(day: number) {
  return CUE_CARDS[day % CUE_CARDS.length];
}
