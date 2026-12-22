// One character, and everything there is to do with them, as you scroll: they step out of the
// crowd, their page fills in, whoever knows them comes out from behind them, their films go
// round them, their family stands with them, and then it pulls back and they are one of
// everybody. This is where each thing is and when. Moving it is components/landing/Scrub.
import cutouts from '../debate/cutouts.json';
import { stand, type Standing } from '../debate/stand';
import { FLAME_LINE, fitTwoLines } from '../game/fit';
import type { Box } from '../game/packetLayout';
import everyone from './everyone.json';
import { hang } from './frame';
import type { Key, Pose } from './scroll';
import { webOf, type Web } from './thread';

const CUTOUTS = cutouts as unknown as Record<string, [number, number, number, number]>;

/** He has all of it: another name, a family, old friends who are not any more, and the films. */
export const STAR = { id: '208', name: 'Darth Vader', real: 'Anakin Skywalker' };

/** When each part of it starts and stops, in screens of scrolling. */
export const WHEN = {
  apart: [0.02, 0.66],
  file: [0.4, 1.42],
  ties: [1.38, 3.82],
  films: [3.76, 4.94],
  family: [4.9, 5.88],
  dive: [5.8, 6.18],
  back: [6.18, 6.92],
  places: [6.86, 7.82],
  all: 7.82,
} as const;
export const SCREENS = 8.27;
/** A picture of each, for when nothing moves. */
export const STOPS = [0, 1.05, 3.5, 4.37, 5.47, SCREENS];

export interface Words {
  title: string;
  line: string;
  go: string;
}
export const SAYS: Record<'file' | 'ties' | 'films' | 'family', Words> = {
  file: {
    title: 'The whole story on anyone.',
    line: 'Powers, origins, real names and the things only fans know.',
    go: 'See Darth Vader’s page',
  },
  ties: {
    title: 'See how everyone’s connected.',
    line: 'Friends, family and enemies, and what happened between them.',
    go: 'Try anyone you like',
  },
  films: {
    title: 'Every film, show and game.',
    line: 'Who’s in it, the trailer, and where to watch it tonight.',
    go: 'See what’s on',
  },
  family: {
    title: 'Family trees worth fighting over.',
    line: 'Who’s whose father, and who won’t talk about it.',
    go: 'See the family',
  },
};

export interface Kin {
  id: string;
  name: string;
  word: string;
  spot: Standing;
  /** The middle of their name, and how wide it can be. */
  tag: { x: number; y: number; w: number };
  /** The nearer, the higher. */
  z: number;
  /** Which side they come in from. */
  way: -1 | 0 | 1;
}
export interface StoryLayout {
  wide: boolean;
  width: number;
  height: number;
  head: Box & { size: number; step: number; line: number };
  /** Where the button is. */
  go: Box;
  /** Him, as he stands for his page. Every other pose of his is from here. */
  star: Standing;
  /** The middle of his face. */
  face: { x: number; y: number; size: number };
  pose: Record<'films' | 'family' | 'dive', Pick<Pose, 'x' | 'y' | 's'>>;
  /** Both of his names, going by behind his head. */
  named: { y: number; size: number };
  facts: { left: Box; right: Box };
  /** Who he knows, and who they know. */
  web: Web;
  ring: { x: number; y: number; reach: number; rise: number; w: number; h: number };
  kin: Kin[];
  crowd: CrowdOf;
}

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
/** From one place and size to another, for something the same shape. */
export function from(base: Box, to: Box): Pick<Pose, 'x' | 'y' | 's'> {
  return {
    x: to.x + to.w / 2 - base.x - base.w / 2,
    y: to.y + to.h / 2 - base.y - base.h / 2,
    s: to.w / base.w,
  };
}

/** Everything that is said, so that the longest of it sets the size of all of it. */
const TITLES = Object.values(SAYS).map((s) => s.title);
/** Where the eyes are in his cut-out, and his head for its height. */
const EYES = 0.3;
const HEAD = 279 / 920;

