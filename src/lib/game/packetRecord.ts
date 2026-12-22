// A day's game as it is kept on the device: the moves, in order, and nothing that could be
// worked out from them. The landing page and the game itself both write it, so a sticker that
// came off on one is off on the other.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dailyRecordKey } from '../bootSignal';
import type { Move, PacketState } from './packetRules';

/** `status` is for the boot screen, which only wants to know if it is done. */
interface SavedPacket {
  moves: Move[];
  status: PacketState['status'];
}

export async function loadMoves(date: string): Promise<Move[]> {
  try {
    const raw = await AsyncStorage.getItem(dailyRecordKey(date));
    const { moves } = (JSON.parse(raw ?? '{}') ?? {}) as Partial<SavedPacket>;
    return Array.isArray(moves) ? moves : [];
  } catch {
    return [];
  }
}

export function saveMoves(date: string, moves: Move[], status: PacketState['status']) {
  const saved: SavedPacket = { moves, status };
  return AsyncStorage.setItem(dailyRecordKey(date), JSON.stringify(saved)).catch(() => {});
}
