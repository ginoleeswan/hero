// Whoever there is no picture of: somebody behind the mask in the logo, drawn the way the icons
// are, flat and lit from the left. It says nobody knows what they look like, and not that
// something is broken. Only shapes, so the web can draw it without a library.
import { MARK_PATH } from './brandMark';

const LEFT =
  'C65.500 26 43 47 41.500 84L41 103.500C34 102 31.500 110.500 34.500 123C37 134 41.500 140 46.500 139L49.500 158C51 167.500 55 174 62 180.500L80 196.500C84 200 88 201.500 93 201.500';
const MASK = { x: 25.2, y: 38.2, scale: 0.1456 } as const;
export const UNKNOWN_MASK = MASK;

/** The middle of it is at 100 across, and the face is from 26 to 201.5 down. */
export const UNKNOWN = {
  head: `M100 26${LEFT}L107 201.500C112 201.500 116 200 120 196.500L138 180.500C145 174 149 167.500 150.500 158L153.500 139C158.500 140 163 134 165.500 123C168.500 110.500 166 102 159 103.500L158.500 84C157 47 134.500 26 100 26Z`,
  /** The side of the face the light does not get to. */
  shade:
    'M100 26C134.500 26 157 47 158.500 84L159 103.500C166 102 168.500 110.500 165.500 123C163 134 158.500 140 153.500 139L150.500 158C149 167.500 145 174 138 180.500L120 196.500C116 200 112 201.500 107 201.500L100 201.500Z',
  body: 'M70 172L70 214C69 227 54 233 30 242C-4 254 -26 274 -34 320L234 320C226 274 204 254 170 242C146 233 131 227 130 214L130 172Z',
  bodyShade: 'M100 172L130 172L130 214C131 227 146 233 170 242C204 254 226 274 234 320L100 320Z',
  /** Under the chin. */
  neck: 'M70 187L80 196.500C84 200 88 201.500 93 201.500L107 201.500C112 201.500 116 200 120 196.500L130 187L130 206C112 220 88 220 70 206Z',
  mask: MARK_PATH,
  /** Puts the logo across their eyes. */
  maskAt: `translate(${MASK.x} ${MASK.y}) scale(${MASK.scale})`,
} as const;

export const UNKNOWN_INK = {
  skin: '#4d6570',
  shade: '#0b1a20',
  dark: 0.34,
  mask: '#e9ddc9',
  /** The light they are stood in front of, from the middle out. */
  behind: ['#3c545e', '#22363e', '#13242b'],
} as const;

/** Only the head, for among the icons. The others are as far down as their shoulders, and
 *  `far` is for when it is nearly all there is on the screen. */
export const UNKNOWN_VIEW = {
  head: '-6 8 212 212',
  bust: '-20 2 240 300',
  far: '-70 -86 340 388',
} as const;
