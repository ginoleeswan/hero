import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { openKofi } from '../../../lib/support/kofi';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from './types';

// Shared by the mobile page and the signed-out page (both layouts).
export function MobileKofiRow() {
  return (
    <Pressable
      onPress={openKofi}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
        [mob.accountRow, hovered && (mob.accountRowHover as object)] as object
      }
    >
      <View style={[mob.accountIconBadge, mob.accountIconBadgeOrange]}>
        <Ionicons name="heart-outline" size={16} color={COLORS.orange} />
      </View>
      <Text style={mob.accountLabel}>Support this project</Text>
      <Text style={mob.accountValue}>Ko-fi</Text>
      <Ionicons name="chevron-forward" size={16} color="rgba(41,60,67,0.3)" />
    </Pressable>
  );
}

// Shared by the mobile page and the signed-out page (both layouts).
export function MobileDisclaimer() {
  return (
    <Text style={mob.disclaimer}>
      Unofficial fan app. Not affiliated with or endorsed by Marvel Entertainment, DC Comics, or any
      other publisher.
    </Text>
  );
}

// Settings, Ko-fi and the disclaimer — the foot of the mobile page.
export function MobileAccountCards({ router }: Pick<ProfilePageModel, 'router'>) {
  return (
    <>
      <View style={mob.kofiCard}>
        <Pressable
          onPress={() => router.push('/settings')}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
            [mob.accountRow, hovered && (mob.accountRowHover as object)] as object
          }
        >
          <View style={[mob.accountIconBadge, mob.accountIconBadgeOrange]}>
            <Ionicons name="settings-outline" size={16} color={COLORS.navy} />
          </View>
          <Text style={mob.accountLabel}>Settings</Text>
          <Ionicons name="chevron-forward" size={16} color="rgba(41,60,67,0.3)" />
        </Pressable>
      </View>

      <View style={mob.kofiCard}>
        <MobileKofiRow />
      </View>

      <MobileDisclaimer />
    </>
  );
}

// Settings, Ko-fi and the disclaimer — the foot of the desktop sidebar.
export function DesktopAccountCards({ router }: Pick<ProfilePageModel, 'router'>) {
  return (
    <>
      {/* Settings */}
      <View style={desk.kofiCard}>
        <Pressable
          onPress={() => router.push('/settings')}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
            [desk.accountRow, hovered && (desk.accountRowHover as object)] as object
          }
        >
          <View style={[desk.accountIconBadge, desk.accountIconBadgeOrange]}>
            <Ionicons name="settings-outline" size={16} color={COLORS.navy} />
          </View>
          <Text style={desk.accountLabel}>Settings</Text>
          <Ionicons name="chevron-forward" size={16} color="rgba(41,60,67,0.3)" />
        </Pressable>
      </View>

      {/* Ko-fi footer */}
      <View style={desk.kofiCard}>
        <Pressable
          onPress={openKofi}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
            [desk.accountRow, hovered && (desk.accountRowHover as object)] as object
          }
        >
          <View style={[desk.accountIconBadge, desk.accountIconBadgeOrange]}>
            <Ionicons name="heart-outline" size={16} color={COLORS.orange} />
          </View>
          <Text style={desk.accountLabel}>Support this project</Text>
          <Text style={desk.accountValue}>Ko-fi</Text>
          <Ionicons name="chevron-forward" size={16} color="rgba(41,60,67,0.3)" />
        </Pressable>
      </View>

      <Text style={desk.disclaimer}>
        Unofficial fan app. Not affiliated with or endorsed by Marvel Entertainment, DC Comics, or
        any other publisher.
      </Text>
    </>
  );
}

const mob = StyleSheet.create({
  // Ko-fi footer (reuses the old account-row shape)
  kofiCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    overflow: 'hidden',
    marginHorizontal: 16,
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
    cursor: 'pointer',
  } as object,
  accountRowHover: { backgroundColor: 'rgba(41,60,67,0.04)' } as object,
  accountIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountIconBadgeOrange: { backgroundColor: '#fff5ee' },
  accountLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    color: COLORS.navy,
    flex: 1,
  },
  accountValue: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: PAPER_TEXT.faint,
  },
  disclaimer: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 10,
    color: PAPER_TEXT.faint,
    textAlign: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },
});

const desk = StyleSheet.create({
  // Settings / Ko-fi cards (reuse the old account-row shape)
  kofiCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
    cursor: 'pointer',
  } as object,
  accountRowHover: { backgroundColor: 'rgba(41,60,67,0.04)' } as object,
  accountIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountIconBadgeOrange: { backgroundColor: '#fff5ee' },
  accountLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: COLORS.navy,
    flex: 1,
  },
  accountValue: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: PAPER_TEXT.faint,
    maxWidth: 140,
  },
  disclaimer: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 10,
    color: PAPER_TEXT.faint,
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 4,
  },
});
