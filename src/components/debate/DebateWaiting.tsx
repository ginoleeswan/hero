// The debate before it has arrived. The question is already where it will be and
// the stage already as tall, so nothing on the page moves when the two walk on.
import { Platform, StyleSheet, View } from 'react-native';
import { INK_TEXT } from '../../constants/colors';
import { debateLayout } from '../../lib/debate/debateLayout';
import { boxStyle } from '../game/packet/GuessField';
import { Text } from '../ui/Text';

export function DebateWaiting({
  width,
  height,
  top,
  measured,
  failed,
}: {
  width: number;
  height: number;
  top: number;
  /** False in the pre-rendered page, which does not know what it will be shown on. */
  measured: boolean;
  /** There is no debate to wait for. */
  failed: boolean;
}) {
  if (!measured) {
    return (
      <View style={styles.unmeasured}>
        <Text role="heading" aria-level={1} style={[styles.title, styles.fluid]}>
          Who wins?
        </Text>
      </View>
    );
  }
  const l = debateLayout({ names: ['Nobody', 'Yet'], width, height, top, tests: 6, wins: [3, 3] });
  return (
    <View style={{ height: failed ? l.title.y + l.title.h + 40 : l.height }}>
      <Text
        role="heading"
        aria-level={1}
        style={[
          styles.title,
          styles.placed,
          boxStyle(l.title),
          { fontSize: l.titleSize, lineHeight: l.title.h },
        ]}
        numberOfLines={1}
      >
        {failed ? 'The Arena' : 'Who wins?'}
      </Text>
      {failed ? null : (
        <View
          style={[
            styles.panel,
            boxStyle({ ...l.panel, h: l.panel.h + l.bar.h }),
            { borderRadius: l.panel.radius },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary, textAlign: 'center' },
  placed: { position: 'absolute' },
  panel: { position: 'absolute', backgroundColor: 'rgba(245,235,220,0.05)' },
  unmeasured: Platform.select({
    web: { minHeight: '92vh', paddingTop: 74 } as object,
    default: {},
  }),
  // The two sizes the measured title takes, chosen by the width of the window.
  fluid: Platform.select({
    web: { fontSize: 'clamp(38px, calc(38px + (100vw - 599px) * 99), 50px)' } as object,
    default: {},
  }),
});
