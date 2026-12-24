// The ones people have been arguing about for years, before any others, and in order.
export const FAMOUS_PAIRS: readonly (readonly [string, string])[] = [
  ['69', '370'], // Batman, Joker
  ['659', '332'], // Thor, Hulk
  ['720', '309'], // Wonder Woman, Harley Quinn
  ['638', '423'], // Storm, Magneto
  ['418', '208'], // Luke Skywalker, Darth Vader
  ['620', '687'], // Spider-Man, Venom
];

export const famousPair = (a: string, b: string): boolean =>
  FAMOUS_PAIRS.some((pair) => pair.includes(a) && pair.includes(b));
