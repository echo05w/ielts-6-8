import { deriveGaps, normaliseAnswer, gapCorrect } from "../web/src/lib/listening-gaps.ts";
import { LISTENING_BANK_2 } from "../web/src/lib/content/listening-bank-2.ts";
let zero = 0, tot = 0;
for (const s of LISTENING_BANK_2) { const g = deriveGaps(s.id, s.transcript); tot += g.length; if (g.length < 2) zero++; }
console.log("sets", LISTENING_BANK_2.length, "gaps", tot, "sets with <2:", zero);
const g = deriveGaps("gym-membership", LISTENING_BANK_2.find(s=>s.id==="gym-membership").transcript);
console.log(g.map(x => x.text + " => " + x.answers[0]));
console.log(normaliseAnswer("Forty-two"), normaliseAnswer("?42"), gapCorrect("42", {id:"x",text:"",answers:["forty-two"]}), gapCorrect("4pm",{id:"x",text:"",answers:["four"]}));
