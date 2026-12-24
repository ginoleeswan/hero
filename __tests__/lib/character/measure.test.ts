import { feetOf, inchesOf, measured, swatchOf } from '../../../src/lib/character/measure';

describe('how tall somebody is', () => {
  it.each([
    [["6'3", '191 cm'], 75],
    [['6\'3"', '191 cm'], 75],
    [["8'0", '244 cm'], 96],
    [['-', '191 cm'], 75],
    [['1.91 m'], 75],
    [["100'0", '3,048 cm'], 1200],
    [['0 cm'], null],
    [['-', '0 cm'], null],
    [["0'0"], null],
    [['tall'], null],
    [undefined, null],
  ])('knows what %j is in inches', (height, inches) => {
    expect(inchesOf(height as string[] | undefined)).toBe(inches);
  });

  it('writes it the way anybody would', () => {
    expect([75, 72, 9].map(feetOf)).toEqual(['6′3″', '6′0″', '0′9″']);
  });

  it.each([
    ['69', 70],
    ['644', 75],
    ['208', 78],
  ])('has the top of the head of %s where the bar comes down', (id, inches) => {
    const at = measured(id, inches, { w: 350, h: 343 })!;
    expect(at.top).toBeGreaterThan(40);
    expect(at.eyes).toBeGreaterThan(at.top);
    // Everything over the bar is taller than they are, and everything under it is not.
    const said = at.marks.filter((m) => m.label);
    expect(said.length).toBeGreaterThan(3);
    for (const { y, label } of said) {
      const [ft, inch] = label!.match(/\d+/g)!.map(Number);
      expect(Math.sign(y - at.top)).toBe(Math.sign(inches - (ft * 12 + inch)));
    }
    // They are in it from the side they came in at to the other.
    expect(at.spot.y).toBeGreaterThan(0);
  });

  it('has nobody to stand there when there is no picture to do it with', () => {
    expect(measured('nobody', 70, { w: 350, h: 343 })).toBeNull();
  });

  it('does not go under the floor for somebody small', () => {
    const { marks } = measured('69', 6, { w: 350, h: 343 })!;
    expect(marks.length).toBeLessThan(16);
    expect(marks.every((m) => !m.label?.startsWith('-'))).toBe(true);
  });
});

it('draws a colour when it is one', () => {
  expect(swatchOf('Blue')).toBe(swatchOf('Bright blue'));
  expect(swatchOf('Strawberry Blond')).not.toBe(swatchOf('Blond'));
  expect(swatchOf('Bald')).toBeNull();
  expect(swatchOf('None')).toBeNull();
});
