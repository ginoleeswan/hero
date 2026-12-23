import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ACTS } from '../../../src/components/web/character/acts';
import { abilitiesOf, powerOf, stickerUri } from '../../../src/lib/character/powers';

/** Superman's, who has the most of anybody anybody has heard of. */
const SUPERMAN = ['Agility', 'Healing', 'Longevity', 'Stealth', 'Weapon Master', 'Intellect', 'Stamina', 'Telepathy', 'Phasing / Ghost', 'Sonic Scream', 'Ice Breath', 'Heat Vision', 'Flight', 'Super Strength', 'Super Speed', 'Invulnerability', 'Super Hearing', 'Super Sight', 'Super Smell', 'Radar Sense', 'Psychic', 'Force Field', 'Blast Power', 'Psionic', 'Radiation', 'Tracking', 'Astral Projection', 'Levitation', 'Vibration Wave', 'Wind Bursts', 'Leadership', 'Unarmed Combat', 'Heat Generation', 'Divine Powers']; // prettier-ignore

describe('what somebody can do', () => {
  it('has art and a move for all of them', () => {
    for (const { sticker, act } of abilitiesOf(SUPERMAN)) {
      expect(existsSync(join('public', stickerUri(sticker)))).toBe(true);
      expect(ACTS[act]).toBeDefined();
    }
  });

  it('gives everybody all of theirs, with no two the same', () => {
    const all = abilitiesOf(SUPERMAN);
    expect(all).toHaveLength(SUPERMAN.length);
    expect(new Set(all.map((a) => a.sticker)).size).toBe(SUPERMAN.length);
    expect(all.every((a) => a.line)).toBe(true);
  });

  it('starts with what somebody has written about, and then what is worth seeing', () => {
    const all = abilitiesOf(
      ['Stamina', 'Super Strength', 'Flight', 'Intellect'],
      [{ name: 'intellect', blurb: 'His greatest weapon is his mind.' }],
    );
    expect(all.map((a) => a.name)).toEqual(['Intellect', 'Flight', 'Super Strength', 'Stamina']);
    expect(all[0].line).toBe('His greatest weapon is his mind.');
  });

  it('finds something like it for a power that is on nobody’s list, and says nothing about it', () => {
    expect(powerOf('Web-slinging').power).toBe(powerOf('Webslinger').power);
    expect(powerOf('Regenerative powers').power).toBe(powerOf('Healing').power);
    const [odd] = abilitiesOf(['Being very tired']);
    expect(odd.line).toBeNull();
    expect(existsSync(join('public', stickerUri(odd.sticker)))).toBe(true);
  });

  it('counts the same power once, and spells the two that are spelled wrong', () => {
    const all = abilitiesOf([
      'Flight',
      'flight ',
      '',
      'Reality Manpulation',
      'Chemical Absorbtion',
    ]);
    expect(all.map((a) => a.name)).toEqual([
      'Flight',
      'Reality Manipulation',
      'Chemical Absorption',
    ]);
  });
});

describe('the moves', () => {
  it.each(Object.entries(ACTS))('%s ends where it began', (_, act) => {
    const frames = act.them(100);
    const [start, end] = [frames[0], frames[frames.length - 1]];
    expect(end.transform).toBe(start.transform);
    expect(end.opacity).toBe(start.opacity);
    expect(act.ms).toBeLessThanOrEqual(3000);
    const at = frames.map((f, i) => f.offset ?? (i === 0 ? 0 : 1));
    expect(at).toEqual([...at].sort((a, b) => Number(a) - Number(b)));
  });
});
