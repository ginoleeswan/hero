// The one thing to do next on your profile, and the last seven days.
import { previousDay } from '../game/streak';

export interface TodayInput {
  /** Days in a row, up to today or yesterday. */
  streak: number;
  /** Today's packet has been opened. */
  opened: boolean;
  /** Today's fight has been called. */
  called: boolean;
}

export interface TodayPlan {
  title: string;
  line: string;
  /** What to show beside it: the packet, a fight, or what was won today. */
  art: 'packet' | 'fight' | 'won';
  /** Null once it has all been done. */
  go: { label: string; path: '/play' | '/versus' } | null;
}

const WORDS = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const inWords = (n: number) => WORDS[n] || String(n);

/** `next` is how long until there is another packet. */
export function todayPlan({ streak, opened, called }: TodayInput, next: string): TodayPlan {
  const days = streak > 1 ? `${streak} in a row` : 'Day one, done';
  if (!opened) {
    const go = { label: 'Who’s inside?', path: '/play' } as const;
    const art = 'packet';
    if (called) return { title: days, line: 'Today’s packet is still sealed.', art, go };
    return streak > 0
      ? { title: `Make it ${inWords(streak + 1)}`, line: 'Open today’s packet to keep your days going.', art, go } // prettier-ignore
      : {
          title: 'Today’s packet',
          line: 'There’s a hero inside. Can you name them?',
          art,
          go,
        };
  }
  if (!called) {
    return {
      title: days,
      line: 'One more for today: who would win?',
      art: 'fight',
      go: { label: 'Pick a fight', path: '/versus' },
    };
  }
  return {
    title: days,
    line: `That’s everything for today. A new packet in ${next.replace(/ /g, '\u00a0')}.`,
    art: 'won',
    go: null,
  };
}

export interface Day {
  date: string;
  /** One letter, or Today. */
  label: string;
  done: boolean;
  today: boolean;
}

/** The last seven days, oldest first. A day counts if anything daily was done on it. */
export function lastDays(
  today: string,
  { streak, opened, called }: TodayInput,
  days: ReadonlySet<string>,
): Day[] {
  const done = new Set(days);
  if (opened || called) done.add(today);
  // The account knows how many in a row, and not only what was done on this phone.
  for (let n = streak, date = done.has(today) ? today : previousDay(today); n > 0; n -= 1) {
    done.add(date);
    date = previousDay(date);
  }
  const week: Day[] = [];
  for (let i = 0, date = today; i < 7; i += 1, date = previousDay(date)) {
    const label = i === 0 ? 'Today' : 'SMTWTFS'[new Date(`${date}T00:00:00Z`).getUTCDay()];
    week.unshift({ date, label, done: done.has(date), today: i === 0 });
  }
  return week;
}
