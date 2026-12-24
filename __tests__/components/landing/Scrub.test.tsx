import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { Halted } from '../../../src/components/landing/Scrub';

it('keeps the room it stops for out of the way of anybody’s finger', () => {
  render(
    <Halted far={400} cue={{ long: 2000, at: 0.2 }}>
      <Text>Superman</Text>
    </Halted>,
  );
  const room = screen.UNSAFE_root.findAll(
    (n) => typeof n.type === 'string' && StyleSheet.flatten(n.props.style)?.height === 400,
  );
  expect(room).toHaveLength(1);
  // It comes up over the stage while that is stopped, and used to take every tap meant for it.
  expect(room[0].props.pointerEvents).toBe('none');
});

it('holds nothing still for a finger, and leaves no room for it', () => {
  const before = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: query === '(pointer: coarse)',
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  try {
    render(
      <Halted far={400} cue={{ long: 2000, at: 0.2 }}>
        <Text>Superman</Text>
      </Halted>,
    );
    const styles = screen.UNSAFE_root.findAll((n) => typeof n.type === 'string').map(
      (n) =>
        StyleSheet.flatten(n.props.style) as { height?: number; position?: string } | undefined,
    );
    expect(styles.some((style) => style?.height === 400)).toBe(false);
    expect(styles.some((style) => style?.position === 'sticky')).toBe(false);
    expect(screen.getByText('Superman')).toBeTruthy();
  } finally {
    window.matchMedia = before;
  }
});