/** Who, what they are to him, and where: from the middle and from the top of the space there
 *  is for them, and how big, in heads of his. */
type Place = [id: string, name: string, word: string, x: number, y: number, size: number, looks: 'left' | 'right', z: number]; // prettier-ignore
const FAMILY: Record<'tall' | 'wide', Place[]> = {
  tall: [
    ['418', 'Luke Skywalker', 'His son', -0.09, 0.48, 0.78, 'right', 3],
    ['cv-33545', 'Leia Organa', 'His daughter', 0.09, 0.5, 0.74, 'left', 3],
    ['398', 'Kylo Ren', 'His grandson', 0.12, 0.76, 0.66, 'right', 5],
  ],
  wide: [
    ['cv-2608', 'Han Solo', 'Married his daughter', 0.33, 0.52, 0.76, 'left', 2],
    ['418', 'Luke Skywalker', 'His son', -0.14, 0.6, 0.84, 'right', 3],
    ['cv-33545', 'Leia Organa', 'His daughter', 0.13, 0.62, 0.8, 'left', 4],
    ['398', 'Kylo Ren', 'His grandson', -0.33, 0.55, 0.74, 'right', 2],
  ],
};

/** How he is at the end of his page: he has been coming a little nearer all the way down it. */
export const LEAVING = (head: number) => ({ x: 0, y: -head * 0.03, s: 1.05 });

