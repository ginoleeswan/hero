// Which of the stickers goes next to what is said about somebody. Each one stands for what is
// being asked, and where the answer has one of its own, for the answer: a crown for a queen, a
// planet for whoever lives on one. Nothing gets one only to have something there.

/** A sticker, and what is said when it is the one. The first that fits is it. */
type Rules = Record<string, RegExp>;

const pick = (said: string, rules: Rules, otherwise: string): string =>
  Object.entries(rules).find(([, r]) => r.test(said))?.[0] ?? otherwise;

/** What they do all day. In this order: a police captain is not in the army. */
const WORK: Rules = {
  'from-paper': /\b(reporter|journalist|news\w*|editor)\b/i,
  camera: /\b(photographer|photojournalist)\b/i,
  detective: /\b(detective|investigator|police|cop|sheriff|marshal)\b/i,
  'from-novel': /\b(writer|author|novelist|librarian|teacher|professor|student)\b/i,
  doctor: /\b(doctor|physician|surgeon|nurse|psychiatrist|medic)\b/i,
  engineer:
    /\b(engineer|inventor|mechanic|scientist|\w*physicist|\w*chemist|\w*biologist|geneticist)\b/i,
  soldier: /\b(soldier|military|commander|marine|army|general|captain|sergeant)\b/i,
  crown: /\b(king|queen|prince|princess|monarch|emperor|empress|ruler|lord|dictator)\b/i,
  'pirate-ship': /\b(pirate|smuggler)\b/i,
  astronaut: /\b(astronaut|pilot)\b/i,
  judge: /\b(lawyer|attorney|judge)\b/i,
  farm: /\b(farmer|farmhand)\b/i,
  sword: /\b(knight|warrior|gladiator)\b/i,
  wand: /\b(witch|wizard|sorcerer|sorceress|magician)\b/i,
  trained: /\b(monk|martial artist)\b/i,
  rich: /\b(businessman|businesswoman|\w*billionaire|\w*millionaire|ceo)\b/i,
};

const HOME: Rules = {
  boots: /^\s*mobile\b/i,
  mansion: /\b(institute|academy|mansion|manor)\b/i,
  planet: /\b(planet|star|moon|space|galaxy|watchtower|starship|spaceship)\b/i,
  future: /\b(metropolis|wakanda)\b/i,
  reef: /\b(atlantis|ocean|sea)\b/i,
  temple: /\b(olympus|asgard|temple)\b/i,
  castle: /\b(castle|kingdom|palace|keep)\b/i,
  cave: /\b(cave|\w+cave|cavern\S*)\b/i,
  jungle: /\b(jungle|savage land)\b/i,
};

/** Only what says so itself. A name with a year after it could be a film or a game. */
const FIRST: Rules = {
  'from-comic': /#\s*\d|\bcomics?\b|\bannual\b|\bno\. ?\d/i,
  'from-tv': /\bS\d+E\d+|\btv\b|\btelevision\b|\bseries\b/i,
  'from-film': /\bmovies?\b|\bfilm\b|\bepisode [IVX]+\b/i,
  'from-novel': /\bnovel\b|\b(1[0-8]\d\d|190\d|191\d)\b/i,
  'from-game': /\bvideo ?game\b/i,
  'from-manga': /\bmanga\b/i,
};

/** Where somebody is now comes first in the list of where they have been. */
const now = (place: string) => place.split(/[;/(]| formerly/i)[0] || place;

const ASKED: Rules = {
  domino: /^real name$/i,
  'born-with-it': /^born in$/i,
  writer: /^created by$/i,
  mirror: /^other selves$/i,
  mutant: /^(origin|race)$/i,
};

/** For a line about somebody. */
export function drawingOf(label: string, value: string): string {
  if (label === 'Works as') return pick(value, WORK, 'belt');
  if (label === 'Based in') return pick(now(value), HOME, 'gotham');
  if (label === 'First seen in') return pick(value, FIRST, 'camera');
  return pick(label, ASKED, 'human');
}

/** What the chapters of nearly everybody's story are called. */
const CHAPTERS: Rules = {
  heartbreak: /weakness/i,
  belt: /weapon|equipment|paraphernalia|gadget|arsenal/i,
  bolt: /power|abilit|skill/i,
  trained: /training/i,
  'from-game': /video ?game/i,
  'from-novel': /novel|\bbooks?\b/i,
  'from-toy': /merchandise|toys?\b/i,
  'from-film': /media|movie|film|television|\btv\b/i,
  mirror: /alternat|other version|variant|elseworld|universe|realit/i,
  trophy: /recognition|award|honou?r|legacy|reception/i,
  hourglass: /evolution|timeline/i,
  writer: /creation|conception|development/i,
  'born-with-it': /origin|early (life|years)|childhood|birth/i,
  comics: /arcs?\b|story|current events|new 52|rebirth|flashpoint/i,
  skull: /death/i,
  mask: /personality/i,
  cape: /appearance|depiction|costume/i,
  human: /profile|personal|characteristic|statistic|status|information|overview/i,
  lens: /trivia|disambiguation/i,
  ancient: /history|biography/i,
};
const SPARE = 'spellbook from-paper crystal-ball treasure comet firework diamond lamp'.split(' ');

/** For each of the books on somebody's shelf, and no two of them the same while there are any. */
export function emblemsOf(titles: string[]): string[] {
  const taken = new Set<string>();
  return titles.map((title) => {
    const own = pick(title, CHAPTERS, SPARE[0]);
    const one = taken.has(own) ? (SPARE.find((s) => !taken.has(s)) ?? own) : own;
    taken.add(one);
    return one;
  });
}
