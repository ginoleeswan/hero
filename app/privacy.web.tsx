import { Stack } from 'expo-router';
import { LegalScreen } from '../src/components/legal/LegalScreen';
import { PRIVACY } from '../src/lib/legal';
import { SeoHead } from '../src/components/web/SeoHead';

// Web variant of the privacy route — same shared screen (RNW), header hidden.
export default function PrivacyScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SeoHead
        title="Privacy | Mythique"
        description="What Mythique keeps about you, and why."
        path="/privacy"
      />

      <LegalScreen doc={PRIVACY} />
    </>
  );
}
