// The battle verdict's facts and wording, worked out from our own rows. Nothing a
// caller typed reaches the prompt or the saved verdict.

const STATS = ['intelligence', 'strength', 'speed', 'durability', 'power', 'combat'] as const;

export type VerdictHero = { id: string; name: string } & Partial<
  Record<(typeof STATS)[number], number | null>
>;

/** Mirrors compareStats in src/lib/compare.ts: a missing stat is 0, a tie is nobody's. */
export function verdictPrompt(a: VerdictHero, b: VerdictHero): string {
  const wonBy = (x: VerdictHero, y: VerdictHero) => STATS.filter((s) => (x[s] ?? 0) > (y[s] ?? 0));
  const wonA = wonBy(a, b);
  const wonB = wonBy(b, a);
  if (wonA.length === wonB.length)
    return `${a.name} and ${b.name} tied ${wonA.length}-${wonB.length} in a superhero stat battle. Write one punchy sentence declaring it a draw. Be dramatic. Max 15 words. No hashtags. No emoji.`;
  const [winner, loser, won, lost] =
    wonA.length > wonB.length ? [a, b, wonA, wonB] : [b, a, wonB, wonA];
  return `${winner.name} beat ${loser.name} ${won.length}-${lost.length} in a superhero stat battle. ${winner.name} won: ${won.join(', ')}. ${loser.name} won: ${lost.join(', ') || 'none'}. Write one punchy sentence declaring ${winner.name} the winner. Be dramatic. Max 15 words. No hashtags. No emoji.`;
}
