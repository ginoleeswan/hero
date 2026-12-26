// Some people standing together on the stage at the top of a page, with one light behind them.
// Whoever is pressed is whoever it is that was pressed, and not whoever is behind them.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../../../constants/colors';
import { lightOf } from '../../../lib/debate/light';
import { inRow, inRows, sits } from '../../../lib/family/portrait';
import { GRAIN, ink, lamp } from '../../landing/light';
import { Text } from '../../ui/Text';
import { TOPBAR_HEIGHT } from '../TopBar';
import { Portrait } from './Portrait';

/** As wide as a row of them goes before they are too far from what they are called. */
const MOST = 1180;

/** How much of the screen they have, and how much there is over the words without them. */
export const groupHeight = (some: boolean, wide: boolean, height: number): number =>
  some ? (wide ? Math.min(440, Math.max(320, height * 0.5)) : Math.min(390, height * 0.46)) : TOPBAR_HEIGHT + 24; // prettier-ignore

export function Group({
  ids,
  tint,
  area: { width },
  tall,
  wide,
  nameOf,
  onPick,
  pickWords,
  bare = false,
}: {
  /** The best known first. */
  ids: readonly string[];
  tint: string;
  area: { width: number };
  tall: number;
  wide: boolean;
  nameOf?: (id: string) => string | undefined;
  onPick?: (id: string) => void;
  /** What pressing one of them does. */
  pickWords?: string;
  /** On a stage that has a light on it already, and with nothing over their heads. */
  bare?: boolean;
}) {
  const across = Math.min(MOST, width);
  const sitters = useMemo(() => ids.filter(sits).map((id) => ({ id, name: '' })), [ids]);
  const placed = useMemo(() => {
    if (sitters.length === 0) return [];
    if (wide && sitters.length > 2) {
      const row = sitters.slice(0, Math.min(6, Math.floor(across / 170)));
      const top = bare ? 14 : TOPBAR_HEIGHT;
      return inRow(row, {
        w: across,
        h: tall - top,
        over: top,
        looks: 'right',
        clear: top + 6,
      }).reverse();
    }
    return inRows(sitters.slice(0, 5), { w: Math.min(across, 620), h: tall, top: bare ? 6 : TOPBAR_HEIGHT + 2, most: wide ? 150 : 94 }); // prettier-ignore
  }, [sitters, wide, across, tall, bare]);
  const room = wide && sitters.length > 2 ? across : Math.min(across, 620);
  return (
    <View style={{ height: tall }}>
      {bare ? null : (
        <>
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundImage: lamp(
                  `50% ${tall * 0.56}px`,
                  `${wide ? Math.min(width * 0.52, 820) : width * 0.95}px ${tall * 0.86}px`,
                  lightOf(tint),
                ),
              } as object,
            ]}
          />
          <View style={styles.grain} />
        </>
      )}
      <View style={[styles.them, { width: room, left: (width - room) / 2 }]}>
        <style>{SITTERS}</style>
        <Portrait
          who={placed}
          floor={tall}
          eager
          wrap={(i, face) => {
            const { id, hit } = placed[i];
            const name = nameOf?.(id);
            return (
              <div key={id} className="sitter" style={{ display: 'contents' }}>
                {onPick && name ? (
                  <button
                    type="button"
                    aria-label={pickWords ? `${name}. ${pickWords}` : name}
                    onClick={() => onPick(id)}
                    style={{ left: hit.x, top: hit.y, width: hit.w, height: hit.h }}
                  >
                    <span aria-hidden>
                      <Text style={styles.sitter}>{name}</Text>
                    </span>
                  </button>
                ) : null}
                {face}
              </div>
            );
          }}
        />
      </View>
      {bare ? null : <View style={styles.melt} />}
    </View>
  );
}

/** Over all of the pictures, and in the same order: whoever is in front is who is pressed. */
const SITTERS =
  '.sitter>button{position:absolute;z-index:2;padding:0;border:0;background:none;border-radius:24px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
  '.sitter>button:focus-visible{outline:2px solid #f5ebdc;outline-offset:2px}' +
  '.sitter>button>span{position:absolute;left:50%;bottom:0;padding:5px 12px;border-radius:999px;background:rgba(11,24,30,.86);white-space:nowrap;pointer-events:none;opacity:0;transform:translate(-50%,6px);transition:opacity 160ms ease,transform 200ms ease}' +
  '.sitter>button:focus-visible>span{opacity:1;transform:translate(-50%,0)}' +
  '@media (hover:hover){.sitter>button:hover{z-index:3}.sitter>button:hover>span{opacity:1;transform:translate(-50%,0)}}' +
  '@media (prefers-reduced-motion:no-preference){.sitter>button+*{transition:transform 320ms cubic-bezier(.2,.8,.2,1)}' +
  '.sitter>button:active+*{transform:scale(.985)}@media (hover:hover){.sitter>button:hover+*{transform:translateY(-6px)}}}';

const styles = StyleSheet.create({
  sitter: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, lineHeight: 18, color: COLORS.beige },
  grain: {
    ...StyleSheet.absoluteFill,
    backgroundImage: GRAIN,
    mixBlendMode: 'overlay',
    opacity: 0.16,
  } as object,
  them: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  melt: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '26%',
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.7)} 62%, ${ink(1)})`,
  } as object,
});
