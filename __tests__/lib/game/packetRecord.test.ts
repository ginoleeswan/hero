import AsyncStorage from '@react-native-async-storage/async-storage';
import { dailyRecordKey } from '../../../src/lib/bootSignal';
import { loadMoves, saveMoves } from '../../../src/lib/game/packetRecord';
import type { Move } from '../../../src/lib/game/packetRules';

const DAY = '2026-12-22';
const MOVES: Move[] = [{ type: 'peel', kind: 'home' }, { type: 'guess', name: 'Thor' }]; // prettier-ignore

describe('a day of the game, as it is kept', () => {
  beforeEach(() => AsyncStorage.clear());

  it('gives back what was saved, on that day only', async () => {
    await saveMoves(DAY, MOVES, 'playing');
    expect(await loadMoves(DAY)).toEqual(MOVES);
    expect(await loadMoves('2026-12-23')).toEqual([]);
  });

  it('keeps the status beside them for the boot screen', async () => {
    await saveMoves(DAY, MOVES, 'won');
    expect(JSON.parse((await AsyncStorage.getItem(dailyRecordKey(DAY)))!).status).toBe('won');
  });

  it.each(['', 'null', '{', '{"moves":3}', '[]'])('starts again from %p', async (raw) => {
    await AsyncStorage.setItem(dailyRecordKey(DAY), raw);
    expect(await loadMoves(DAY)).toEqual([]);
  });
});
