// The words for who a visitor was. visitor_labels() in the database decides the
// group and the reason; this is how both are said on screen, in one place so
// Overview, Traffic and Visitors use the same terms.
import type { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../../../constants/colors';
import type { VisitorGroup, VisitorKind } from '../../../../../lib/db/audience';
import type { Who, WhoCounts } from '../../../../../lib/db/traffic';

export interface GroupWords {
  key: VisitorGroup;
  label: string;
  /** What puts a visitor in this group. */
  means: string;
  tint: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const GROUPS: GroupWords[] = [
  {
    key: 'people',
    label: 'People',
    means: 'Signed in, touched the page, or opened more than one',
    tint: COLORS.green,
    icon: 'person',
  },
  {
    key: 'unsure',
    label: 'Can’t tell',
    means: 'Opened one page and left no sign of a person',
    tint: COLORS.yellow,
    icon: 'help',
  },
  {
    key: 'you',
    label: 'You',
    means: 'Your account, or a guest on your internet connection',
    tint: COLORS.blue,
    icon: 'star',
  },
  {
    key: 'bots',
    label: 'Bots and tests',
    means: 'Crawlers, automated browsers and our own checks',
    tint: COLORS.grey,
    icon: 'hardware-chip',
  },
];

export const groupOf = (kind: VisitorKind | undefined): GroupWords | null => {
  if (!kind) return null;
  const key: VisitorGroup =
    kind === 'member' || kind === 'person' ? 'people' : kind === 'bot' ? 'bots' : kind;
  return GROUPS.find((g) => g.key === key) ?? null;
};

const WHY: Record<string, string> = {
  'signed-in': 'Has an account',
  interacted: 'Tapped, typed or scrolled',
  pages: 'Opened several pages',
  'one-page': 'One page, no sign of a person',
  'your-account': 'Your account',
  'your-connection': 'On your internet connection',
  'test-tool': 'Our own test, or Claude',
  'square-window': 'Window exactly square, as crawlers have',
  'too-fast': '60 pages in 10 minutes, never touched',
  'headless-browser': 'Automated browser',
  'declared-bot': 'Says it is a bot',
  'http-client': 'A script, not a browser',
  'no-user-agent': 'Hides what it is',
  'ip-session-rotation': 'One address posing as many visitors',
  'ip-request-rate': 'One address asking far too often',
};

/** A reason code in words. An unknown one is shown as it is. Pure. */
export const whyText = (why: string | null | undefined): string =>
  why ? (WHY[why] ?? why.replace(/-/g, ' ')) : '';

const some = (n: number, one: string, many = `${one}s`) =>
  n > 0 ? `${n.toLocaleString()} ${n === 1 ? one : many}` : null;

/** "2 can’t tell · you · 3 bots": everyone the headline number leaves out. Pure. */
export const othersText = (c: WhoCounts): string =>
  [
    c.unsure > 0 ? `${c.unsure.toLocaleString()} can’t tell` : null,
    c.you > 0 ? 'you' : null,
    some(c.bots, 'bot'),
  ]
    .filter(Boolean)
    .join(' · ');

/** "3 with an account · 1 touched the page · 5 opened several pages". Pure. */
export const evidenceText = (w: Who): string =>
  [
    w.members > 0 ? `${w.members.toLocaleString()} with an account` : null,
    w.touched > 0 ? `${w.touched.toLocaleString()} touched the page` : null,
    w.browsed > 0 ? `${w.browsed.toLocaleString()} opened several pages` : null,
  ]
    .filter(Boolean)
    .join(' · ');
