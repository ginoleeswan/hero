// The hall an event is in: a stage with one light on it, in the event's own colour, and everybody
// who came to see it with their backs to us. They are our own characters, in outline: a raccoon,
// a winged helmet, a fedora, Vader, Batman, Boba Fett. It is one picture of all of them, so it is
// the same crowd at every event, and it costs the same however many of them are on the page.
import { StyleSheet, View } from 'react-native';
import { lightOf } from '../../../lib/debate/light';
import { GRAIN, ink, lamp } from '../../landing/light';

/** How wide the picture of them is for how high it is. */
const ACROSS = 2400 / 360;
/** How high they have to be to go all of the way across. */
export const crowdHeight = (w: number, least: number) => Math.max(least, Math.ceil(w / ACROSS));

export function Hall({
  w,
  h,
  tint,
  crowd = 0,
  seat = 50,
  at = 0.5,
  reach = [0.84, 0.8],
  round = 0,
  dim = 1,
}: {
  w: number;
  h: number;
  tint: string;
  /** How high the crowd is, or none for there not to be one. */
  crowd?: number;
  /** Which part of it is in view where it is not all of it, from 0 to 100. */
  seat?: number;
  /** How far down the light is. */
  at?: number;
  /** How far it goes, across and down. */
  reach?: readonly [across: number, down: number];
  round?: number;
  /** How far up the light is turned. One of them on its own is all of the way, and a wall is not. */
  dim?: number;
}) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.hall, { borderRadius: round }]} aria-hidden>
      <div
        className="hall-light"
        style={{
          ...ALL,
          opacity: dim,
          backgroundImage: lamp(`50% ${Math.round(h * at)}px`, `${Math.round(w * reach[0])}px ${Math.round(h * reach[1])}px`, lightOf(tint)), // prettier-ignore
        }}
      />
      <View style={[StyleSheet.absoluteFill, styles.grain]} />
      {crowd > 0 ? (
        <div
          className="hall-crowd"
          style={{
            ...CROWD,
            height: crowd,
            maskPosition: `${seat}% 100%`,
            WebkitMaskPosition: `${seat}% 100%`,
          }}
        />
      ) : null}
    </View>
  );
}

const ALL = { position: 'absolute', inset: 0 } as const;
const THEM = 'url(/events/crowd.webp) 50% 100% / auto 100% no-repeat';
const CROWD = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: ink(1),
  mask: THEM,
  WebkitMask: THEM,
} as const;

const styles = StyleSheet.create({
  hall: { overflow: 'hidden', backgroundColor: ink(1) },
  grain: { backgroundImage: GRAIN, mixBlendMode: 'overlay', opacity: 0.18 } as object,
});
