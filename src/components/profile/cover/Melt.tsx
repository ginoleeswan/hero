// Something whose edges fade away into whatever is behind it, on any of its sides.
// The browser has this built in. In the app it is a mask for each direction.
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';

/** How far in each edge fades, as a share of the box. */
export interface Edges {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

const CLEAR = 'transparent';
const SOLID = '#000';

const web = ({ top = 0, bottom = 0, left = 0, right = 0 }: Edges) => {
  const line = (to: string, a: number, b: number) =>
    `linear-gradient(to ${to}, ${a ? CLEAR : SOLID}, ${SOLID} ${a * 100}%, ${SOLID} ${100 - b * 100}%, ${b ? CLEAR : SOLID})`;
  const image = [
    top || bottom ? line('bottom', top, bottom) : null,
    left || right ? line('right', left, right) : null,
  ]
    .filter(Boolean)
    .join(', ');
  return { maskImage: image, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' };
};

function Mask({
  down,
  from,
  to,
  children,
}: {
  down: boolean;
  from: number;
  to: number;
  children: ReactNode;
}) {
  if (!from && !to) return <>{children}</>;
  return (
    <MaskedView
      style={styles.fill}
      maskElement={
        <LinearGradient
          colors={[from ? CLEAR : SOLID, SOLID, SOLID, to ? CLEAR : SOLID]}
          locations={[0, from, 1 - to, 1]}
          start={{ x: 0, y: 0 }}
          end={down ? { x: 0, y: 1 } : { x: 1, y: 0 }}
          style={styles.fill}
        />
      }
    >
      {children}
    </MaskedView>
  );
}

export function Melt({ edges, children }: { edges: Edges; children: ReactNode }) {
  if (Platform.OS === 'web')
    return <View style={[styles.fill, web(edges) as object]}>{children}</View>;
  const { top = 0, bottom = 0, left = 0, right = 0 } = edges;
  return (
    <Mask down from={top} to={bottom}>
      <Mask down={false} from={left} to={right}>
        {children}
      </Mask>
    </Mask>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
});
