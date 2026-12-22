// The whole profile, the same on every platform. Whatever it scrolls in belongs to the
// screen that shows it.
import { useRef } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { useCoverStickers } from '../../../hooks/useCoverStickers';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { lampOf, MOST, SIDE, WIDE } from '../../../lib/profile/stage';
import { groundOf } from '../../../lib/profile/star';
import type { ProfileStat } from '../../../lib/profile/stats';
import { DonateNudge } from '../../support/DonateNudge';
import { BadgeDetailModal } from '../../ui/BadgeDetailModal';
import { ConfirmSheet } from '../../ui/ConfirmSheet';
import { EditDisplayNameModal } from '../../ui/EditDisplayNameModal';
import { PaperSheet } from '../../ui/PaperSheet';
import { PhotoSheet } from '../../ui/PhotoSheet';
import { Text } from '../../ui/Text';
import { Toast } from '../../ui/Toast';
import { ProfileLinks } from '../ProfileLinks';
import { ProfileStage } from '../stage/ProfileStage';
import { StickerCover } from '../StickerCover';
import { Added } from './Added';
import { Badges } from './Badges';
import { Characters } from './Characters';
import { Offered } from './Offered';
import { Section } from './Section';
import { Takes } from './Takes';
import { Taste } from './Taste';
import { TodayCard } from './TodayCard';

/** Between the two columns, and the narrower of them. */
const BETWEEN = 56;
const ASIDE = 348;

/** Nothing until there is one: today's packet is already at the top of the page. */
function Stickers() {
  const router = useRouter();
  const board = useCoverStickers();
  const total = board.cover?.total ?? 0;
  if (total === 0) return null;
  return (
    <Section
      title={total === 1 ? 'Your sticker' : `Your ${total} stickers`}
      line="Won by naming the hero. Drag them about."
      action={{ label: 'Album', onPress: () => router.push('/album') }}
    >
      <StickerCover height={270} board={board} style={styles.board} />
    </Section>
  );
}

const Small = () => (
  <Text style={styles.disclaimer}>
    Unofficial fan app. Not affiliated with or endorsed by Marvel Entertainment, DC Comics, or any
    other publisher.
  </Text>
);

export function ProfilePage({
  page,
  top,
  scrollTo,
}: {
  page: ProfilePageModel;
  /** How much of the top is not ours to use. */
  top: number;
  /** Down the page, from the top of it. */
  scrollTo: (y: number) => void;
}) {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const wide = width >= WIDE;
  const room = wide
    ? Math.min(MOST, width) - SIDE * 2 - BETWEEN - ASIDE
    : Math.min(720, width) - 40;
  const { signedIn, contributions, nudge } = page;
  // Where there is most room for them.
  const few = page.favourites.length < 5;

  // Where the numbers on the stage lead. Measured as one is tapped: a browser says when
  // something changes size, and never that it has been moved by whatever is above it.
  const root = useRef<View>(null);
  const saved = useRef<View>(null);
  const badges = useRef<View>(null);
  const onStat = (key: ProfileStat['key']) => {
    if (key === 'battles') return router.push('/versus');
    if (key === 'streak') return router.push('/notifications');
    const part = (key === 'saved' ? saved : badges).current;
    if (root.current) part?.measureLayout(root.current, (_x, y) => scrollTo(y - top - 16));
  };

  const contributed = <Added contributions={contributions} wide={wide} room={room} />;
  const characters = (
    <View ref={saved}>
      <Characters page={page} wide={wide} room={room} />
    </View>
  );
  const wall = (
    <View ref={badges}>
      <Badges page={page} />
    </View>
  );

  return (
    <View ref={root} style={styles.page}>
      <ProfileStage page={page} width={width} top={top} onStat={onStat} />
      <PaperSheet style={styles.grow}>
        {!signedIn ? (
          <View style={[styles.column, styles.guest]}>
            <TodayCard />
            <Stickers />
            <ProfileLinks />
            <Small />
          </View>
        ) : wide ? (
          <View style={styles.columns}>
            <View style={styles.main}>
              <Offered page={page} wide room={room} />
              {characters}
              <Takes page={page} wide />
              {few ? <Stickers /> : null}
              {contributed}
            </View>
            <View style={styles.aside}>
              <TodayCard />
              <Taste page={page} />
              {few ? null : <Stickers />}
              {wall}
              <ProfileLinks />
              <Small />
            </View>
          </View>
        ) : (
          <View style={styles.column}>
            <TodayCard />
            <Offered page={page} wide={false} room={room} />
            {characters}
            <Taste page={page} />
            {wall}
            <Stickers />
            <Takes page={page} wide={false} />
            {contributed}
            <ProfileLinks />
            <Small />
          </View>
        )}
      </PaperSheet>

      <EditDisplayNameModal
        visible={page.editingName}
        currentName={page.name}
        onClose={() => page.setEditingName(false)}
        onSubmit={page.rename}
      />
      <PhotoSheet
        visible={page.photoOpen}
        photo={page.avatar}
        light={page.cover.star ? lampOf(groundOf(page.cover.star.id)) : undefined}
        onClose={() => page.setPhotoOpen(false)}
        onPick={() => void page.pickAvatar()}
        onRemove={() => void page.removePhoto()}
      />
      <ConfirmSheet request={page.confirming} onClose={() => page.setConfirming(null)} />
      <BadgeDetailModal badge={page.badge} onClose={() => page.setBadge(null)} />
      <DonateNudge
        visible={nudge.visible && !page.supporter}
        onConvert={nudge.onConvert}
        onDismiss={nudge.onDismiss}
      />
    </View>
  );
}

/** Stays where it is while the page moves under it, so it is not part of the page. */
export const ProfileToast = ({ page }: { page: ProfilePageModel }) => <Toast {...page.toast} />;

const styles = StyleSheet.create({
  // Both grow: on a screen taller than the page, the paper still ends at its foot.
  page: {
    width: '100%',
    flexGrow: 1,
    backgroundColor: COLORS.deepNavy,
    // A VS flies in from further out than a phone is wide, and a page can be pulled sideways
    // to go and look at it.
    ...(Platform.OS === 'web' ? ({ overflowX: 'clip' } as object) : null),
  },
  grow: { flexGrow: 1 },
  column: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 12,
  },
  guest: { maxWidth: 560 },
  columns: {
    width: '100%',
    maxWidth: MOST,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: BETWEEN,
    paddingHorizontal: SIDE,
    paddingTop: 48,
    paddingBottom: 24,
  },
  main: { flex: 1, minWidth: 0 },
  aside: { width: ASIDE },
  board: { borderRadius: 24, borderCurve: 'continuous' },
  disclaimer: {
    marginTop: 10,
    fontFamily: 'Nunito_400Regular',
    fontSize: 11,
    lineHeight: 17,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  },
});
