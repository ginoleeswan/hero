import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { SectionShell } from '../../profile/SectionShell';
import type { Badge } from '../../../lib/profile/badges';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { pageStyles } from './pageStyles';
import type { ProfilePageModel } from './types';

// A badge tile's last two rows — status line and progress bar — identical in both
// layouts. A fragment, so both stay direct children of the tile's `gap` column.
function BadgeProgress({ badge: b }: { badge: Badge }) {
  return (
    <>
      <Text style={mob.badgeSub} numberOfLines={1}>
        {!b.earned && b.progress
          ? `${Math.min(b.progress.current, b.progress.target)}/${b.progress.target}`
          : b.earned
            ? 'Earned'
            : ''}
      </Text>
      {!b.earned && b.progress && (
        <View style={mob.badgeBarTrack}>
          <View
            style={[
              mob.badgeBarFill,
              {
                width: `${Math.round(
                  (Math.min(b.progress.current, b.progress.target) / b.progress.target) * 100,
                )}%`,
              },
            ]}
          />
        </View>
      )}
    </>
  );
}

export function MobileBadges({
  badges,
  badgesEarned,
  setSelectedBadge,
}: Pick<ProfilePageModel, 'badges' | 'badgesEarned' | 'setSelectedBadge'>) {
  return (
    <SectionShell
      title="Badges"
      count={`${badgesEarned}/${badges.length}`}
      style={pageStyles.shellGutter}
    >
      <View style={mob.badgeWall}>
        {badges.map((b) => (
          <Pressable
            key={b.id}
            onPress={() => setSelectedBadge(b)}
            style={[mob.badgeTile, mob.badgeTileBtn, !b.earned && mob.badgeTileLocked] as object}
          >
            <View
              style={[
                mob.badgeIcon,
                b.earned ? (mob.badgeIconEarned as object) : (mob.badgeIconLocked as object),
              ]}
            >
              <Ionicons
                name={b.icon as keyof typeof Ionicons.glyphMap}
                size={22}
                color={b.earned ? '#fff' : COLORS.grey}
              />
            </View>
            <Text
              style={[mob.badgeLabel, !b.earned && (mob.badgeLabelLocked as object)]}
              numberOfLines={1}
            >
              {b.label}
            </Text>
            <BadgeProgress badge={b} />
          </Pressable>
        ))}
      </View>
    </SectionShell>
  );
}

export function DesktopBadges({
  badges,
  badgesEarned,
  setSelectedBadge,
}: Pick<ProfilePageModel, 'badges' | 'badgesEarned' | 'setSelectedBadge'>) {
  return (
    <SectionShell title="Badges" count={`${badgesEarned}/${badges.length}`}>
      <View style={desk.badgeWall}>
        {badges.map((b) => (
          <Pressable
            key={b.id}
            onPress={() => setSelectedBadge(b)}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
              [
                desk.badgeTile,
                desk.badgeTileBtn,
                !b.earned && desk.badgeTileLocked,
                hovered && (desk.badgeTileHover as object),
              ] as object
            }
          >
            <View
              style={[
                desk.badgeIcon,
                b.earned ? (desk.badgeIconEarned as object) : (desk.badgeIconLocked as object),
              ]}
            >
              <Ionicons
                name={b.icon as keyof typeof Ionicons.glyphMap}
                size={24}
                color={b.earned ? '#fff' : COLORS.grey}
              />
            </View>
            <Text
              style={[desk.badgeLabel, !b.earned && (desk.badgeLabelLocked as object)]}
              numberOfLines={1}
            >
              {b.label}
            </Text>
            <BadgeProgress badge={b} />
          </Pressable>
        ))}
      </View>
    </SectionShell>
  );
}

const mob = StyleSheet.create({
  badgeWall: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badgeTile: { width: 80, alignItems: 'center', gap: 6 },
  badgeTileBtn: { cursor: 'pointer' } as object,
  badgeTileLocked: { opacity: 0.55 } as object,
  badgeIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIconEarned: {
    backgroundColor: COLORS.orange,
    backgroundImage: 'linear-gradient(150deg, #f2924d 0%, #d9591f 100%)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    boxShadow: '0 6px 16px rgba(231,115,51,0.38)',
  } as object,
  badgeIconLocked: {
    backgroundColor: '#efe6d8',
    borderWidth: 1.5,
    borderColor: '#d9cbb6',
    borderStyle: 'dashed',
  } as object,
  badgeLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: COLORS.navy,
    textAlign: 'center',
  } as object,
  badgeLabelLocked: { color: PAPER_TEXT.faint } as object,
  badgeSub: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 9,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: PAPER_TEXT.faint,
  } as object,
  badgeBarTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e6d8c4',
    marginTop: 5,
    overflow: 'hidden',
  },
  badgeBarFill: { height: 4, borderRadius: 2, backgroundColor: COLORS.orange } as object,
});

const desk = StyleSheet.create({
  badgeWall: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  badgeTile: {
    width: 88,
    alignItems: 'center',
    gap: 7,
    transition: 'transform 160ms ease',
  } as object,
  badgeTileBtn: { cursor: 'pointer' } as object,
  badgeTileLocked: { opacity: 0.55 } as object,
  badgeTileHover: { transform: [{ translateY: -3 }] } as object,
  badgeIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIconEarned: {
    backgroundColor: COLORS.orange,
    backgroundImage: 'linear-gradient(150deg, #f2924d 0%, #d9591f 100%)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    boxShadow: '0 6px 16px rgba(231,115,51,0.38)',
  } as object,
  badgeIconLocked: {
    backgroundColor: '#efe6d8',
    borderWidth: 1.5,
    borderColor: '#d9cbb6',
    borderStyle: 'dashed',
  } as object,
  badgeLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: COLORS.navy,
    textAlign: 'center',
  } as object,
  badgeLabelLocked: { color: PAPER_TEXT.faint } as object,
});
