import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { Halted } from '../../../src/components/landing/Scrub';

it('keeps the room it stops for out of the way of anybody’s finger', () => {
  render(
    <Halted far={400}>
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
