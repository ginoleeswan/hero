import { useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useSkeletonAnim, SkeletonBlock } from '../Skeleton';
import { TOPBAR_HEIGHT } from '../TopBar';
import { COLORS } from '../../../constants/colors';
import { M_HERO_VH } from './MobileHero';

// ── Character page skeleton ──────────────────────────────────────────────────
export function CharacterSkeleton({
  isDesktop,
  showHeart,
  stageHeight: stageHeightProp,
  onStageHeight,
}: {
  isDesktop: boolean;
  showHeart: boolean;
  /** Parent-owned stage measurement. Sharing one value across the loading
   *  skeleton, the real page, and the crossfade overlay keeps the overlapping
   *  portrait anchored to the SAME top at every handoff — three independent
   *  measurements each spend their first frame at the fallback offset and the
   *  portrait visibly jumps. */
  stageHeight?: number;
  onStageHeight?: (h: number) => void;
}) {
  const opacity = useSkeletonAnim();

  const divider = <View style={{ height: 1, backgroundColor: '#ede5da', marginBottom: 14 }} />;

  // Measure the stage so the overlapping side portrait anchors to the same
  // constant top the real page uses — keeps the skeleton→content swap seamless.
  // Prefer the parent-owned measurement (shared with the real page) so every
  // instance agrees; the local state is the standalone fallback.
  const [localStageHeight, setLocalStageHeight] = useState(0);
  const stageHeight = stageHeightProp || localStageHeight;
  const portraitOverlap = stageHeight
    ? -Math.min(300, Math.max(0, stageHeight - (TOPBAR_HEIGHT + 8)))
    : -300;

  // Desktop power-stat band — 6 columns mirroring the live statBand.
  const statBandCard = (
    <View style={sk.card}>
      <View style={sk.statHeaderRow}>
        <SkeletonBlock opacity={opacity} width={90} height={11} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {/* Compare button is always shown (active or disabled) */}
          <SkeletonBlock opacity={opacity} width={96} height={30} borderRadius={20} />
          <SkeletonBlock opacity={opacity} width={40} height={24} borderRadius={12} />
        </View>
      </View>
      {divider}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            <SkeletonBlock opacity={opacity} width={42} height={28} borderRadius={5} />
            <SkeletonBlock opacity={opacity} width="70%" height={5} borderRadius={3} />
            <SkeletonBlock opacity={opacity} width={44} height={9} borderRadius={3} />
          </View>
        ))}
      </View>
    </View>
  );

  // Summary box — three text lines, matching the live summary loading state.
  const summaryCard = (
    <View style={sk.summaryBox}>
      <SkeletonBlock opacity={opacity} height={12} style={{ marginBottom: 10 }} />
      <SkeletonBlock opacity={opacity} width="85%" height={12} style={{ marginBottom: 10 }} />
      <SkeletonBlock opacity={opacity} width="65%" height={12} />
    </View>
  );

  // Abilities — title + two categorized groups, matching WebAbilitiesCard's loader.
  const abilitiesCard = (
    <View style={sk.card}>
      <SkeletonBlock opacity={opacity} width={80} height={11} style={{ marginBottom: 10 }} />
      {divider}
      {[0, 1].map((b) => (
        <View key={b} style={{ marginBottom: b === 1 ? 0 : 16 }}>
          <SkeletonBlock opacity={opacity} width={96} height={11} style={{ marginBottom: 12 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            {[100, 132, 88].map((w, i) => (
              <SkeletonBlock key={i} opacity={opacity} width={w} height={16} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );

  // Family — title + a few centered tier rows, matching the live family card shape.
  const familyCard = (
    <View style={sk.card}>
      <SkeletonBlock opacity={opacity} width={70} height={11} style={{ marginBottom: 10 }} />
      {divider}
      <View style={{ alignItems: 'center', gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[120, 96].map((w, i) => (
            <SkeletonBlock key={i} opacity={opacity} width={w} height={42} borderRadius={13} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <SkeletonBlock opacity={opacity} width={150} height={56} borderRadius={15} />
          <SkeletonBlock opacity={opacity} width={120} height={56} borderRadius={14} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[110, 110].map((w, i) => (
            <SkeletonBlock key={i} opacity={opacity} width={w} height={46} borderRadius={14} />
          ))}
        </View>
      </View>
    </View>
  );

  // First appearance — horizontal cover + meta, matching the live loading card.
  const firstAppearanceCard = (
    <View style={sk.card}>
      <View style={{ flexDirection: 'row', gap: 20, alignItems: 'center' }}>
        <SkeletonBlock opacity={opacity} width={130} height={190} borderRadius={8} />
        <View style={{ flex: 1, gap: 10 }}>
          <SkeletonBlock opacity={opacity} width="40%" height={10} borderRadius={4} />
          <SkeletonBlock opacity={opacity} width={80} height={2} borderRadius={1} />
          <SkeletonBlock opacity={opacity} width="55%" height={36} borderRadius={5} />
          <SkeletonBlock opacity={opacity} width="80%" height={12} borderRadius={4} />
        </View>
      </View>
    </View>
  );

  // Quick Facts — title + a stack of label/value info rows for the side rail.
  const quickFactsCard = (
    <View style={sk.card}>
      <SkeletonBlock opacity={opacity} width={80} height={11} style={{ marginBottom: 10 }} />
      {divider}
      {[120, 80, 150, 64, 70, 56, 96, 110].map((w, i) => (
        <View key={i} style={sk.infoRowSkel}>
          <SkeletonBlock opacity={opacity} width={58} height={10} borderRadius={4} />
          <SkeletonBlock opacity={opacity} width={w} height={10} borderRadius={4} />
        </View>
      ))}
    </View>
  );

  return (
    <View style={[sk.scroll, sk.scrollContent] as object}>
      {/* Desktop: identity stage. Mobile uses an immersive portrait skeleton. */}
      {isDesktop ? (
        <View
          onLayout={(e) => {
            setLocalStageHeight(e.nativeEvent.layout.height);
            onStageHeight?.(e.nativeEvent.layout.height);
          }}
          style={[sk.stage, { paddingTop: TOPBAR_HEIGHT + 32, paddingBottom: 26 }]}
        >
          <View style={[sk.stageInner, { paddingHorizontal: 24 }]}>
            {/* Title hugs the left; meta block fills the band beside the portrait. */}
            <View style={sk.identityColDesktop}>
              <View style={sk.identityRow}>
                <View style={{ flexShrink: 1, minWidth: 0 }}>
                  <SkeletonBlock
                    opacity={opacity}
                    width={90}
                    height={11}
                    borderRadius={4}
                    dark
                    style={{ marginBottom: 10 }}
                  />
                  <SkeletonBlock
                    opacity={opacity}
                    width={320}
                    height={46}
                    borderRadius={8}
                    dark
                    style={{ marginBottom: 10 }}
                  />
                  <SkeletonBlock opacity={opacity} width={150} height={15} borderRadius={4} dark />
                </View>
                <View style={{ alignItems: 'flex-end', gap: 12, marginBottom: -3 }}>
                  <SkeletonBlock opacity={opacity} width={180} height={10} borderRadius={4} dark />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    {[68, 74, 80].map((w, i) => (
                      <SkeletonBlock
                        key={i}
                        opacity={opacity}
                        width={w}
                        height={30}
                        borderRadius={20}
                        dark
                      />
                    ))}
                  </View>
                </View>
              </View>
            </View>
          </View>
          {/* Soft alignment glow at the bottom edge */}
          <View style={sk.stageAccent} />
        </View>
      ) : null}

      {isDesktop ? (
        <View style={sk.bodyWrap}>
          {/* Desktop: editorial main column + overlapping portrait side rail. */}
          <View style={sk.bodyDesktopNew}>
            <View style={sk.mainCol}>
              {statBandCard}
              {summaryCard}
              {abilitiesCard}
              {familyCard}
              {firstAppearanceCard}
            </View>
            <View style={[sk.sideCol, { marginTop: portraitOverlap }] as object}>
              <Animated.View style={[sk.portraitCard as object, { opacity }]}>
                {/* Favourite lives on the portrait — only for authenticated users */}
                {showHeart ? <View style={sk.portraitFavSkel} /> : null}
              </Animated.View>
              {quickFactsCard}
            </View>
          </View>
        </View>
      ) : (
        // Mobile: native-style immersive skeleton (portrait header → beige sheet)
        <View style={sk.bodyWrap}>
          <View style={sk.mHero}>
            <View style={sk.mIdentitySkel}>
              <SkeletonBlock
                opacity={opacity}
                width={90}
                height={11}
                borderRadius={4}
                dark
                style={{ marginBottom: 12 }}
              />
              <SkeletonBlock
                opacity={opacity}
                width={210}
                height={32}
                borderRadius={6}
                dark
                style={{ marginBottom: 12 }}
              />
              <SkeletonBlock
                opacity={opacity}
                width={150}
                height={14}
                borderRadius={4}
                dark
                style={{ marginBottom: 20 }}
              />
              <View style={{ flexDirection: 'row', gap: 18 }}>
                {[46, 78, 52].map((w, i) => (
                  <View key={i} style={{ gap: 6 }}>
                    <SkeletonBlock opacity={opacity} width={w} height={22} borderRadius={5} dark />
                    <SkeletonBlock
                      opacity={opacity}
                      width={Math.round(w * 0.7)}
                      height={8}
                      borderRadius={3}
                      dark
                    />
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={sk.mSheet}>
            <View style={sk.mPad}>
              <SkeletonBlock opacity={opacity} height={12} style={{ marginBottom: 8 }} />
              <SkeletonBlock
                opacity={opacity}
                width="88%"
                height={12}
                style={{ marginBottom: 8 }}
              />
              <SkeletonBlock opacity={opacity} width="62%" height={12} />
            </View>
            <View style={sk.mPad}>
              <View style={sk.mStatsCard}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                  }}
                >
                  <SkeletonBlock opacity={opacity} width={90} height={11} />
                  <SkeletonBlock opacity={opacity} width={36} height={22} borderRadius={11} />
                </View>
                {divider}
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <View key={i} style={{ marginBottom: 14 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        marginBottom: 6,
                      }}
                    >
                      <SkeletonBlock opacity={opacity} width={80} height={11} />
                      <SkeletonBlock opacity={opacity} width={22} height={16} borderRadius={4} />
                    </View>
                    <SkeletonBlock opacity={opacity} height={8} borderRadius={4} />
                  </View>
                ))}
              </View>
            </View>
            <View style={sk.mPad}>
              <SkeletonBlock
                opacity={opacity}
                width={88}
                height={20}
                borderRadius={4}
                style={{ alignSelf: 'flex-end', marginBottom: 10 }}
              />
              <View
                style={{
                  height: 2,
                  backgroundColor: COLORS.navy,
                  borderRadius: 30,
                  marginBottom: 16,
                }}
              />
              {[0, 1].map((b) => (
                <View key={b} style={{ marginBottom: 18 }}>
                  <SkeletonBlock
                    opacity={opacity}
                    width={90}
                    height={11}
                    borderRadius={4}
                    style={{ marginBottom: 12 }}
                  />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                    {[100, 132, 88].map((w, i) => (
                      <SkeletonBlock
                        key={i}
                        opacity={opacity}
                        width={w}
                        height={16}
                        borderRadius={4}
                      />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const sk = StyleSheet.create({
  scroll: { minHeight: '100lvh', backgroundColor: COLORS.beige } as object,
  scrollContent: { width: '100%' },
  bodyWrap: { maxWidth: 1180, alignSelf: 'center', width: '100%', paddingBottom: 0 },

  // ── Desktop identity stage ──
  stage: { backgroundColor: COLORS.deepNavy, position: 'relative', overflow: 'hidden' },
  stageInner: { maxWidth: 1180, width: '100%', alignSelf: 'center' },
  // Reserve the right zone so meta sits in the band beside the overlapping portrait.
  identityColDesktop: { paddingRight: 324 } as object,
  identityRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 32,
  } as object,
  stageAccent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: COLORS.orange,
    boxShadow: `0 0 18px ${COLORS.orange}`,
  } as object,

  // ── Desktop body — main editorial column + overlapping side rail ──
  bodyDesktopNew: { flexDirection: 'row', alignItems: 'flex-start', gap: 24, padding: 24 },
  mainCol: { flex: 1, minWidth: 0, gap: 16 } as object,
  sideCol: {
    width: 300,
    flexShrink: 0,
    gap: 16,
    position: 'sticky',
    top: TOPBAR_HEIGHT + 24,
    alignSelf: 'flex-start',
  } as object,

  // Overlapping side portrait — matches the live portraitCard footprint.
  portraitCard: {
    width: '100%',
    height: 420,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#ddd5c8',
  },
  portraitFavSkel: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(11,24,32,0.28)',
  } as object,

  card: {
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e8ddd0',
  },
  summaryBox: {
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e8ddd0',
  },
  statHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  // Quick Facts label/value row — mirrors the live InfoRow spacing.
  infoRowSkel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f0ea',
  },

  // Mobile immersive skeleton
  mHero: {
    width: '100%',
    height: M_HERO_VH,
    backgroundColor: COLORS.deepNavy,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  } as object,
  mIdentitySkel: { paddingHorizontal: 20, paddingBottom: 46 },
  mSheet: {
    backgroundColor: COLORS.beige,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -28,
    paddingTop: 12,
    paddingBottom: 0,
    // Above the pinned hero so the sheet rides over it (the curtain).
    position: 'relative',
    zIndex: 1,
  },
  mPad: { paddingHorizontal: 20, paddingTop: 18 },
  // Flat like the live Power Profile section (the inset card chrome is gone).
  mStatsCard: { paddingVertical: 8 },
});
