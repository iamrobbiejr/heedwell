export type Choice = { id: string; round: number };

/**
 * Picks at random among entries not used in the current round. When every entry
 * has been used, starts a new round that never opens with the entry just shown.
 */
export function choose(
  ids: readonly string[],
  /** Past choices, oldest first. */
  history: readonly Choice[],
  random: () => number = Math.random
): Choice {
  if (ids.length === 0) throw new Error('There is no content to choose from');

  const last = history.at(-1);
  let round = history.reduce((highest, choice) => Math.max(highest, choice.round), 1);

  const used = new Set(history.filter((choice) => choice.round === round).map((choice) => choice.id));
  let candidates = ids.filter((id) => !used.has(id));

  if (candidates.length === 0) {
    round += 1;
    candidates = ids.length > 1 ? ids.filter((id) => id !== last?.id) : [...ids];
  }

  return { id: candidates[Math.floor(random() * candidates.length)], round };
}
