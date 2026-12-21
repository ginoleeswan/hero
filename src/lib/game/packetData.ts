// packets.json as a module of its own, so it can be loaded lazily: Metro splits
// on modules, and does not serve a bare JSON file as a chunk.
import data from './packets.json';
import type { PacketData } from './packets';

export const packetData = data as unknown as PacketData;
