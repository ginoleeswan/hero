// An event, or one year of it, as a poster: what it is called across the top, and whoever
// everybody was looking up while it was on along the bottom. Where none of them can be stood up
// it is the crowd that is there, as it is at the top of the page it goes to.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../../../constants/colors';
import { inRows } from '../../../lib/family/portrait';
import { Text } from '../../ui/Text';
import { Portrait } from '../house/Portrait';
import { Hall } from './Hall';
import { standing, type Somebody } from './standing';
import { Sign } from './Sign';
import { SIGN } from './turn';

export function Poster({
  slug,
  name,
  tint,
  who = [],
  year,
  month,
  nth = 0,
  w,
  h,
  eager,
}: {
  slug: string;
  name: string;
  tint: string;
  who?: readonly Somebody[];
  /** Which one of them it is, where its mark is over all of them already. */
  year?: string;
  /** When in it, where there was more than one of them that year. */
  month?: string;
  /** Which one along it is, so that no two together have the same part of the crowd. */
  nth?: number;
  w: number;
  h: number;
  eager?: boolean;
}) {
  const people = useMemo(() => standing(who).slice(0, 3), [who]);
  const some = people.length > 0;
  const placed = useMemo(
    () => (some ? inRows(people, { w: w * 0.98, h, top: h * 0.43, most: 240 }) : []),
    [some, people, w, h],
  );
  // Where there is nobody it has the room that they would have had.
  const [top, room] = some ? [0.08, 0.32] : [0.12, 0.46];
  return (
    <View style={[styles.poster, { width: w, height: h }]}>
      <Hall
        w={w}
        h={h}
        tint={tint}
        crowd={some ? 0 : h * 0.34}
        seat={(nth * 37) % 101}
        at={0.76}
        reach={[0.92, 0.74]}
        round={20}
      />
      {some ? (
        <div className="poster-cast" style={{ position: 'absolute', inset: 0 }}>
          <Portrait who={placed} floor={h + 4} eager={eager} />
        </div>
      ) : null}
      <View style={[styles.sign, { top: h * top, height: h * room }]}>
        <div style={{ textAlign: 'center' }} {...{ [SIGN]: '' }}>
          {year ? (
            <View>
              <Text style={[styles.year, { fontSize: w * 0.27, lineHeight: w * 0.34 }]}>
                {year}
              </Text>
              {month ? <Text style={styles.month}>{month}</Text> : null}
            </View>
          ) : (
            <Sign slug={slug} name={name} area={w * h * (some ? 0.13 : 0.17)} maxW={w * 0.76} maxH={h * room} /> // prettier-ignore
          )}
        </div>
      </View>
    </View>
  );
}

/** A poster that is under a pointer has its light turned up, and whoever is on it stands up. */
export const POSTERS =
  '@media (hover:hover) and (prefers-reduced-motion:no-preference){' +
  '.poster-cast,.hall-crowd{transition:transform 420ms cubic-bezier(.2,.8,.2,1)}' +
  '.hall-light{transition:filter 420ms ease}' +
  'a:hover .poster-cast,[role=link]:hover .poster-cast{transform:translateY(-1.8%) scale(1.012)}' +
  '[role=link]:hover .hall-light{filter:brightness(1.18)}}';

const styles = StyleSheet.create({
  poster: { borderRadius: 20, overflow: 'hidden' },
  sign: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  year: { fontFamily: 'Flame-Regular', textAlign: 'center', color: COLORS.beige },
  month: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    color: COLORS.beige,
  },
});
