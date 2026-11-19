/**
 * Authored vocabulary bank (original definitions and examples written for this programme).
 * Not an official IELTS word list. Labelled "authored" wherever shown.
 */
import { VOCABULARY_BANK_2 } from "@/lib/content/vocabulary-bank-2";
export type VocabItem = {
  id: string;
  word: string;
  partOfSpeech: string;
  definition: string;
  example: string;
  collocations: string[];
};

export const VOCABULARY: VocabItem[] = [
  { id: "v-mitigate", word: "mitigate", partOfSpeech: "verb", definition: "to make something less severe or harmful", example: "New drainage was built to mitigate the flooding.", collocations: ["mitigate the effects", "mitigate a risk"] },
  { id: "v-substantial", word: "substantial", partOfSpeech: "adjective", definition: "large in amount or size", example: "The project required a substantial investment.", collocations: ["substantial evidence", "substantial increase"] },
  { id: "v-reluctant", word: "reluctant", partOfSpeech: "adjective", definition: "unwilling and hesitant", example: "She was reluctant to change her plans at the last minute.", collocations: ["reluctant to accept", "reluctant agreement"] },
  { id: "v-undertake", word: "undertake", partOfSpeech: "verb", definition: "to commit yourself to a task and begin it", example: "The team will undertake a survey next spring.", collocations: ["undertake research", "undertake a responsibility"] },
  { id: "v-consistent", word: "consistent", partOfSpeech: "adjective", definition: "staying the same over time; regular", example: "Her results have been consistent throughout the year.", collocations: ["consistent with", "consistent performance"] },
  { id: "v-address", word: "address", partOfSpeech: "verb", definition: "to deal with a problem or question", example: "The report does not address the question of cost.", collocations: ["address a concern", "address the issue"] },
  { id: "v-fluctuate", word: "fluctuate", partOfSpeech: "verb", definition: "to change often and unpredictably", example: "Prices fluctuate depending on the season.", collocations: ["fluctuate widely", "fluctuate between"] },
  { id: "v-enhance", word: "enhance", partOfSpeech: "verb", definition: "to improve the quality or value of something", example: "Good lighting can enhance the appearance of a room.", collocations: ["enhance performance", "enhance understanding"] },
  { id: "v-considerable", word: "considerable", partOfSpeech: "adjective", definition: "great in amount, degree or importance", example: "The change caused considerable confusion.", collocations: ["considerable effort", "considerable amount"] },
  { id: "v-approach", word: "approach", partOfSpeech: "noun", definition: "a way of dealing with something", example: "The school adopted a new approach to teaching maths.", collocations: ["a practical approach", "take an approach"] },
  { id: "v-sustain", word: "sustain", partOfSpeech: "verb", definition: "to keep something going over a long period", example: "The region cannot sustain this level of growth.", collocations: ["sustain interest", "sustain growth"] },
  { id: "v-ambiguous", word: "ambiguous", partOfSpeech: "adjective", definition: "having more than one possible meaning", example: "The instructions were ambiguous, so we asked for clarification.", collocations: ["ambiguous wording", "remain ambiguous"] },
  { id: "v-compelling", word: "compelling", partOfSpeech: "adjective", definition: "strong enough to convince or hold your attention", example: "The evidence was compelling.", collocations: ["compelling argument", "compelling reason"] },
  { id: "v-scarce", word: "scarce", partOfSpeech: "adjective", definition: "not available in sufficient amounts", example: "Clean water became scarce during the drought.", collocations: ["become scarce", "scarce resources"] },
  { id: "v-decline", word: "decline", partOfSpeech: "noun", definition: "a gradual fall in quantity or quality", example: "There has been a steady decline in local employment.", collocations: ["a sharp decline", "decline in numbers"] },
  { id: "v-accessible", word: "accessible", partOfSpeech: "adjective", definition: "easy to reach, use or understand", example: "The new library is accessible by bus.", collocations: ["accessible to all", "easily accessible"] },
  { id: "v-profound", word: "profound", partOfSpeech: "adjective", definition: "very great or deep", example: "The discovery had a profound effect on medicine.", collocations: ["profound impact", "profound change"] },
  { id: "v-deteriorate", word: "deteriorate", partOfSpeech: "verb", definition: "to become worse", example: "Her health deteriorated over the winter.", collocations: ["rapidly deteriorate", "deteriorate further"] },
  { id: "v-incentive", word: "incentive", partOfSpeech: "noun", definition: "something that encourages a person to act", example: "Tax breaks are an incentive for businesses to invest.", collocations: ["provide an incentive", "financial incentive"] },
  { id: "v-coherent", word: "coherent", partOfSpeech: "adjective", definition: "logical and clearly connected", example: "Her essay presented a coherent argument.", collocations: ["coherent argument", "coherent plan"] },
  ...VOCABULARY_BANK_2,
];

/** Five words per day, cycling through the bank. */
export function wordsForDay(day: number): VocabItem[] {
  const start = ((day - 1) * 5) % VOCABULARY.length;
  return Array.from({ length: 5 }, (_, i) => VOCABULARY[(start + i) % VOCABULARY.length]);
}
