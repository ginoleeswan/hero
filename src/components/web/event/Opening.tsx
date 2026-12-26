// The top of an event's page: the hall it is in, with what it is called on the stage, then what
// happened, and along the bottom whoever everybody was looking up while it was on. What it is
// called needs nothing to be fetched, so it is there from the start and does not move after.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { lightOfEvent } from '../../../constants/eventBrands';
import { ink } from '../../landing/light';
import { Text } from '../../ui/Text';
import type { Column } from '../character/parts';
import { Group } from '../house/Group';
import { TOPBAR_HEIGHT } from '../TopBar';
import { crowdHeight, Hall } from './Hall';
import { standing, type Somebody } from './standing';
import { Sign } from './Sign';
import { arriving, signName } from './turn';

/** How much of it goes under the sheet after it. */
const UNDER = 24;

export function Opening({
  slug,
  headline,
  accent,
  year,
  who,
  area,
  c,
  eyebrow,
  waiting = false,
  onMeet,
  children,
}: {
  slug: string;
  /** What it is called, once that is known. */
  headline?: string;
  accent?: string | null;
  /** Which one of them it is, where it is one of them. */
  year?: string;
  /** Nobody, for as long as it is not known who. */
  who: readonly Somebody[];
  area: { width: number; height: number };
  c: Column;
  eyebrow?: string | null;
  /** For who was there to be known. */
  waiting?: boolean;
  onMeet: (id: string) => void;
  children?: ReactNode;
}) {
  const { wide, width } = c;
  const [here] = useState(() => arriving(year ? `${slug}/${year}` : slug));
  const people = standing(who);
  const some = people.length > 0;
  // With only the crowd there it is shorter, or it is mostly a wall.
  const full = some || waiting;
  const least = wide ? Math.min(900, Math.max(660, area.height - (full ? 20 : 90))) : full ? Math.min(760, Math.max(600, area.height + 40)) : 560; // prettier-ignore
  const crowd = crowdHeight(width, wide ? 230 : full ? 132 : 164);
  const cast = wide ? Math.min(320, Math.max(250, area.height * 0.35)) : 216;
  const foot = some ? cast : crowd * (wide ? 0.94 : 1);
  const [stage, setStage] = useState(least);
  const name = (id: string) => who.find((p) => p.heroId === id)?.name;
  return (
    <View
      style={[styles.stage, { minHeight: least, paddingTop: TOPBAR_HEIGHT + (wide ? 34 : 20) }]}
      onLayout={({ nativeEvent: { layout } }) => setStage(Math.round(layout.height))}
    >
      <style>{RISE}</style>
      <Hall
        w={width}
        h={stage}
        tint={lightOfEvent(slug, accent)}
        crowd={crowd + UNDER}
        at={1 - (foot * 0.72) / stage}
        reach={wide ? [Math.min(0.62, 980 / width), 0.8] : [1.05, 0.74]}
      />
      <View style={[styles.words, { paddingHorizontal: c.edge }]}>
        {eyebrow ? <Text style={styles.now}>{eyebrow}</Text> : null}
        <View
          role="heading"
          aria-level={1}
          aria-label={[headline ?? slug, year].filter(Boolean).join(' ')}
          style={styles.lockup}
        >
          <div className="event-sign" style={signName(here) ?? undefined}>
            <Sign
              slug={slug}
              name={headline ?? ''}
              area={wide ? (year ? 76000 : 92000) : 25000}
              maxW={wide ? 640 : Math.min(300, width - 72)}
              maxH={wide ? (year ? 172 : 200) : 120}
            />
          </div>
          {year ? <Text style={[styles.year, wide && styles.yearWide]}>{year}</Text> : null}
        </View>
        {children}
      </View>
      <View style={styles.room} />
      <View style={{ height: foot }}>
        {some ? (
          <div className="event-cast">
            <Group
              ids={people.map((p) => p.id)}
              tint={COLORS.orange}
              area={area}
              tall={cast}
              wide={wide}
              nameOf={name}
              onPick={onMeet}
              bare
            />
          </div>
        ) : null}
      </View>
      <View style={[styles.melt, { height: UNDER + (wide ? 74 : 48) }]} />
    </View>
  );
}

/** They come up from behind the sheet, once, and then nothing on it moves. */
const RISE =
  '::view-transition-group(vt-event-sign){animation-duration:460ms;animation-timing-function:cubic-bezier(.2,.8,.2,1)}' +
  '@media (prefers-reduced-motion:no-preference){' +
  '.event-cast{animation:event-rise 760ms cubic-bezier(.16,.84,.3,1) backwards}}' +
  '@keyframes event-rise{from{opacity:0;transform:translateY(34px)}to{opacity:1;transform:none}}';

const styles = StyleSheet.create({
  stage: { paddingBottom: UNDER, overflow: 'hidden' },
  words: { alignItems: 'center' },
  room: { flexGrow: 1, minHeight: 22 },
  now: {
    marginBottom: 14,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.beige,
  },
  lockup: { alignItems: 'center' },
  year: {
    marginTop: 10,
    fontFamily: 'Flame-Regular',
    fontSize: 46,
    lineHeight: 57,
    color: COLORS.beige,
  },
  yearWide: { marginTop: 14, fontSize: 68, lineHeight: 83 },
  melt: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(1)} 78%)`,
  } as object,
});

/** What there is to say about it, under what it is called. */
export const said = StyleSheet.create({
  when: {
    marginTop: 10,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  whenWide: { marginTop: 8, fontSize: 18, lineHeight: 26 },
  what: {
    marginTop: 14,
    maxWidth: 440,
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 27,
    color: COLORS.beige,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  whatWide: { marginTop: 16, maxWidth: 800, fontSize: 23, lineHeight: 33 },
  go: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 22 },
});
