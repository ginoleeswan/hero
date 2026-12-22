import { figureOf } from '../../../src/lib/game/figures';
import cutouts from '../../../src/lib/debate/cutouts.json';
import { flameWidth } from '../../../src/lib/game/fit';
import { companion, nameLines, stageSpot } from '../../../src/lib/profile/stage';

const everybody = Object.keys(cutouts).filter((id) => figureOf(id));
const SCREENS = [
  [320, 64, 56],
  [390, 64, 56],
  [402, 64, 56],
  [430, 120, 56],
  [768, 64, 0],
  [1024, 64, 0],
  [1440, 64, 0],
  [1920, 64, 0],
] as const;
const NAMES = ['Gino', 'Gino Lee Swan', 'Alexandra Konstantinidis', 'Konstantinopoulossss', 'M'];

it.each(SCREENS)('shows every name in full at %i', (width, top, aside) => {
  for (const name of NAMES) {
    const spot = stageSpot(name, { width, top, aside });
    const room = spot.beside ? spot.room : spot.room - aside;
    for (const line of spot.name.lines) {
      expect(flameWidth(line) * spot.name.size).toBeLessThanOrEqual(room);
    }
    expect(spot.name.lines.join(' ')).toBe(name);
  }
});

it.each(SCREENS)('keeps everybody clear of your photo at %i', (width, top, aside) => {
  const spot = stageSpot('Gino Lee Swan', { width, top, aside });
  expect(spot.nose - (spot.photo.x + spot.photo.size)).toBeGreaterThan(24);
  for (const id of everybody) {
    const at = companion(id, spot, width);
    if (!at) continue;
    // The side with no back to the head is never on the screen.
    expect(at.x + at.w).toBeGreaterThanOrEqual(width);
  }
});

it('puts a long name on two lines rather than make it small', () => {
  expect(nameLines('Gino', 300, 44).lines).toEqual(['Gino']);
  expect(nameLines('Alexandra Konstantinidis', 300, 44).lines).toEqual([
    'Alexandra',
    'Konstantinidis',
  ]);
});