export function storyLayout({
  width,
  height,
  top,
}: {
  width: number;
  height: number;
  /** Taken by the bar. */
  top: number;
}): StoryLayout | null {
  const wide = width >= 700 && width > height * 0.9;
  const short = height < 640;
  const margin = width >= 700 ? 48 : 20;
  const across = width - margin * 2;
  const middle = width / 2;

  const most = wide ? Math.min(60, height * 0.07) : Math.min(38, height * 0.046);
  const size = Math.floor(
    Math.min(...TITLES.map((t) => (wide ? most : fitTwoLines(t, across, most)))),
  );
  const step = Math.ceil(size * (wide ? FLAME_LINE : 1.12));
  const line = wide ? 28 : 21;
  const head = {
    ...box(margin, top + (short ? 0 : wide ? 10 : 6), across, step * (wide ? 1 : 2) + 8 + line * (wide ? 1 : 2)), // prettier-ignore
    size,
    step,
    line,
  };
  const go = box(margin, height - 52 - (wide ? 32 : short ? 12 : 18), across, 52);
  const ceiling = head.y + head.h + (short ? 4 : wide ? 32 : 20);
  const room = go.y - ceiling;

  const tall = Math.min(room * (wide ? 0.9 : 0.8), (width * (wide ? 0.42 : 0.8)) / 0.714);
  const face = { x: middle, y: ceiling + tall * EYES + (wide ? 4 : 0), size: tall * HEAD };
  const looks = 'left' as const;
  const base = stand(STAR.id, { x: 0, y: face.y, size: face.size, looks });
  if (!base) return null;
  // In the middle of the screen is the middle of all of him, not his nose.
  const star = { ...base, x: middle - base.w / 2 };
  /** The same, this much bigger, with his eyes this far down. */
  const at = (s: number, eyes: number, x = middle): Pick<Pose, 'x' | 'y' | 's'> => {
    const h = star.h * s;
    return from(star, box(x - (star.w * s) / 2, eyes - (face.y - star.y) * s, star.w * s, h));
  };

  const poster = Math.round(wide ? Math.min(190, height * 0.2) : Math.min(124, width * 0.3, room * 0.22)); // prettier-ignore
  const ringS = wide ? 0.8 : 0.78;
  const eyesInRing = ceiling + room * (wide ? 0.34 : 0.33);
  const ring = {
    x: middle,
    y: ceiling + room * (wide ? 0.46 : 0.45),
    reach: wide ? Math.min(width * 0.36, 620) : width * 0.52,
    rise: room * (wide ? 0.25 : 0.27),
    w: poster,
    h: Math.round(poster * 1.5),
  };

  const kind = wide ? 'wide' : 'tall';
  const familyS = wide ? 0.78 : 0.7;
  const eyesAtHome = ceiling + star.h * familyS * EYES;
  const spread = wide ? Math.min(width, height * 1.5) : width;
  const kin = FAMILY[kind].flatMap(([id, name, word, x, y, big, way, z]): Kin[] => {
    const s = face.size * familyS * big;
    const nose = middle + x * spread;
    const under = z > 4 ? 1.3 : 1.42;
    // Never so low that the two lines under them run into the button.
    const eyes = Math.min(ceiling + y * room, go.y - 48 - s * under);
    const spot = stand(id, { x: nose, y: eyes, size: s, looks: way });
    if (!spot) return [];
    const out = way === 'right' ? -1 : 1;
    return [
      {
        id,
        name,
        word,
        spot,
        z,
        tag: {
          // On a phone the two at the back have theirs at the sides, clear of whoever is in front.
          x: wide || z > 4 ? nose + out * s * 0.8 : middle + out * (width / 2 - 78),
          y: eyes + s * under,
          w: Math.max(136, s * 2.2),
        },
        way: Math.abs(x) < 0.05 ? 0 : x < 0 ? -1 : 1,
      },
    ];
  });

  const web = webOf({
    wide,
    star,
    nose: { x: star.x - base.x, y: face.y },
    size: face.size,
    room: box(margin, ceiling, across, go.y - 10 - ceiling),
    ends: wide ? 96 : 76,
    span: WHEN.ties,
    before: LEAVING(face.size),
    after: at(ringS, eyesInRing),
  });

  const crowd = crowdOf(width, height, go.y);
  const huge = wide ? Math.min(width * 0.17, face.size * 1.5) : Math.min(width * 0.36, face.size * 1.15); // prettier-ignore
  const named = { size: huge, y: face.y - huge * 0.72 };
  // Under where the names go by, or it is words on top of words.
  const low = Math.max(face.y + huge * 0.52, go.y - 290);
  const side = Math.min(320, (width - star.w) / 2 - margin - 20);
  return {
    wide,
    width,
    height,
    head,
    go,
    star,
    face,
    pose: {
      films: at(ringS, eyesInRing),
      family: at(familyS, eyesAtHome),
      dive: from(star, crowd.figure),
    },
    named,
    facts: wide
      ? {
          left: box(middle - star.w / 2 - 28 - side, low, side, go.y - low),
          right: box(middle + star.w / 2 + 28, low, side, go.y - low),
        }
      : {
          left: box(margin, go.y - (short ? 114 : 132), across, 40),
          right: box(margin, go.y - (short ? 70 : 80), across, 62),
        },
    web,
    ring,
    kin,
    crowd,
  };
}

/** Everybody there is a picture of, and which universe they are from. */
export const EVERYONE = everyone.who as [id: string, name: string, group: number][];
export const PLACES = everyone.groups;
export const SHEET = {
  across: everyone.across,
  down: Math.ceil(EVERYONE.length / everyone.across),
};

export interface CrowdOf {
  tile: { w: number; h: number };
  /** The middle of his, which is what all of it is pulled back from. */
  middle: { x: number; y: number };
  spots: { who: number; x: number; y: number }[];
  /** How much bigger his has to be to be all there is. */
  close: number;
  /** All of his painting, and him in it, with his that big. */
  cover: Box;
  painting: Box;
  figure: Box;
}

