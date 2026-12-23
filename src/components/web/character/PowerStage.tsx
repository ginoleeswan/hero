// The window somebody shows what they can do in. They are up out of the top of it, in the
// light of whatever they are doing, and its sticker has been slapped on the corner.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { hasRealArt } from '../../../constants/heroImages';
import { stickerUri, type Ability } from '../../../lib/character/powers';
import { lightOf } from '../../../lib/debate/light';
import { stand, topOf } from '../../../lib/debate/stand';
import { stands } from '../../../lib/debate/stands';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { HeroImage } from '../../HeroImage';
import { BACK, runOut } from '../../landing/Bust';
import { cutout } from '../../landing/cutout';
import { INK, lamp } from '../../landing/light';
import { ACTS, type Frames } from './acts';
import { smoothly } from './smoothly';

export interface Actor {
  id: string;
  name: string;
  image_url: string | null;
  portrait_url: string | null;
}

/** From where they were to the start of what is next, on top of it, and not in one jump. */
const settle = (el: HTMLElement | null, from: string) =>
  el && from !== 'none' && typeof el.animate === 'function'
    ? [el.animate([{ transform: from }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', composite: 'add' })] // prettier-ignore
    : [];

const play = (
  el: HTMLElement | null,
  frames: Frames | undefined,
  ms: number,
  delay = 0,
  passing = false,
) =>
  el && frames && typeof el.animate === 'function'
    ? [el.animate(smoothly(frames, passing), { duration: ms, delay, fill: 'backwards' })]
    : [];

export function PowerStage({
  who,
  ability,
  go,
  width,
  height,
  onAgain,
}: {
  who: Actor;
  ability: Ability;
  /** One more every time it is to be done, and nought before anybody is looking. */
  go: number;
  width: number;
  height: number;
  onAgain: () => void;
}) {
  const still = useReducedMotion();
  const act = ACTS[ability.act];
  const u = Math.round(height * 0.52);
  const sticker = Math.round(Math.min(u * 0.94, width * 0.34));
  const x = Math.round(width * 0.42);
  // The top of their head is over the top of the window, however tall their hair or their ears.
  const y = Math.round(stands(who.id) ? topOf(who.id) * u - Math.min(u * 0.24, 44) : u);
  const scene = useMemo(() => ({ u, x, y, w: width, h: height }), [u, x, y, width, height]);

  const them = useRef<HTMLDivElement>(null);
  const one = useRef<HTMLDivElement>(null);
  const two = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const fresh = useRef<HTMLDivElement>(null);
  /** Where they had got to, if they were in the middle of something else. */
  const from = useRef('none');
  /** One light comes up over the last one: nobody turns it off in between. */
  const [lit, setLit] = useState({ now: act.hue, was: act.hue });
  if (lit.now !== act.hue) setLit({ now: act.hue, was: lit.now });
  const air = useRef<HTMLDivElement>(null);
  const stuck = useRef<HTMLDivElement>(null);
  const shout = useRef<HTMLDivElement>(null);
  const bits = useMemo(() => act.bits?.(scene) ?? [], [act, scene]);

  useEffect(() => {
    if (still || go === 0) return;
    const [left, right] = act.others?.(u) ?? [];
    const all = [
      ...play(them.current, act.them(u), act.ms),
      ...settle(them.current, from.current),
      ...play(one.current, left, act.ms),
      ...play(two.current, right, act.ms),
      ...play(frame.current, act.window?.(u), act.ms),
      ...play(light.current, act.light, act.ms),
      ...bits.flatMap((b, i) =>
        play(air.current?.children[i] as HTMLElement, b.frames, b.ms, b.after, true),
      ),
      ...play(
        stuck.current,
        [
          { transform: 'translateY(60px) scale(1.9) rotate(-24deg)', opacity: 0, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' }, // prettier-ignore
          { transform: 'scale(0.9) rotate(11deg)', opacity: 1, offset: 0.55 },
          { transform: 'scale(1.06) rotate(7deg)', opacity: 1, offset: 0.78 },
          { transform: 'scale(1) rotate(8deg)', opacity: 1 },
        ],
        420,
      ),
      ...play(
        shout.current,
        [
          { transform: 'scale(0.2) rotate(-20deg)', opacity: 0, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }, // prettier-ignore
          { transform: 'scale(1.12) rotate(-9deg)', opacity: 1, offset: 0.22 },
          { transform: 'scale(1) rotate(-7deg)', opacity: 1, offset: 0.74 },
          { transform: 'scale(1.1) rotate(-6deg)', opacity: 0 },
        ],
        1100,
        act.ms * 0.36,
      ),
    ];
    const el = them.current;
    return () => {
      from.current = el ? getComputedStyle(el).transform : 'none';
      all.forEach((a) => a.cancel());
    };
    // It is done again when it is asked for again, and not because the window is another size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go]);

  useEffect(() => {
    if (still || lit.was === lit.now) return;
    const up = fresh.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-in-out', fill: 'backwards' }); // prettier-ignore
    return () => up?.cancel();
  }, [lit, still]);

  const spot = stands(who.id)
    ? stand(who.id, {
        x: x + BACK * u,
        y,
        size: u,
        looks: 'right',
      })
    : null;
  const pictured = !spot && (hasRealArt(who.portrait_url) || hasRealArt(who.image_url));
  const card = { w: height * 0.62, h: height * 0.88 };
  const figure = (uri: string) =>
    spot ? (
      <View style={[styles.at, boxStyle(spot)]}>
        <Image
          source={{ uri }}
          placeholder={{ uri: cutout(who.id) }}
          placeholderContentFit="fill"
          contentFit="fill"
          style={[
            StyleSheet.absoluteFill,
            spot.flip && styles.flip,
            runOut(y + u * 1.62 - spot.y, spot.h, spot.painted, y - spot.y),
          ]}
          accessible={false}
        />
      </View>
    ) : null;
  const glow = (hue: string) =>
    lamp(`${x}px ${y}px`, `${width * 0.75}px ${height * 1.05}px`, lightOf(hue));
  const origin = { ...FILL, transformOrigin: `${x}px ${ability.act === 'grow' ? height : y}px` };

  return (
    <Pressable
      role="button"
      accessibilityLabel={`${who.name}: ${ability.name}. Show me again`}
      onPress={onAgain}
      style={[styles.all, { width, height }]}
    >
      <div ref={frame} style={FILL}>
        <View style={styles.window}>
          <div ref={light} style={FILL}>
            {lit.was !== lit.now ? (
              <div style={{ ...FILL, backgroundImage: glow(lit.was) }} />
            ) : null}
            <div key={act.hue} ref={fresh} style={{ ...FILL, backgroundImage: glow(act.hue) }} />
          </div>
        </View>
        <div style={OUT}>
          {act.others && spot ? (
            <>
              <div ref={one} style={{ ...origin, opacity: 0 }}>
                {figure(cutout(who.id))}
              </div>
              <div ref={two} style={{ ...origin, opacity: 0 }}>
                {figure(cutout(who.id))}
              </div>
            </>
          ) : null}
          <div ref={them} style={origin}>
            {figure(faceUri(who.id, spot?.w ?? 0))}
            {pictured ? (
              <View
                style={[
                  styles.card,
                  {
                    left: x - card.w / 2,
                    top: height - card.h,
                    width: card.w,
                    height: card.h + 20,
                  },
                ]}
              >
                <HeroImage
                  id={who.id}
                  name={who.name}
                  imageUrl={who.image_url}
                  portraitUrl={who.portrait_url}
                  contentFit="cover"
                  contentPosition="top"
                  style={StyleSheet.absoluteFill}
                />
              </View>
            ) : null}
          </div>
          <div style={AIR} ref={air} key={`air-${ability.act}`}>
            {bits.map((b, i) => (
              <div
                key={i}
                style={{ position: 'absolute', opacity: 0, ...b.style } as CSSProperties}
              />
            ))}
          </div>
        </div>
      </div>
      {act.shout ? (
        <div
          ref={shout}
          style={{
            position: 'absolute',
            opacity: 0,
            left: width - u * 1.12,
            top: -u * 0.16,
            width: u * 1.05,
            height: u * 0.86,
          }}
        >
          <Sticker name={act.shout} />
        </div>
      ) : null}
      <div
        ref={stuck}
        style={
          spot || pictured
            ? { position: 'absolute', right: -6, bottom: -u * 0.12, width: sticker, height: sticker, transform: 'rotate(8deg)' } // prettier-ignore
            : { position: 'absolute', left: width / 2 - u * 0.8, top: height / 2 - u * 0.8, width: u * 1.6, height: u * 1.6, transform: 'rotate(8deg)' } // prettier-ignore
        }
      >
        <Sticker name={ability.sticker} />
      </div>
    </Pressable>
  );
}

export function Sticker({ name, gone = false }: { name: string; gone?: boolean }) {
  return (
    <Image
      source={{ uri: stickerUri(name) }}
      contentFit="contain"
      style={[StyleSheet.absoluteFill, gone ? styles.gone : styles.sticker]}
      accessible={false}
    />
  );
}

const FILL: CSSProperties = { position: 'absolute', inset: 0 };
/** They may go up out of the top, and nowhere else. */
const OUT: CSSProperties = { ...FILL, clipPath: 'inset(-400px 0 0 0 round 0 0 24px 24px)' };
const AIR: CSSProperties = { ...FILL, overflow: 'hidden', borderRadius: 24, pointerEvents: 'none' };

const styles = StyleSheet.create({
  all: { cursor: 'pointer', userSelect: 'none', WebkitTapHighlightColor: 'transparent' } as object,
  window: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: INK,
  },
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  card: { position: 'absolute', borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
  sticker: { filter: 'drop-shadow(0 3px 5px rgba(11,24,32,0.32))' } as object,
  /** What is left on the sheet when somebody has peeled one off it. */
  gone: { filter: 'brightness(0)', opacity: 0.1 } as object,
});
