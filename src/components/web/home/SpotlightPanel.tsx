import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { COLORS, EYEBROW, INK_TEXT } from '../../../constants/colors';
import type { SpotlightLayout } from '../../../constants/spotlightLayout';
import type { Hero } from '../../../lib/db/heroes';

// A single power-stat chip: icon + label header, bold value, and a magnitude
// bar (stats run 0–100) so strength reads at a glance.
function StatChip({
  icon,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  value: number;
}) {
  return (
    <View style={pss.statPill as object}>
      <View style={pss.statTop as object}>
        <MaterialCommunityIcons name={icon} size={22} color={COLORS.orange} />
        <Text style={pss.statPillVal as object}>{value}</Text>
      </View>
      <View style={pss.statBarTrack as object}>
        <View style={[pss.statBarFill, { width: `${Math.min(100, value)}%` }] as object} />
      </View>
      <Text style={pss.statPillKey as object}>{label}</Text>
    </View>
  );
}

// Glass info panel — flex child beside the portrait strip. Its contents
// come off in a fixed order as the width goes: first appearance, then
// the stat pills, then the real name.
export function SpotlightPanel({
  hero,
  heroes,
  activeIndex,
  detail,
  panelMaxWidth,
  align,
  setActiveIndex,
  onViewProfile,
}: {
  hero: Hero;
  heroes: Hero[];
  activeIndex: number;
  align: string | null;
  setActiveIndex: (index: number) => void;
  onViewProfile: (heroId: string) => void;
} & Pick<SpotlightLayout, 'detail' | 'panelMaxWidth'>) {
  const dots = (
    <View style={pss.dots}>
      {heroes.map((_, i) => (
        <Pressable
          key={i}
          onPress={() => setActiveIndex(i)}
          accessibilityRole="button"
          accessibilityLabel={`Show featured character ${i + 1} of ${heroes.length}`}
          style={pss.dotHit as object}
        >
          <View style={[pss.dot, i === activeIndex && (pss.dotActive as object)] as object} />
        </Pressable>
      ))}
    </View>
  );

  const cta = (label: string) => (
    <Pressable
      onPress={() => onViewProfile(String(hero.id))}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
        [pss.ctaBtn, hovered && (pss.ctaBtnHover as object)] as object
      }
    >
      <Text style={pss.ctaBtnText}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[pss.glassPanel, panelMaxWidth ? { maxWidth: panelMaxWidth } : null] as object}>
      <Text style={pss.glassPanelEyebrow as object}>Featured Character</Text>
      <Text
        style={[pss.glassPanelName, detail === 'lean' && (pss.glassPanelNameLean as object)]}
        numberOfLines={2}
      >
        {hero.name}
      </Text>
      {detail !== 'lean' && !!hero.full_name && hero.full_name !== hero.name && (
        <Text style={pss.glassPanelRealName as object} numberOfLines={1}>
          {hero.full_name}
        </Text>
      )}
      <View style={pss.metaRow as object}>
        {!!hero.publisher && (
          <Text style={pss.glassPanelPub as object} numberOfLines={1}>
            {hero.publisher}
          </Text>
        )}
        {!!align && (
          <View style={pss.alignChip as object}>
            <Text style={pss.alignChipText as object}>{align}</Text>
          </View>
        )}
      </View>
      {!!hero.summary && (
        <Text style={pss.glassPanelSummary as object} numberOfLines={detail === 'lean' ? 3 : 4}>
          {hero.summary}
        </Text>
      )}
      {hero.intelligence || hero.strength || hero.speed ? (
        <View style={pss.statPills as object}>
          {!!hero.intelligence && <StatChip icon="brain" label="INT" value={hero.intelligence} />}
          {!!hero.strength && <StatChip icon="arm-flex" label="STR" value={hero.strength} />}
          {!!hero.speed && <StatChip icon="run-fast" label="SPD" value={hero.speed} />}
        </View>
      ) : null}
      {detail === 'full' && !!hero.first_appearance && (
        <Text style={pss.firstAppearance as object} numberOfLines={1}>
          First appearance · {hero.first_appearance}
        </Text>
      )}
      <View style={pss.panelFooter}>
        {cta('View Profile →')}
        {dots}
      </View>
    </View>
  );
}

