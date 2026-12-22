import { Stack, useLocalSearchParams } from 'expo-router';
import { PacketGame } from '../src/components/game/PacketGame';

// The daily packet. `?date=` opens an older one from the album. The screen
// carries its own controls, so the native header is hidden.
export default function PlayScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <PacketGame key={date ?? 'today'} date={date} />
    </>
  );
}
