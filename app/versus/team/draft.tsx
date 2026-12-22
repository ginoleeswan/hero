import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DraftClash } from '../../../src/components/clash/DraftClash';

export default function DraftClashScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <DraftClash />
    </>
  );
}
