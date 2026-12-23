import { stageStays } from '../../src/hooks/stageStays';

const phone = { width: 390, height: 700, top: 0, keyboard: false, ready: true };

describe('what is a different size of stage', () => {
  it('is not a toolbar on its way out, however many times it says so', () => {
    for (let h = 700; h <= 814; h += 3) expect(stageStays(phone, { ...phone, height: h })).toBe(true); // prettier-ignore
  });

  it('is not a keyboard', () => {
    expect(stageStays(phone, { ...phone, height: 380, keyboard: true })).toBe(true);
  });

  it('is a phone on its side, a bigger window, and the first time it is known', () => {
    expect(stageStays(phone, { ...phone, width: 844, height: 390 })).toBe(false);
    expect(stageStays(phone, { ...phone, height: 900 })).toBe(false);
    expect(stageStays({ ...phone, ready: false }, phone)).toBe(false);
  });
});
