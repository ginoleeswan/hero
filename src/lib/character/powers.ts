// What somebody can do, as stickers to press. Each power has the sticker that stands for it,
// what they do on their stage when it is pressed, and a line saying what it is in plain words.
// The names are nearly all out of one list of about a hundred and thirty, and that is this one.
import { getPowerIcon, type PowerCategory } from '../../constants/powerIcons';

/** What there is to see. How each of them looks is components/web/character/acts. */
export type Act =
  | 'fly'
  | 'float'
  | 'swing'
  | 'smash'
  | 'strike'
  | 'toss'
  | 'dash'
  | 'dodge'
  | 'vanish'
  | 'shade'
  | 'burn'
  | 'freeze'
  | 'shock'
  | 'blast'
  | 'beam'
  | 'mind'
  | 'heal'
  | 'grow'
  | 'stretch'
  | 'shift'
  | 'blink'
  | 'split'
  | 'ghost'
  | 'guard'
  | 'wave'
  | 'wind'
  | 'scream'
  | 'coins'
  | 'proud';

export interface Ability {
  name: string;
  /** Nobody else of theirs has the same one, for as long as there are enough. */
  sticker: string;
  act: Act;
  /** Somebody's own words for how this one of them does it, or else what it is. */
  line: string | null;
}

/** Everybody thinks of it first, or it is something nearly everybody can do. */
type Rank = 0 | 1 | 2;
type Power = [stickers: string, act: Act, rank: Rank, line: string];

