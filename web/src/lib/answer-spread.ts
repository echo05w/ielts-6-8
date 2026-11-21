/**
 * The authored question banks were written with most correct answers in the second position, so picking
 * "B" every time scored far above chance. spreadAnswer moves each question's correct option to a fixed
 * position derived from a stable seed (the question id); the wrong options keep their order.
 *
 * It is pure and deterministic: the page, the server scoring and stored results all read the same spread
 * banks, so they always agree. Changing the seed format would reorder options for past results, so don't.
 */

/** FNV-1a string hash. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function spreadAnswer<Q extends { options: string[]; answer: number }>(seed: string, q: Q): Q {
  const n = q.options.length;
  if (n < 2 || q.answer < 0 || q.answer >= n) return q;
  const target = hash(seed) % n;
  const others = q.options.filter((_, i) => i !== q.answer);
  const options = [...others.slice(0, target), q.options[q.answer], ...others.slice(target)];
  return { ...q, options, answer: target };
}
