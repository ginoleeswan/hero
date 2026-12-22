// The whole profile, the same on every platform. Whatever it scrolls in belongs to the
// screen that shows it.
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { SharedValue } from 'react-native-reanimated';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { DonateNudge } from '../../support/DonateNudge';
import { BadgeDetailModal } from '../../ui/BadgeDetailModal';
import { ConfirmSheet } from '../../ui/ConfirmSheet';
import { EditDisplayNameModal } from '../../ui/EditDisplayNameModal';
import { PaperCard } from '../../ui/PaperCard';
import { PaperSheet } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { Toast } from '../../ui/Toast';
import { Buttons, Credit, Identity, Invite, Tally } from '../cover/CoverLines';
import { BESIDE, LineUp, ProfileCover, WIDE } from '../cover/ProfileCover';
import { ProfileLinks } from '../ProfileLinks';
import { StickerCover } from '../StickerCover';
import { Added } from './Added';
import { Badges } from './Badges';
import { Characters } from './Characters';
import { Offered } from './Offered';
import { Section } from './Section';
import { Takes } from './Takes';
import { Taste } from './Taste';

/** The desktop page, across. */
const MOST = 1240;
const SIDE = 48;
const BETWEEN = 56;
const ASIDE = 348;

/** The one thing to do next, for somebody who has not done all of them. */
function NextStep({ page }: { page: ProfilePageModel }) {
  const { steps, offered } = page;
  // Saving somebody is already on offer, larger, beside this.
  const next = steps.find((s) => !s.done && !(s.id === 'favourite' && offered.length > 0));
  if (!next) return null;
  return (
    <Pressable
      onPress={next.onPress}
      role="button"
      style={({ pressed }) => [styles.next, pressed && styles.pressed]}
    >
      <PaperCard style={styles.step}>
        <View style={styles.icon}>
          <Ionicons name={next.icon} size={20} color={ORANGE_INK} />
        </View>
        <View style={styles.words}>
          <Text style={styles.label}>{next.label}</Text>
          <View
            style={styles.dots}
            accessibilityLabel={`${steps.filter((s) => s.done).length} of ${steps.length} done`}
          >
            {steps.map((s, i) => (
              <View
                key={s.id}
                style={[styles.dot, i < steps.filter((x) => x.done).length && styles.dotDone]}
              />
            ))}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={PAPER_TEXT.faint} />
      </PaperCard>
    </Pressable>
  );
}

function Stickers() {
  const router = useRouter();
  return (
    <Section
      title="Your stickers"
      line="Win one a day by guessing the hero."
      action={{ label: 'Album', onPress: () => router.push('/album') }}
    >
      <StickerCover height={270} style={styles.board} />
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
  scroll,
}: {
  page: ProfilePageModel;
  /** How much of the top is not ours to use. */
  top: number;
  /** How far down the page is. */
  scroll: SharedValue<number>;
}) {
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const room = wide
    ? Math.min(MOST, width) - SIDE * 2 - BETWEEN - ASIDE
    : Math.min(720, width) - 40;
  const { signedIn, contributions, nudge } = page;
  // Where there is most room for them.
  const few = page.favourites.length < 5;

  const cover = (
    <ProfileCover
      cover={page.cover}
      title={page.title}
      width={width}
      top={top}
      scroll={scroll}
      credit={(color) => <Credit page={page} color={color} />}
    />
  );

  // Next to them if there is room. If not it is right under them, so that whoever taps
  // one sees the cover change.
  const lineUp =
    width >= BESIDE ? null : (
      <View style={styles.lineUp}>
        <Credit page={page} color={COLORS.deepNavy} />
        <View style={styles.bleed}>
          <LineUp cover={page.cover} width={width} inset={20} />
        </View>
      </View>
    );

  const contributed = <Added contributions={contributions} wide={wide} room={room} />;

  return (
    <View style={styles.page}>
      {cover}
      <PaperSheet style={styles.paper}>
        {!signedIn ? (
          <View style={[styles.column, styles.guest]}>
            {lineUp}
            <View style={styles.invite}>
              <Invite page={page} />
            </View>
            <Stickers />
            <ProfileLinks />
            <Small />
          </View>
        ) : wide ? (
          <>
            <View style={styles.you}>
              <Identity page={page} wide />
              <Tally stats={page.stats} wide />
              <View style={styles.buttons}>
                <Buttons page={page} />
              </View>
            </View>
            <View style={styles.columns}>
              <View style={styles.main}>
                <Offered page={page} wide room={room} />
                <Characters page={page} wide room={room} />
                <Takes page={page} wide />
                {few ? <Stickers /> : null}
                {contributed}
              </View>
              <View style={styles.aside}>
                <NextStep page={page} />
                <Taste page={page} />
                {few ? null : <Stickers />}
                <Badges page={page} />
                <ProfileLinks />
                <Small />
              </View>
            </View>
          </>
        ) : (
          <View style={styles.column}>
            {lineUp}
            <View style={styles.top}>
              <Identity page={page} wide={false} />
              <Tally stats={page.stats} wide={false} />
            </View>
            <NextStep page={page} />
            <Offered page={page} wide={false} room={room} />
            <Characters page={page} wide={false} room={room} />
            <Taste page={page} />
            <Badges page={page} />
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
export const ProfileToast = ({ page }: { page: ProfilePageModel }) => (
  <Toast message={page.toast.message} visible={page.toast.visible} />
);

const styles = StyleSheet.create({
  // Both grow: on a screen taller than the page, the paper still ends at its foot.
  page: { width: '100%', flexGrow: 1, backgroundColor: COLORS.deepNavy },
  paper: { flexGrow: 1 },
  top: { gap: 20, marginBottom: 32 },
  invite: { marginBottom: 32 },
  lineUp: { gap: 4, marginTop: -8, marginBottom: 24 },
  // The line-up goes to both edges of the phone.
  bleed: { marginHorizontal: -20 },
  you: {
    width: '100%',
    maxWidth: MOST,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 40,
    paddingHorizontal: SIDE,
    paddingTop: 36,
  },
  buttons: { flexDirection: 'row', gap: 10 },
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
  next: { marginBottom: 32 },
  pressed: { transform: [{ scale: 0.98 }] },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(231,115,51,0.12)',
  },
  words: { flex: 1, minWidth: 0, gap: 7 },
  label: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 20, color: COLORS.navy },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 22, height: 4, borderRadius: 999, backgroundColor: 'rgba(41,60,67,0.16)' },
  dotDone: { backgroundColor: COLORS.orange },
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
