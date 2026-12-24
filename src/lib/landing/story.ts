// One character (lib/landing/leads), and everything there is to do with them, as you scroll: they step out of the
// crowd, their page fills in, whoever knows them comes out from behind them, their films go
// round them, their family stands with them, and then it pulls back and they are one of
// everybody. This is where each thing is and when. Moving it is components/landing/Scrub.
import cutouts from '../debate/cutouts.json';
import faces from '../debate/faces.json';
import { stand, type Standing } from '../debate/stand';
import { FLAME_LINE, fitTwoLines } from '../game/fit';
import type { Box } from '../game/packetLayout';
import everyone from './everyone.json';
import { hang } from './frame';
import type { Lead } from './leads';
import type { Key, Pose } from './scroll';
import { webOf, type Web } from './thread';

const CUTOUTS = cutouts as unknown as Record<string, [number, number, number, number]>;
const FACES = faces as unknown as Record<string, [number, number, number]>;

/** When each part of it starts and stops, in screens of scrolling. */
export const WHEN = {
  apart: [0.02, 0.66],
  file: [0.34, 1.42],
  ties: [1.34, 3.68],
  films: [3.56, 4.78],
  family: [4.66, 5.68],
  dive: [5.58, 5.9],
  back: [5.9, 6.56],
  places: [6.5, 7.46],
  all: 7.46,
} as const;
/** He is as close as he gets, and exactly where he is in his painting. */
export const ARRIVED = WHEN.dive[1] - 0.08;
export const SCREENS = 7.9;
/** A picture of each, for when nothing moves. */
export const STOPS = [0, 1.05, 3.36, 4.2, 5.3, SCREENS];

