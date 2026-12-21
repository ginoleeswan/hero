// A brand-logo SVG component that loads its artwork on demand.
//
//   const SinCityLogo = lazyLogo(() => import('../../assets/brands/sin-city.svg'));
//
// Why: svgr compiles each logo into JavaScript, and the registries
// (publishers.ts, eventBrands.ts, teamBrands.ts) imported all ~70 of them.
// Those registries are used everywhere, so on web every logo sat in the shared
// `__common` chunk — ~1.1 MB (~300 KB gzipped) on every page, for the handful a
// page actually draws. Behind `import()`, each logo is its own chunk.
//
// WEB fetches a logo the first time one renders; until then it holds the
// logo's box, empty, so nothing around it shifts. Static HTML gets the empty
// box too, and hydration matches it (getServerSnapshot), so a logo appears
// once its chunk arrives. Later renders draw it immediately.
//
// NATIVE starts every load when the registry is first imported (at boot).
// There is no chunking on native, so the import resolves at once, and a logo
// rendered later never shows the empty box.
//
// The result is a plain function component, so `typeof logo === 'function'`
// (BrandLogoView) and `<Mark … />` call sites work unchanged.
import { useSyncExternalStore, type FC } from 'react';
import { Platform, StyleSheet, View, type DimensionValue } from 'react-native';
import type { SvgProps } from 'react-native-svg';

type LogoModule = { default: FC<SvgProps> };

export function lazyLogo(load: () => Promise<LogoModule>): FC<SvgProps> {
  let loaded: FC<SvgProps> | null = null;
  let pending: Promise<void> | null = null;
  const fetchLogo = () =>
    (pending ??= load().then(
      (m) => {
        loaded = m.default;
      },
      () => {
        // Keep the empty box, and let the next logo to render try again.
        pending = null;
      },
    ));

  if (Platform.OS !== 'web') void fetchLogo();

  const subscribe = (onChange: () => void) => {
    let live = true;
    void fetchLogo().then(() => {
      if (live) onChange();
    });
    return () => {
      live = false;
    };
  };
  const getSnapshot = () => loaded;
  const getServerSnapshot = () => null;

  function LazyLogo(props: SvgProps) {
    const Logo = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    if (Logo) return <Logo {...props} />;
    return (
      <View
        style={[
          styles.pending,
          {
            width: props.width as DimensionValue | undefined,
            height: props.height as DimensionValue | undefined,
          },
        ]}
      />
    );
  }
  return LazyLogo;
}

const styles = StyleSheet.create({
  pending: { flexShrink: 0 },
});
