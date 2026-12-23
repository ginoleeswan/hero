// Somebody with nothing round them, their head this big and the middle of it exactly here, down
// to where they run out. Anybody we have no cut-out of is in what they were painted in, and that
// runs out all the way round instead: nobody has an edge.
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { stand } from '../../lib/debate/stand';
import type { Person } from '../../lib/landing/circles';
import { boxStyle } from '../game/packet/GuessField';
import { isHeld } from '../../lib/landing/frame';
import { groundOf } from '../../lib/profile/star';
import { cutout, sized } from './cutout';
import { Framed } from './Framed';
import { warm } from './light';

/** From the nose back to the middle of a head. */
export const BACK = 0.75;

/**
 * Running out at the bottom before the picture of them does, and at the back of them too: all
 * the way up, or only from this far down for somebody whose head is all there.
 */
export function runOut(
  gone: number,
  h: number,
  painted: 'left' | 'right',
  from: number | null = null,
): object {
  const end = Math.min(100, (gone / h) * 100);
  const down = `linear-gradient(to bottom, #000 ${(end * 0.66).toFixed(1)}%, transparent ${end.toFixed(1)}%)`;
  const back = `linear-gradient(to ${painted}, transparent, #000 24%)`;
  if (from !== null) {
    const top = (from / h) * 100;
    return {
      maskImage: `${down}, linear-gradient(to bottom, #000 ${top.toFixed(1)}%, transparent ${(top + 14).toFixed(1)}%), ${back}`,
      maskComposite: 'intersect, add, add',
      WebkitMaskComposite: 'source-in, source-over, source-over',
    };
  }
  return {
    maskImage: `${down}, ${back}`,
    maskComposite: 'intersect',
    WebkitMaskComposite: 'source-in',
  };
}

/** Not a painting of ours, and as like as not on white, so the white goes the colour they are lit. */
const sink = (hue: string) =>
  `radial-gradient(closest-side, #f3ede3 20%, color-mix(in srgb, ${hue} 35%, #e2dbcf) 58%, color-mix(in srgb, ${hue} 70%, #d8d2c8) 90%)`;

export function Bust({
  who,
  x,
  y,
  size,
  looks,
  down,
  up = false,
  eager = false,
}: {
  who: Person;
  x: number;
  y: number;
  size: number;
  looks: 'left' | 'right';
  /** How far under their eyes there is any of them, in heads. */
  down: number;
  /** Up out of the top of a window, where none of the back of their head may run out. */
  up?: boolean;
  eager?: boolean;
}) {
  const nose = x + (looks === 'right' ? BACK : -BACK) * size;
  const spot = stand(who.id, { x: nose, y, size, looks });
  if (!spot) {
    const [w, h] = [size * 2.7, size * (down + 1.35)];
    return (
      <View style={[styles.at, styles.soft, { left: x - w / 2, top: y - size * 1.3 }]}>
        <Framed who={who} w={w} h={h} round={0} close={down < 1.3} eager={eager} />
        {isHeld(who.id) ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.sunk,
              { backgroundImage: sink(warm(groundOf(who.id))) } as object,
            ]}
          />
        ) : null}
      </View>
    );
  }
  return (
    <View style={[styles.at, boxStyle(spot)]}>
      <Image
        source={{ uri: sized(who.id, spot.w) }}
        placeholder={{ uri: cutout(who.id) }}
        placeholderContentFit="fill"
        contentFit="fill"
        loading={eager ? 'eager' : 'lazy'}
        style={[
          StyleSheet.absoluteFill,
          spot.flip && styles.flip,
          runOut(y + size * down - spot.y, spot.h, spot.painted, up ? y - spot.y : null),
        ]}
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  sunk: { mixBlendMode: 'multiply' } as object,
  flip: { transform: [{ scaleX: -1 }] },
  soft: {
    maskImage: 'radial-gradient(closest-side, #000 48%, rgba(0,0,0,0.55) 72%, transparent 98%)',
  } as object,
});
