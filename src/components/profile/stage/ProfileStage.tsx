// The top of your profile: you, your name in full, what you have done, and somebody at the
// other side of the stage who is looking at you. Edit changes all of it where it is, so that
// whoever you try on is on the stage as you tap them.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { loginHref } from '../../../lib/loginRedirect';
import { MOST, SIDE, stageSpot, WIDE } from '../../../lib/profile/stage';
import type { ProfileStat } from '../../../lib/profile/stats';
import { PAPER_SHEET_RADIUS } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { LineUp } from '../cover/LineUp';
import { Companion } from './Companion';
import { Pill, Rank, Stats, With } from './StageLines';
import { YourPhoto } from './YourPhoto';

/** One round button, and what is between it and your name. */
const ASIDE = 56;
const RISES = {
  from: { opacity: 0, transform: [{ translateY: 26 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

export function ProfileStage({
  page,
  width,
  top,
  onStat,
}: {
  page: ProfilePageModel;
  width: number;
  /** How much of the top is not ours to use. */
  top: number;
  onStat: (key: ProfileStat['key']) => void;
}) {
  const still = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname();
  const [editing, setEditing] = useState(false);
  const { cover, title, signedIn, share } = page;
  const spot = useMemo(() => stageSpot(title, { width, top, aside: ASIDE }), [title, width, top]);
  const { beside, name, photo } = spot;
  const wide = width >= WIDE;
  const nobody = cover.ready && !cover.star;

  const heading = (
    <Animated.View
      key={title}
      style={[
        styles.name,
        still
          ? null
          : ({
              animationName: RISES,
              animationDuration: 700,
              animationDelay: 120,
              animationTimingFunction: cubicBezier(0.16, 1, 0.3, 1),
              animationFillMode: 'backwards',
            } as object),
      ]}
    >
      <View role="heading" aria-level={1} accessibilityLabel={title}>
        {name.lines.map((line, i) => (
          <Text
            key={`${i} ${line}`}
            numberOfLines={1}
            style={[
              styles.words,
              { fontSize: name.size, lineHeight: name.lineHeight },
              i > 0 && { marginTop: name.step - name.lineHeight },
            ]}
          >
            {line}
          </Text>
        ))}
      </View>
    </Animated.View>
  );

  const you = (
    <YourPhoto
      page={page}
      size={photo.size}
      editing={editing}
      still={still}
      onPress={() =>
        !signedIn
          ? router.push(loginHref(pathname))
          : editing || !page.avatar
            ? page.changePhoto()
            : setEditing(true)
      }
    />
  );

  const done = <Pill icon="checkmark" label={beside ? 'Done' : undefined} says="Done" strong onPress={() => setEditing(false)} />; // prettier-ignore
  const sharing = (
    <Pill
      icon="share-outline"
      label={beside ? 'Share' : undefined}
      says="Share your universe"
      busy={share.busy}
      onPress={() => void share.run()}
    />
  );
  const choose = (
    <Pill
      icon="sparkles-outline"
      label={nobody ? 'Choose your hero' : 'Change hero'}
      says="Choose who is with you"
      onPress={() => setEditing(true)}
    />
  );

  const change = (
    <View style={styles.change}>
      {signedIn ? (
        <View style={styles.buttons}>
          <Pill icon="create-outline" label="Name" says="Change your name" onPress={() => page.setEditingName(true)} />
          <Pill icon="camera-outline" label="Photo" says="Change your photo" onPress={() => page.changePhoto()} />
          {beside ? done : null}
        </View>
      ) : null}
      <View>
        <With page={page} />
        <View style={[styles.bleed, { width: beside ? spot.room + 24 : width }]}>
          <LineUp
            cover={cover}
            size={wide ? 64 : 58}
            inset={20}
            width={beside ? spot.room + 24 : width}
            color={COLORS.beige}
          />
        </View>
      </View>
      {signedIn || !beside ? null : <View style={styles.buttons}>{done}</View>}
    </View>
  ); // prettier-ignore

  const stats = (
    <Stats stats={page.stats} still={still} room={spot.room} spread={!wide} onPress={onStat} />
  );
  const said = signedIn ? (
    <>
      <View style={beside && styles.rank}>
        <Rank page={page} still={still} />
      </View>
      {stats}
      {beside ? (
        <View style={styles.buttons}>
          {nobody ? choose : <Pill icon="pencil" label="Edit" says="Edit your profile" onPress={() => setEditing(true)} />}
          {sharing}
        </View>
      ) : nobody ? (
        <View style={styles.buttons}>{choose}</View>
      ) : null}
    </>
  ) : (
    <>
      <Text style={styles.pitch}>
        A name, a hero, and every fight you settle from now on, all in one place.
      </Text>
      <View style={styles.buttons}>
        <Pill label="Sign in or join" strong onPress={() => router.push(loginHref(pathname))} />
        {choose}
      </View>
    </>
  ); // prettier-ignore
  const under = editing ? change : said;

  return (
    <View style={styles.stage}>
      <Companion
        star={cover.ready ? cover.star : null}
        shapes={cover.ready ? cover.bench : []}
        spot={spot}
        width={width}
        still={still}
      />
      {beside ? (
        <View
          style={[
            styles.across,
            {
              minHeight: spot.foot + PAPER_SHEET_RADIUS,
              paddingTop: top + 12,
              paddingLeft: photo.x,
              gap: wide ? 36 : 26,
            },
          ]}
        >
          {you}
          <View style={[styles.block, { width: spot.room }]}>
            {heading}
            {under}
          </View>
        </View>
      ) : (
        <>
          <View style={[styles.at, { left: photo.x, top: photo.y }]}>{you}</View>
          {/* It starts at the top as well, so it has to let a tap through to your photo. */}
          <View style={[styles.down, { paddingTop: spot.words }]} pointerEvents="box-none">
            <View style={styles.line}>
              {heading}
              {editing ? done : signedIn ? sharing : null}
            </View>
            {under}
          </View>
        </>
      )}
      {share.card}
    </View>
  );
}

/** The paper starts in line with your photo. */
export const pageSide = (width: number) => Math.max(SIDE, (width - MOST) / 2 + SIDE);

const styles = StyleSheet.create({
  stage: { width: '100%', backgroundColor: COLORS.deepNavy },
  at: { position: 'absolute' },
  across: { flexDirection: 'row', alignItems: 'center', paddingBottom: PAPER_SHEET_RADIUS + 16 },
  block: { gap: 14 },
  down: { gap: 14, paddingHorizontal: 20, paddingBottom: PAPER_SHEET_RADIUS + 20 },
  line: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  name: { flex: 1, minWidth: 0 },
  words: { fontFamily: 'Flame-Regular', color: COLORS.beige },
  rank: { maxWidth: 440 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  change: { gap: 6 },
  // To both edges of the phone.
  bleed: { marginLeft: -20 },
  pitch: {
    maxWidth: 420,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: INK_TEXT.muted,
  },
});
