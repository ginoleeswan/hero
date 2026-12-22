// How long until the next packet, to the minute: "7 h 12 min".
import { useEffect, useState } from 'react';
import { untilNextPacket } from '../lib/game/packets';

export function useNextPacket(): string {
  const [ms, setMs] = useState(() => untilNextPacket());
  useEffect(() => {
    const id = setInterval(() => setMs(untilNextPacket()), 20_000);
    return () => clearInterval(id);
  }, []);
  const minutes = Math.ceil(ms / 60_000);
  const h = Math.floor(minutes / 60);
  return h > 0 ? `${h} h ${minutes % 60} min` : `${minutes} min`;
}
