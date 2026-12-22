// mythique.app itself, for anybody who is not signed in. (Whoever is goes to Explore:
// the root layout does that.)
import { LandingPage } from '../src/components/landing/LandingPage';
import { PageHead } from '../src/components/web/PageHead';
import { SURFACE } from '../src/constants/colors';
import { useScreenChrome } from '../src/hooks/useScreenChrome';

export default function Landing() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  return (
    <>
      <PageHead
        title="Mythique — Every universe. Every icon."
        description="Explore 34,000 characters from across all fiction, see how they are connected, and pit any two against each other."
        path="/"
      />
      <LandingPage />
    </>
  );
}
