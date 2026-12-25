import type { EventIndexEntry } from '../../src/lib/db/events.dossier';
import type { EventEditionSummary } from '../../src/lib/db/events.editions';
import { lately, told } from '../../src/hooks/useRecentEvents';

const TODAY = '2026-12-26';
const event = (slug: string, statedTo: string | null, peak = 1) =>
  ({ slug, statedTo, peak }) as EventIndexEntry;
const held = (editionSlug: string, statedTo: string, over: Partial<EventEditionSummary> = {}) =>
  ({ editionSlug, statedTo, recap: null, faces: [], announcements: 0, movers: 0, ...over }) as EventEditionSummary; // prettier-ignore

describe('what somebody missed', () => {
  it('is the newest first, however much each was read about', () => {
    const list = [event('comiket', '2026-01-01', 900), event('d23', '2026-08-16', 50)];
    expect(lately(list, TODAY, 9).map((e) => e.slug)).toEqual(['d23', 'comiket']);
  });

  it('is nothing from more than a year ago, and nothing that is still to come', () => {
    const list = [event('old', '2025-10-01'), event('next', '2027-01-31'), event('never', null)];
    expect(lately(list, TODAY, 9)).toEqual([]);
  });

  it('is the last time there is a story about, not only the last time', () => {
    const list = [held('2026-08', '2026-09-06', { announcements: 4 }), held('2026', '2026-06-10', { recap: 'It rained.' })]; // prettier-ignore
    expect(told(list, TODAY)?.editionSlug).toBe('2026');
  });

  it('does not go back years to find one', () => {
    expect(told([held('2019', '2019-12-12', { recap: 'It rained.' })], TODAY)).toBeNull();
  });
});