const POWERS: Record<string, Power> = {
  'unarmed combat': ['punch gloves trained', 'smash', 2, 'No weapon needed. Hands are enough.'],
  intellect: ['brain outsmarted', 'mind', 2, 'Usually the smartest one in the room.'],
  agility: ['boots tiger grapple', 'dodge', 2, 'Hard to hit, and lands on both feet.'],
  stamina: ['spinach heal', 'proud', 2, 'Still going when everybody else has stopped.'],
  leadership: ['laurel crown', 'proud', 2, 'People follow, and are glad they did.'],
  'super strength': ['arm stronger', 'smash', 1, 'Lifts what a crane would struggle with.'],
  'weapon master': ['mace katanas crossbow', 'strike', 1, 'Pick a weapon. Any weapon.'],
  'super speed': ['speed-boot zoom', 'dash', 1, 'Gone before you finish blinking.'],
  'blast power': ['raygun boom', 'blast', 1, 'Fires raw energy at whatever is in the way.'],
  stealth: ['cloak domino', 'shade', 1, 'You will not see it coming.'],
  healing: ['heal potion', 'heal', 1, 'Wounds close in moments, not weeks.'],
  gadgets: ['belt computer', 'toss', 0, 'There is a tool for this. There always is.'],
  flight: ['wing cape', 'fly', 0, 'Goes wherever there is sky.'],
  marksmanship: ['bullseye bow', 'blast', 1, 'Does not miss.'],
  invulnerability: ['shield clang', 'guard', 1, 'Hit it with anything you like.'],
  tracking: ['lens wolf', 'proud', 1, 'Can find anybody, wherever they go.'],
  longevity: ['hourglass 1800s', 'heal', 2, 'Gets older far more slowly than you do.'],
  adaptive: ['mutant thumbs', 'shift', 2, 'Learns fast, and changes to fit.'],
  swordsmanship: ['katanas sword', 'strike', 0, 'Deadly with a blade.'],
  'berserker strength': [
    'monster stronger',
    'smash',
    1,
    'The madder they get, the harder they hit.',
  ],
  'escape artist': ['key grapple', 'dodge', 1, 'No lock, rope or trap holds for long.'],
  immortal: ['phoenix ancient', 'heal', 1, 'Cannot die, or not for long.'],
  'power item': ['power-crystal lamp', 'shock', 1, 'Carries something with a power of its own.'],
  'insanely rich': ['money rich', 'coins', 1, 'Money is no object. It never has been.'],
  'super sight': ['shock lens', 'beam', 1, 'Sees further and finer than any eye should.'],
  feral: ['wolf tiger', 'strike', 1, 'Instinct first, manners later.'],
  'super hearing': ['bat', 'mind', 1, 'Hears a whisper from across the city.'],
  claws: ['paw slice', 'strike', 0, 'Sharp, and always to hand.'],
  magic: ['wand spellbook', 'shock', 0, 'Bends the rules with a word or a gesture.'],
  teleport: ['comet zap', 'blink', 0, 'Here one moment, over there the next.'],
  'shape shifter': ['mask mirror', 'shift', 0, 'Can look like anybody, or anything.'],
  'force field': ['halo shield', 'guard', 1, 'Nothing gets through the wall you cannot see.'],
  'energy manipulation': ['bolt zap', 'shock', 1, 'Shapes raw energy like clay.'],
  telepathy: ['psychic brain', 'mind', 0, 'Hears what you are thinking.'],
  levitation: ['broom cape', 'float', 1, 'Feet off the floor, no wings required.'],
  'energy-enhanced strike': ['gauntlet punch', 'smash', 1, 'Every punch lands with extra charge.'],
  'energy absorption': ['serum zap', 'heal', 1, 'Soaks up energy and keeps it.'],
  telekinesis: ['meteor planet', 'float', 0, 'Moves things without touching them.'],
  'electricity control': ['bolt zap', 'shock', 0, 'Lightning goes where it is told.'],
  'divine powers': ['god temple', 'proud', 0, 'Power of the kind people build temples to.'],
  'danger sense': ['spider button', 'mind', 1, 'Knows about trouble before it arrives.'],
  'size manipulation': ['potion from-toy', 'grow', 0, 'As small as an ant or as big as a house.'],
  'power suit': ['tin-robot gauntlet', 'guard', 1, 'Gets into a suit that does the heavy lifting.'],
  psychic: ['crystal-ball psychic', 'mind', 1, 'The mind does what hands cannot.'],
  'fire control': ['fire volcano', 'burn', 0, 'Fire starts, stops and turns on command.'],
  'sub-mariner': ['shark submarine', 'wave', 0, 'As at home under the sea as on land.'],
  'cosmic awareness': [
    'planet same-universe',
    'mind',
    1,
    'Feels what happens across the universe.',
  ],
  'super smell': ['doughnut wolf', 'proud', 1, 'Can follow a scent nobody else notices.'],
  'wind bursts': ['tornado', 'wind', 1, 'One breath can knock you off your feet.'],
  psionic: ['brain psychic', 'mind', 1, 'Turns thought into force.'],
  'energy shield': ['shield halo', 'guard', 1, 'Puts a wall of energy between them and harm.'],
  'phasing / ghost': ['ghost', 'ghost', 0, 'Walks through walls as if they were not there.'],
  hypnosis: ['psychic moon', 'mind', 1, 'Look closely. Now do as you are told.'],
  'light projection': ['firework lamp', 'shock', 1, 'Makes light, and aims it.'],
  'omni-lingual': ['spellbook from-novel', 'scream', 1, 'Speaks any language, first try.'],
  'heat generation': ['volcano fire', 'burn', 1, 'Runs hot enough to melt steel.'],
  'radar sense': ['bat lens', 'mind', 1, 'Knows where everything is with both eyes shut.'],
  'animal control': ['eagle raven tiger', 'mind', 1, 'Animals listen, and do as they are asked.'],
  invisibility: ['specs ghost', 'vanish', 0, 'There, but you would never know.'],
  'illusion casting': ['top-hat mirror', 'split', 1, 'Makes you see things that are not there.'],
  'weather control': ['tornado bolt', 'wind', 0, 'Calls up a storm on a clear day.'],
  empathy: ['heartbreak', 'heal', 1, 'Feels what everybody around is feeling.'],
  'astral projection': ['ghost moon', 'split', 1, 'Leaves the body behind and goes for a walk.'],
  'time manipulation': ['hourglass 1800s', 'split', 0, 'Slows time down, or stops it altogether.'],
  'dimensional manipulation': ['cave key', 'blink', 1, 'Opens doors into other worlds.'],
  'reality manpulation': ['diamond wand', 'shift', 0, 'Decides what is real.'],
  'time travel': ['1800s future', 'blink', 0, 'Yesterday and tomorrow are both a short trip.'],
  necromancy: ['undead skull', 'shade', 0, 'The dead get up when they are called.'],
  'ice control': ['ice freezing', 'freeze', 0, 'Turns the air itself to ice.'],
  duplication: ['mirror both', 'split', 0, 'Why send one when you can send ten?'],
  precognition: ['crystal-ball', 'mind', 1, 'Sees it happen before it does.'],
  implants: ['gear-heart robot', 'guard', 1, 'Part of the body is machine.'],
  chameleon: ['mask cobra', 'vanish', 1, 'Blends in with whatever is behind.'],
  'energy based constructs': ['hammer bolt', 'shock', 1, 'Makes solid things out of pure energy.'],
  'willpower-based constructs': ['lamp hammer', 'shock', 0, 'Imagines it, and there it is.'],
  'water control': ['wave trident', 'wave', 0, 'The tide does as it is told.'],
  'wall clinger': ['spider grapple', 'swing', 0, 'Walls and ceilings are just more floor.'],
  'super eating': ['burger pizza', 'proud', 1, 'Can eat anything. Really, anything.'],
  'power mimicry': ['mirror both', 'split', 1, 'Copies what you can do, then does it back.'],
  'flame breath': ['dragon fire', 'burn', 0, 'Breathes out fire. Stand well back.'],
  possession: ['demon ghost', 'shade', 1, 'Takes over somebody else for a while.'],
  elasticity: ['slime', 'stretch', 0, 'Stretches, squashes and snaps back.'],
  'density control': ['diamond', 'guard', 1, 'As light as mist or as hard as diamond.'],
  'matter absorption': ['slime cookie', 'heal', 1, 'Becomes what it touches.'],
  'genetic manipulation': ['mutant serum', 'shift', 1, 'Rewrites living things from the inside.'],
  animation: ['from-toy broom', 'float', 1, 'Brings lifeless things to life.'],
  'earth manipulation': ['peak volcano', 'smash', 0, 'Moves mountains. Not a figure of speech.'],
  'darkforce manipulation': ['shadow cave', 'shade', 1, 'Pulls power from the dark itself.'],
  mesmerize: ['psychic crystal-ball', 'mind', 1, 'One look and you forget what you came for.'],
  'electronic interaction': ['computer robot', 'shock', 1, 'Talks to machines, and they answer.'],
  'siphon abilities': ['serum potion', 'heal', 1, 'Borrows your powers. You may want them back.'],
  'voice-induced manipulation': ['laugh', 'scream', 1, 'Say it out loud, and it happens.'],
  'heat vision': ['heat-eye', 'beam', 0, 'Looks can kill.'],
  'siphon lifeforce': ['apple skull', 'heal', 1, 'Gets stronger as you get weaker.'],
  'electronic disruption': ['button zap', 'shock', 1, 'Lights out. All of them.'],
  'sense death': ['skull undead', 'mind', 1, 'Feels it when somebody dies.'],
  'darkness manipulation': ['moon shadow', 'shade', 1, 'Turns day into night.'],
  'enhance mutation': ['mutant serum', 'grow', 1, 'Turns other powers all the way up.'],
  'holographic projection': ['from-film camera', 'split', 1, 'Is that one real? Try touching it.'],
  'death touch': ['skull cursed', 'shade', 0, 'Whatever you do, do not shake hands.'],
  'ice breath': ['ice peak', 'freeze', 0, 'One breath and everything stops cold.'],
  'emotion control': ['heartbreak mask', 'mind', 1, 'Decides how you feel about it.'],
  radiation: ['radioactive', 'heal', 1, 'Glows in the dark, and not in a good way.'],
  'vibration wave': ['clap', 'scream', 1, 'Shakes things until they fall apart.'],
  'soul absorption': ['cursed lamp', 'shade', 1, 'Takes the one thing you cannot replace.'],
  'gravity control': ['planet meteor', 'float', 0, 'Up is down if they say so.'],
  'chemical secretion': ['flask slime', 'heal', 1, 'Makes chemicals of their own. Do not touch.'],
  technopathy: ['computer robot', 'mind', 1, 'Runs any machine by thinking about it.'],
  magnetism: ['gear-heart robot', 'float', 0, 'If it is metal, it moves.'],
  postcognition: ['from-paper 1800s', 'mind', 1, 'Sees what already happened here.'],
  'plant control': ['jungle clover', 'heal', 0, 'Makes the garden fight back.'],
  'probability manipulation': ['clover', 'shift', 0, 'Luck is not luck when you control it.'],
  poisonous: ['cobra potion', 'heal', 1, 'One drop is plenty.'],
  'sonic scream': ['laugh boom', 'scream', 0, 'Cover your ears.'],
  psychometry: ['human', 'mind', 1, 'Touches a thing and knows its whole story.'],
  'hellfire control': ['demon gold-mask', 'burn', 0, 'Fire, from somewhere much worse.'],
  'chemical absorbtion': ['flask potion', 'heal', 1, 'Drinks up chemicals and uses them.'],
  'controlled bone growth': ['skull', 'strike', 1, 'Grows weapons out of bone.'],
  'blood control': ['vampire', 'shade', 1, 'Blood goes where it is told.'],
  'sand manipulation': ['pyramid', 'wind', 0, 'Good luck punching sand.'],
  shadowmeld: ['shadow cloak', 'shade', 0, 'Steps into a shadow and is gone.'],
  'inertia absorption': ['moon-smash', 'guard', 1, 'Hit it harder. It is only charging up.'],
  'pheromone control': ['potion heartbreak', 'mind', 1, 'You will like them, and not know why.'],
  webslinger: ['web', 'swing', 0, 'Swings across the city on a thread.'],
  vampirism: ['vampire bat', 'shade', 0, 'Lives on blood, and hates mornings.'],
  'penance stare': ['heat-eye skull', 'beam', 0, 'Makes you feel everything you ever did.'],
  synaesthesia: ['firework', 'mind', 1, 'Sees sounds and hears colours.'],
  'prehensile hair': ['whip medusa', 'strike', 0, 'The hair has a mind of its own.'],
};

