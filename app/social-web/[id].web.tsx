import { useLocalSearchParams } from 'expo-router';
import { WebPage } from '../../src/components/web/social/WebPage';
import { SURFACE } from '../../src/constants/colors';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { useUniverseScrollLock } from '../../src/hooks/useUniverseScrollLock';

export default function SocialWebExplorer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  useUniverseScrollLock();
  return id ? <WebPage id={id} /> : null;
}
