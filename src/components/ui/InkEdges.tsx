// src/components/ui/InkEdges.tsx — a page's coloured light, gone by the time it
// reaches the top and bottom of the screen.
//
// A full-height page is only as tall as the part of the window you can see, and
// iOS Safari paints what is left, behind its status bar and its floating
// toolbar, in the document's own background. A glow that is still lit where the
// page ends stops there in a ruled line. This takes it down to that same ink
// first, so the page and the browser around it read as one surface.
//
// Goes after the glow and before everything that has to stay bright.
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SURFACE } from '../../constants/colors';

/** Eased, because a straight ramp shows a band where it starts. */
const EASE = [0, 0.1, 0.32, 0.6, 0.85, 1];
const DOWN = EASE.map(
  (a) =>
    `${SURFACE.ink}${Math.round(a * 255)
      .toString(16)
      .padStart(2, '0')}`,
) as [string, string, ...string[]];
const UP = [...DOWN].reverse() as [string, string, ...string[]];

export function InkEdges({ height }: { height: number }) {
  return (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={UP}
        style={[styles.top, { height: Math.round(height * 0.12) }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={DOWN}
        style={[styles.bottom, { height: Math.round(height * 0.3) }]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
