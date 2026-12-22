import { Stack, useLocalSearchParams } from 'expo-router';
import { PacketGame } from '../src/components/game/PacketGame';
import { SeoHead } from '../src/components/web/SeoHead';

// Web variant of the daily packet: the same shared screen, header hidden.
export default function PlayScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  return (
    <>
      <SeoHead
        title="Guess the Hero: Who's Inside Today's Packet? | Mythique"
        description="A sealed foil packet with a hero inside, new every day. Peel a sticker for a clue, or name them with all five still on. Play today's Guess the Hero."
        path="/play"
      />
      <Stack.Screen options={{ headerShown: false }} />
      <PacketGame key={date ?? 'today'} date={date} />
    </>
  );
}