/** For anything that is not on the list, whichever of them it is like. Only the pictures. */
const LIKE: [RegExp, string][] = [
  [/web/, 'webslinger'],
  [/heat vision|optic|laser/, 'heat vision'],
  [/telepor/, 'teleport'],
  [/shape.?shift|transform|drive form/, 'shape shifter'],
  [/telepath|mind/, 'telepathy'],
  [/telekin|force push/, 'telekinesis'],
  [/invisib/, 'invisibility'],
  [/illusion/, 'illusion casting'],
  [/\bfly|flight|wings/, 'flight'],
  [/strength|strong/, 'super strength'],
  [/speed|\bfast/, 'super speed'],
  [/sword|blade|lightsaber/, 'swordsmanship'],
  [/claw|fang/, 'claws'],
  [/heal|regenerat/, 'healing'],
  [/immortal/, 'immortal'],
  [/longev|age/, 'longevity'],
  [/durab|invuln|tough|armou?r|resist/, 'invulnerability'],
  [/shield|barrier/, 'force field'],
  [/clone|duplicat/, 'duplication'],
  [/\bice\b|cryo|frost|cold|snow/, 'ice control'],
  [/fire|flam|pyro|heat/, 'fire control'],
  [/electr|lightning|thunder/, 'electricity control'],
  [/water|aqua|swim|ocean/, 'water control'],
  [/weather|wind|storm/, 'weather control'],
  [/earth|rock|stone/, 'earth manipulation'],
  [/plant|nature/, 'plant control'],
  [/shadow|dark/, 'darkforce manipulation'],
  [/time/, 'time manipulation'],
  [/magic|sorc|spell|witch/, 'magic'],
  [/stealth|ninj/, 'stealth'],
  [/agil|acrobat|reflex/, 'agility'],
  [/martial|combat|fight|box/, 'unarmed combat'],
  [/archer|marks|aim|sharpshoot/, 'marksmanship'],
  [/weapon|projectile/, 'weapon master'],
  [/genius|intel|tactic|strateg|scien|chemist|engineer|detect/, 'intellect'],
  [/gadget|tech|invent/, 'gadgets'],
  [/lead|command|charis/, 'leadership'],
  [/animal|beast/, 'animal control'],
  [/scream|sonic|voice|song|sing/, 'sonic scream'],
  [/energy|blast|beam|\bki\b/, 'blast power'],
  [/stamina|endur|surviv/, 'stamina'],
  [/sens/, 'danger sense'],
];
const OF_ITS_KIND: Record<PowerCategory, string> = {
  physical: 'super strength',
  combat: 'unarmed combat',
  mental: 'intellect',
  energy: 'energy manipulation',
  tech: 'gadgets',
  mystic: 'magic',
  other: 'power item',
};
/** When all of a power's own are taken by something else they can do. */
const SPARE = 'comet firework star-knife rocket diamond goblet trophy treasure surfboard'.split(
  ' ',
);