const pss = StyleSheet.create({
  // Glass info panel (desktop) — flex child beside the portrait strip
  glassPanel: {
    flex: 1,
    minWidth: 280,
    backgroundColor: 'rgba(255,255,255,0.04)',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 16,
    paddingVertical: 32,
    paddingHorizontal: 30,
    justifyContent: 'flex-start',
    zIndex: 3,
  } as object,
  glassPanelEyebrow: {
    ...EYEBROW,
    marginBottom: 10,
  } as object,
  glassPanelName: {
    fontFamily: 'Flame-Regular',
    fontSize: 34,
    color: COLORS.beige,
    // Flame clips its glyph bottoms at a tight line-height; give it ~1.3×.
    lineHeight: 44,
    paddingBottom: 2,
    marginBottom: 4,
  } as object,
  glassPanelRealName: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    lineHeight: 17,
    color: INK_TEXT.faint,
    marginBottom: 16,
  } as object,
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  } as object,
  glassPanelPub: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: INK_TEXT.faint,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  } as object,
  alignChip: {
    backgroundColor: 'rgba(231,115,51,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(231,115,51,0.4)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  } as object,
  alignChipText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    color: COLORS.orange,
    textTransform: 'uppercase',
    letterSpacing: 1,
  } as object,
  glassPanelSummary: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 14,
    color: INK_TEXT.muted,
    lineHeight: 22,
    marginBottom: 20,
    // Absorbs any content that would exceed the fixed stage height, so the
    // panel never overflows/clips regardless of hero.
    flexShrink: 1,
    minHeight: 0,
  } as object,
  statPills: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  } as object,
  statPill: {
    flex: 1,
    maxWidth: 120,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 9,
  } as object,
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  } as object,
  statPillKey: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    color: INK_TEXT.faint,
    textTransform: 'uppercase',
    letterSpacing: 1,
  } as object,
  statPillVal: {
    fontFamily: 'Flame-Regular',
    fontSize: 28,
    color: COLORS.beige,
    lineHeight: 28,
  } as object,
  statBarTrack: {
    height: 4,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  } as object,
  statBarFill: {
    height: 4,
    backgroundColor: COLORS.orange,
    borderRadius: 2,
  } as object,
  firstAppearance: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    lineHeight: 16,
    color: INK_TEXT.faint,
  } as object,
  panelFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // Auto, not a fixed gap: the eyebrow and name hold the top of the panel and
    // the CTA holds the foot, so a hero with a shorter summary or one fewer
    // stat pill doesn't shift either of them.
    marginTop: 'auto',
    paddingTop: 20,
    // The CTA (~110px) plus eight dots (~66px) needs more width than the panel
    // has on a 320-360px phone, and with nowhere to go it pushed the whole
    // document sideways. Let the dots drop under the button instead.
    flexWrap: 'wrap',
    gap: 8,
  } as object,
  // The stage's single primary CTA — the most confident text on the panel.
  ctaBtn: {
    backgroundColor: COLORS.orange,
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: 26,
    transition: 'opacity 150ms ease',
  } as object,
  ctaBtnHover: { opacity: 0.85 } as object,
  ctaBtnText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  dots: { flexDirection: 'row', gap: 2 },
  // Padded hit area around each 6px dot so the target isn't a pinhead.
  dotHit: {
    paddingHorizontal: 5,
    paddingVertical: 12,
    cursor: 'pointer',
    justifyContent: 'center',
  } as object,
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(245,235,220,0.25)',
    transition: 'all 200ms ease',
  } as object,
  dotActive: { width: 20, backgroundColor: COLORS.orange } as object,
  // Caption state runs the name a step smaller — the panel is narrower there and
  // a 34px display face wrapping to two lines eats the summary's room.
  glassPanelNameLean: { fontSize: 28, lineHeight: 36 } as object,
});
