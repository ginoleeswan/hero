// The landing page goes from dark to paper and back: dark for what there is to watch, paper for
// what there is to read and to try. It went dark all the way down once, and nobody noticed
// until it was live. This is what stops that, and what stops any part of it going missing.
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';
import { SURFACE } from '../../../src/constants/colors';
import { LandingPage } from '../../../src/components/landing/LandingPage';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../../../src/lib/supabase', () => ({ supabase: {} }));
jest.mock('../../../src/hooks/useStageArea', () => ({
  useStageArea: () => ({ width: 390, height: 780, ready: true }),
}));
jest.mock('../../../src/hooks/useBackAgain', () => ({ useBackAgain: () => ({}) }));
jest.mock('../../../src/hooks/useCoverStar', () => ({ useCoverStar: () => ({ star: null }) }));
jest.mock('../../../src/hooks/useCircle', () => ({
  useCircle: () => ({ data: null, from: null, start: jest.fn() }),
}));
// Each part draws itself in a browser. What is asked here is only what it is put on.
function mockPart(name: string) {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { [name]: () => <Text>{name}</Text> };
}
jest.mock('../../../src/components/landing/Story', () => mockPart('Story'));
jest.mock('../../../src/components/landing/Connections', () => mockPart('Connections'));
jest.mock('../../../src/components/landing/Pitch', () => mockPart('Pitch'));
jest.mock('../../../src/components/landing/LandingFight', () => mockPart('LandingFight'));
jest.mock('../../../src/components/landing/Rally', () => mockPart('Rally'));
jest.mock('../../../src/components/landing/LandingPacket', () => mockPart('LandingPacket'));
jest.mock('../../../src/components/landing/LandingYou', () => mockPart('LandingYou'));
jest.mock('../../../src/components/web/PageEndCap', () => mockPart('PageEndCap'));
jest.mock('../../../src/components/web/TopBar', () => ({ TOPBAR_HEIGHT: 64 }));
jest.mock('../../../src/components/landing/Ribbon', () => ({
  ...mockPart('Ribbon'),
  RIBBON: { wide: 64, small: 50 },
}));

/** What something is on: the nearest thing behind it with a colour of its own. */
const under = (node: { parent: unknown; props: { style?: unknown } } | null): unknown => {
  for (let at = node; at; at = at.parent as typeof node) {
    const { backgroundColor } = (StyleSheet.flatten(at.props.style as ViewStyle) ??
      {}) as ViewStyle;
    if (backgroundColor) return backgroundColor;
  }
  return null;
};

describe('LandingPage', () => {
  it('goes from dark to paper and back, with every part of it there', () => {
    render(<LandingPage />);
    const ground = [
      ['Story', SURFACE.ink],
      ['Ribbon', SURFACE.ink],
      ['Connections', SURFACE.paper],
      ['Pitch', SURFACE.paper],
      ['LandingFight', SURFACE.ink],
      ['Rally', SURFACE.ink],
      ['LandingPacket', SURFACE.paper],
      ['LandingYou', SURFACE.ink],
    ];
    for (const [part, colour] of ground)
      expect([part, under(screen.getByText(String(part)))]).toEqual([part, colour]);
  });
});