export function powerOf(name: string): { power: Power; exact: boolean } {
  const key = name.trim().toLowerCase();
  if (Object.hasOwn(POWERS, key)) return { power: POWERS[key], exact: true };
  const like = LIKE.find(([is]) => is.test(key))?.[1] ?? OF_ITS_KIND[getPowerIcon(key).category];
  return { power: POWERS[like], exact: false };
}

/**
 * All of them, each with a sticker of its own: what somebody has written about first, then
 * what is most fun to see, and what everybody can do at the end.
 */
export function abilitiesOf(
  names: string[],
  told: { name: string; blurb: string }[] = [],
): Ability[] {
  const words = new Map(told.map((t) => [t.name.toLowerCase(), t.blurb]));
  const once = new Map<string, string>();
  for (const n of names) {
    const key = n.trim().toLowerCase();
    if (key && !once.has(key)) once.set(key, n.trim());
  }
  const all = [...once]
    .map(([key, name], i) => {
      const { power, exact } = powerOf(name);
      const [stickers, act, rank, line] = power;
      const said = words.get(key);
      return {
        name: name.replace(/Manpulation/, 'Manipulation').replace(/Absorbtion/, 'Absorption'),
        stickers: stickers.split(' '),
        act,
        line: said ?? (exact ? line : null),
        order: (said ? 0 : 1000) + rank * 100 + i,
      };
    })
    .sort((a, b) => a.order - b.order);
  // Their own first, so that nobody's wings go to something that could have had a cape.
  const taken = new Set<string>();
  const given = all.map(({ stickers }) => {
    if (taken.has(stickers[0])) return null;
    taken.add(stickers[0]);
    return stickers[0];
  });
  return all.map(({ name, stickers, act, line }, i) => {
    let sticker = given[i];
    if (!sticker) {
      sticker = [...stickers, ...SPARE].find((s) => !taken.has(s)) ?? stickers[0];
      taken.add(sticker);
    }
    return { name, sticker, act, line };
  });
}

export const stickerUri = (name: string): string => `/backup/clue/${name}.avif`;
