import { Stack } from 'expo-router';
import { LegalScreen } from '../src/components/legal/LegalScreen';
import { TERMS } from '../src/lib/legal';
import { SeoHead } from '../src/components/web/SeoHead';

// Web variant of the terms route — same shared screen (RNW), header hidden.
export default function TermsScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SeoHead title="Terms | Mythique" description="The terms for using Mythique." path="/terms" />

      <LegalScreen doc={TERMS} />
    </>
  );
}