const GAP = { wide: 10, tall: 7 };
/** As many as cover the screen, and half of another one off each side of it. */
function crowdOf(width: number, height: number, floor: number): CrowdOf {
  const wide = width >= 700;
  const gap = GAP[wide ? 'wide' : 'tall'];
  // Five on a phone, so that there is one in the middle.
  const w = Math.round(wide ? Math.min(168, Math.max(116, width / 9.4)) : width / 4.3);
  const h = Math.round((w * 4) / 3);
  const middle = { x: width / 2, y: Math.min(floor * 0.42, h * 2.1) };
  const [dx, dy] = [w + gap, h + gap];
  const [cols, up] = [Math.ceil((width / 2 - w / 2) / dx), Math.ceil((middle.y - h / 2) / dy)];
  // The browser's bars go away, and then there is more of it to cover.
  const down = Math.ceil((height + 120 - middle.y - h / 2) / dy);
  const spots: CrowdOf['spots'] = [];
  for (let r = -up; r <= down; r++) {
    for (let c = -cols; c <= cols; c++) spots.push({ who: 0, x: middle.x + c * dx, y: middle.y + r * dy }); // prettier-ignore
  }
  // From the middle outwards, so that whoever is known best is seen first, and there are some
  // from everywhere however few there is room for.
  const far = (s: { x: number; y: number }) => Math.hypot((s.x - middle.x) / dx, (s.y - middle.y) / dy); // prettier-ignore
  spots.sort((a, b) => far(a) - far(b) || a.y - b.y || a.x - b.x);
  spots.forEach((s, i) => (s.who = i % EVERYONE.length));

  const close = Math.max(width / w, (height + 120) / h) * 1.5;
  const cover = box(middle.x - (w * close) / 2, middle.y - (h * close) / 2, w * close, h * close);
  const hung = hang(STAR.id, cover.w, cover.h) ?? box(0, 0, cover.w, cover.h);
  const [cx, cy, cw, ch] = (CUTOUTS[STAR.id] ?? [0, 0, 1000, 1000]).map((v) => v / 1000);
  // He looks left, and he was painted looking right.
  const painting = { ...hung, x: cover.w - hung.x - hung.w };
  const figure = box(
    cover.x + painting.x + (1 - cx - cw) * hung.w,
    cover.y + hung.y + cy * hung.h,
    cw * hung.w,
    ch * hung.h,
  );
  return { tile: { w, h }, middle, spots, close, cover, painting, figure };
}

/** Pulling back at the same rate all the way, which is not the same number of points. */
export function pullBack(start: number, end: number, close: number, of: number): Key[] {
  const steps = 10;
  return Array.from({ length: steps + 1 }, (_, i): Key => {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    return [start + (end - start) * t, { s: close ** (1 - eased) / of }, 'linear'];
  });
}

/** How strong each universe is while they are gone through one at a time. */
export function turnOf(group: number, dim: number): Key[] {
  const [a, b] = WHEN.places;
  const each = (b - a) / PLACES.length;
  const keys: Key[] = [[a, { o: 1 }]];
  PLACES.forEach((_, i) => {
    const o = i === group ? 1 : dim;
    keys.push([a + each * (i + 0.28), { o }, 'linear'], [a + each * (i + 0.86), { o }]);
  });
  return [...keys, [WHEN.all + 0.16, { o: 1 }]];
}

/** Once round somebody: where one of `of` posters is at each step, and whether it is in front. */
export function orbit(
  i: number,
  of: number,
  { reach, rise }: { reach: number; rise: number },
): { at: number; x: number; y: number; s: number; front: boolean }[] {
  const [a, b] = WHEN.films;
  const steps = 36;
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    // They come out from behind him, and go once round and a bit.
    const out = Math.min(1, t / 0.2);
    const wide = 1 - (1 - out) ** 3;
    const turn = ((i / of) * 2 + 0.35 - t * 1.9) * Math.PI;
    const near = Math.cos(turn);
    return {
      at: a + (b - a) * t,
      x: Math.sin(turn) * reach * wide,
      y: near * rise * wide,
      s: (0.86 + near * 0.3) * (0.6 + 0.4 * wide),
      front: near >= 0,
    };
  });
}
