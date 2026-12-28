// The rules of the three levels, kept apart from the screen so they can be tested.

/** How many notes hide in level 1 (find), 2 (catch) and 3 (match). Earlier levels get the extra one. */
export function split(total: number): [number, number, number] {
  const find = Math.ceil(total / 3);
  const caught = Math.ceil((total - find) / 2);
  return [find, caught, total - find - caught];
}

/** Which level (0, 1, 2) the note at `index` hides in. */
export const levelOf = (index: number, total: number) => {
  const [a, b] = split(total);
  return index < a ? 0 : index < a + b ? 1 : 2;
};

/** Hearts needed to clear the catching level. */
export const heartGoal = (notes: number) => Math.min(20, Math.max(12, notes * 4));

/** Notes unlocked after catching `hearts`, spread evenly up to the goal. */
export const unlockedBy = (hearts: number, notes: number) => Math.min(notes, Math.floor((hearts * notes) / heartGoal(notes)));

/** A shuffled deck for the matching level: every pair number appears twice. */
export function deck(notes: number, random = Math.random): number[] {
  const pairs = Math.min(6, Math.max(3, notes));
  const cards = Array.from({ length: pairs * 2 }, (_, i) => i >> 1);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/** The notes (positions within level 3) revealed by the `match`-th matched pair; the last pair gives all that are left. */
export function revealOnMatch(match: number, pairs: number, notes: number): number[] {
  if (match >= notes) return [];
  return match === pairs - 1 ? Array.from({ length: notes - match }, (_, i) => match + i) : [match];
}