export interface Words {
  title: string;
  line: string;
  /** What the button says. */
  go: string | ((name: string) => string);
}
export const SAYS: Record<'file' | 'ties' | 'films' | 'family', Words> = {
  file: {
    title: 'The whole story on anyone.',
    line: 'Powers, origins, real names and the things only fans know.',
    go: (name) => `See ${name}’s page`,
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
  /** How far down the cut-out there is nothing left of them, so that their name is on the dark. */
  gone: number;
  /** The nearer, the higher. */
  z: number;
  /** Which side they come in from. */
  way: -1 | 0 | 1;
}
export interface StoryLayout {
  lead: Lead;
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
/** Where the eyes are in a cut-out, and the head for the height of it. */
function shapeOf(id: string) {
  const [, eyes, head] = FACES[id] ?? [0, 360, 279];
  const [, top, , tall] = CUTOUTS[id] ?? [0, 80, 939, 920];
  return { eyes: (eyes - top) / tall, head: head / tall };
}

/** How he is at the end of his page: he has been coming a little nearer all the way down it. */
export const LEAVING = (head: number) => ({ x: 0, y: -head * 0.03, s: 1.05 });

export function storyLayout({
  lead,
  width,
  height,
  top,
}: {
  lead: Lead;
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

  const { eyes, head: share } = shapeOf(lead.id);
  const looks = 'left' as const;
  const shape = stand(lead.id, { x: 0, y: 0, size: 1, looks });
  if (!shape) return null;
  const tall = Math.min(room * (wide ? 0.9 : 0.8), (width * (wide ? 0.42 : 0.8) * shape.h) / shape.w); // prettier-ignore
  const face = { x: middle, y: ceiling + tall * eyes + (wide ? 4 : 0), size: tall * share };
  const base = { ...shape, x: shape.x * face.size, y: face.y + shape.y * face.size, w: shape.w * face.size, h: shape.h * face.size }; // prettier-ignore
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
  const eyesAtHome = ceiling + star.h * familyS * eyes;
  const spread = wide ? Math.min(width, height * 1.5) : width;
  /** How far out a name is, at the back: on a phone, as far as there is room for the longest. */
  const beside = (near: number) =>
    width < 700 ? width / 2 - (width < 360 ? 62 : 78) : Math.min(width / 2 - 78, near);
  const kin = lead.family[kind].flatMap(([id, name, word, x, y, big, way, z]): Kin[] => {
    const s = face.size * familyS * big;
    const nose = middle + x * spread;
    const under = z > 4 ? 1.3 : 1.42;
    // Never so low that the two lines under them run into the button.
    const down = Math.min(ceiling + y * room, go.y - 48 - s * under);
    const spot = stand(id, { x: nose, y: down, size: s, looks: way });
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
          x: wide || z > 4 ? nose + out * s * 0.8 : middle + out * beside(Math.abs(nose - middle) + s * 1.15), // prettier-ignore
          y: down + s * under,
          w: Math.max(136, s * 2.2),
        },
        gone: down + s * (under + 0.42) - spot.y,
        way: Math.abs(x) < 0.05 ? 0 : x < 0 ? -1 : 1,
      },
    ];
  });

  const web = webOf({
    lead,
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

  const crowd = crowdOf(lead.id, width, height, go.y);
  const huge = wide ? Math.min(width * 0.17, face.size * 1.5) : Math.min(width * 0.36, face.size * 1.15); // prettier-ignore
  const named = { size: huge, y: face.y - huge * 0.72 };
  // Under where the names go by, or it is words on top of words.
  const low = Math.max(face.y + huge * 0.52, go.y - 290);
  const side = Math.min(320, (width - star.w) / 2 - margin - 20);
  return {
    lead,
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
/** Everything there is to say, one after another and never two at once: see lib/landing/parts. */
export const PART = {
  open: 0,
  file: 1,
  /** What is known, which has to wait until the others have gone from in front of it. */
  known: 2,
  ties: 3,
  films: 4,
  family: 5,
  one: 6,
  places: 7,
  all: 7 + PLACES.length,
} as const;
/** When each of those starts. There is no gap: one of them is up wherever anybody stops. */
export const STARTS: number[] = [
  0,
  WHEN.file[0],
  WHEN.file[0] + 0.2,
  WHEN.ties[0],
  WHEN.films[0],
  WHEN.family[0],
  WHEN.dive[0] + 0.02,
  ...PLACES.map((_, i) => {
    const [from, to] = WHEN.places;
    return from + ((to - from) / PLACES.length) * (i + 0.12);
  }),
  WHEN.all,
];
export const SHEET = {
  across: everyone.across,
  down: Math.ceil(EVERYONE.length / everyone.across),
};

export interface CrowdOf {
  tile: { w: number; h: number };
  /** The middle of his. */
  middle: { x: number; y: number };
  /** What all of it is pulled back from, which starts with his eye in the middle of the screen. */
  origin: { x: number; y: number };
  spots: { who: number; x: number; y: number }[];
  /** How much bigger his has to be to be all there is. */
  close: number;
  /** All of his painting, and him in it, with his that big. */
  cover: Box;
  painting: Box;
  figure: Box;
}

/** From the nose back to the eye, in heads. */
const EYE = 0.3;
const GAP = { wide: 10, tall: 7 };
/** As many as cover the screen, and half of another one off each side of it. */
function crowdOf(id: string, width: number, height: number, floor: number): CrowdOf {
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
  // Theirs is the one in the middle, whoever is known best otherwise.
  const his = Math.max(
    0,
    EVERYONE.findIndex(([who]) => who === id),
  );
  const order = [his, ...EVERYONE.keys()].filter((n, i) => i === 0 || n !== his);
  spots.forEach((s, i) => (s.who = order[i % order.length]));

  const close = Math.max(width / w, (height + 120) / h) * 1.5;
  const small = box(middle.x - w / 2, middle.y - h / 2, w, h);
  const [nose, eyes, head] = (FACES[id] ?? [600, 350, 280]).map((v) => v / 1000);
  const inside = hang(id, w, h) ?? box(0, 0, w, h);
  // He looks left, and he was painted looking right.
  const eye = {
    x: small.x + w - inside.x - (nose - head * EYE) * inside.w,
    y: small.y + inside.y + eyes * inside.h,
  };
  /** The one point that is still, for that to be `to` with all of it that close, and for there
   *  to be nothing round the edges of his painting. */
  const about = (at: number, to: number, start: number, long: number, screen: number) => {
    const least = (start * close) / (close - 1);
    const most = ((start + long) * close - screen) / (close - 1);
    return Math.max(least, Math.min(most, (at * close - to) / (close - 1)));
  };
  const origin = {
    x: about(eye.x, width / 2, small.x, w, width),
    y: about(eye.y, height * 0.46, small.y, h, height + 120),
  };
  const cover = box(
    origin.x + (small.x - origin.x) * close,
    origin.y + (small.y - origin.y) * close,
    w * close,
    h * close,
  );
  const hung = hang(id, cover.w, cover.h) ?? box(0, 0, cover.w, cover.h);
  const [cx, cy, cw, ch] = (CUTOUTS[id] ?? [0, 0, 1000, 1000]).map((v) => v / 1000);
  const painting = { ...hung, x: cover.w - hung.x - hung.w };
  const figure = box(
    cover.x + painting.x + (1 - cx - cw) * hung.w,
    cover.y + hung.y + cy * hung.h,
    cw * hung.w,
    ch * hung.h,
  );
  return { tile: { w, h }, middle, origin, spots, close, cover, painting, figure };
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
    // They come out from behind him, and go once round and a bit. Never all of them behind him.
    const out = Math.min(1, 0.4 + t / 0.2);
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
