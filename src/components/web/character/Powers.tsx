// How they measure up, and what they can do. Seven in ten characters have no numbers, and for
// them there is only the second half of this: nought for everything is not true of anybody.
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { groupPowers } from '../../../constants/powerIcons';
import { useInViewOnce } from '../../../hooks/useInViewOnce';
import { bestOf, type Stat } from '../../../lib/character/page';
import { POWERS_FIELD } from '../../../lib/db/contributions';
import { testIcon } from '../../clash/clashArt';
import { pickSignaturePowers } from '../../character/SignaturePowers';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { StatEditList } from './EditAffordances';
import { More, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const ICON = 34;

function Bar({ stat, best, seen, i }: { stat: Stat; best: boolean; seen: boolean; i: number }) {
  const { label, value, middle, test } = stat;
  return (
    <View
      style={styles.bar}
      accessible
      accessibilityLabel={`${label}: ${value ?? 'not known'} out of 100. Most are around ${middle}.`}
    >
      <Image
        source={{ uri: testIcon(test, ICON) }}
        style={styles.icon}
        contentFit="contain"
        accessible={false}
      />
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            best && styles.fillBest,
            { width: `${seen ? (value ?? 0) : 0}%`, transitionDelay: `${i * 60}ms` } as object,
          ]}
        />
        <View style={[styles.tick, { left: `${middle}%` }]} />
      </View>
      <Text style={styles.number}>{value ?? '–'}</Text>
    </View>
  );
}

export function Stats({
  c,
  first,
  stats,
  measures,
  view,
  statsGenerating,
  skeletonOpacity,
  powerScore,
  percentile,
  isAdmin,
  statsEditing,
  setStatsEditing,
  setEditTarget,
}: { c: Column; first?: boolean } & Pick<
  CharacterPageModel,
  | 'stats'
  | 'measures'
  | 'view'
  | 'statsGenerating'
  | 'skeletonOpacity'
  | 'powerScore'
  | 'percentile'
  | 'isAdmin'
  | 'statsEditing'
  | 'setStatsEditing'
  | 'setEditTarget'
>) {
  const ref = useRef<View>(null);
  const seen = useInViewOnce(ref, { threshold: 0.2, rootMargin: '0px' });
  if (!measures && !statsGenerating && !isAdmin) return null;
  const best = measures ? bestOf(measures) : null;

  return (
    <Section
      title="How they measure up"
      c={c}
      first={first}
      onEdit={isAdmin ? () => setStatsEditing((v) => !v) : undefined}
      editing={statsEditing}
      editLabel="Edit power stats"
    >
      <View
        ref={ref}
        style={[styles.both, c.wide && styles.bothWide, { paddingHorizontal: c.edge }]}
      >
        {measures ? (
          <View style={c.wide ? styles.said : null}>
            {percentile ? (
              <Text style={[styles.claim, c.wide && styles.claimWide]}>
                Stronger than{' '}
                {percentile > 98 ? (
                  <Text style={styles.percent}>almost everyone</Text>
                ) : (
                  <>
                    <Text style={styles.percent}>{`${percentile}%`}</Text> of everyone
                  </>
                )}{' '}
                here
              </Text>
            ) : null}
            <Text style={styles.small}>
              {powerScore ? `Overall ${powerScore} out of 100. ` : ''}
              {best ? `Best at ${best.label.toLowerCase()}. ` : ''}
              {view.statsSource === 'ai' ? 'These numbers were estimated by AI.' : ''}
            </Text>
          </View>
        ) : null}
        <View style={styles.bars}>
          {isAdmin && statsEditing ? (
            <StatEditList
              stats={stats}
              onPick={(field, current) => setEditTarget({ field, current })}
            />
          ) : measures ? (
            <>
              {measures.map((s, i) => (
                <Bar key={s.key} stat={s} best={s === best} seen={seen} i={i} />
              ))}
              <View style={styles.key}>
                <View style={styles.keyTick} />
                <Text style={styles.small}>is the middle of everyone</Text>
              </View>
            </>
          ) : statsGenerating ? (
            <>
              <Text style={styles.small}>Working out their numbers…</Text>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <SkeletonBlock key={i} opacity={skeletonOpacity} height={ICON} borderRadius={10} />
              ))}
            </>
          ) : (
            <Text style={styles.small}>
              Nobody has rated them, so visitors do not see this section.
            </Text>
          )}
        </View>
      </View>
    </Section>
  );
}

/** On a phone, before all of them. Superman has thirty-four. */
const FIRST_GROUPS = 2;

export function Abilities({
  c,
  first,
  details,
  narrative,
  setEditTarget,
}: { c: Column; first?: boolean } & Pick<
  CharacterPageModel,
  'details' | 'narrative' | 'setEditTarget'
>) {
  const [all, setAll] = useState(false);
  const powers = details.powers ?? [];
  if (powers.length === 0) return null;
  const known = pickSignaturePowers(powers, narrative?.powerExplainers ?? []);
  const groups = groupPowers(powers);
  const shown = all || c.wide ? groups : groups.slice(0, FIRST_GROUPS);

  return (
    <Section
      title="What they can do"
      c={c}
      first={first}
      onEdit={() => setEditTarget({ field: POWERS_FIELD, current: powers.join('\n') })}
      editLabel="Edit abilities"
    >
      <View style={{ paddingHorizontal: c.edge }}>
        {known.length > 0 ? (
          <View style={[styles.known, c.wide && styles.knownWide]}>
            {known.map((p) => (
              <View key={p.name} style={c.wide ? styles.half : null}>
                <Text style={styles.power}>{p.name}</Text>
                <Text style={styles.blurb}>{p.blurb}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <View style={[styles.groups, known.length > 0 && styles.after]}>
          {shown.map((g) => (
            <View key={g.category} style={[styles.group, c.wide && styles.groupWide]}>
              <Text style={[styles.groupName, c.wide && styles.groupNameWide]}>{g.label}</Text>
              <Text style={styles.names}>{g.items.map((p) => p.name).join(', ')}</Text>
            </View>
          ))}
        </View>
        {shown.length < groups.length ? (
          <More
            role="button"
            label={`Show all ${powers.length} abilities`}
            onPress={() => setAll(true)}
          />
        ) : null}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  both: { gap: 24 },
  bothWide: { flexDirection: 'row', alignItems: 'center', gap: 80 },
  said: { flex: 1, maxWidth: 440 },
  claim: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 31,
    color: PAPER_TEXT.primary,
    textWrap: 'balance',
  } as object,
  claimWide: { fontSize: 38, lineHeight: 48 },
  percent: { color: COLORS.orange },
  small: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.muted,
  },
  bars: { flex: 1, gap: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, height: ICON },
  icon: { width: ICON, height: ICON },
  barLabel: {
    width: 82,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: PAPER_TEXT.primary,
  },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(41,60,67,0.12)',
  },
  fill: {
    height: 12,
    borderRadius: 999,
    backgroundColor: COLORS.navy,
    transitionProperty: 'width',
    transitionDuration: '800ms',
    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
  } as object,
  fillBest: { backgroundColor: COLORS.orange },
  /** Over the end of the bar and under it, so that it shows on both. */
  tick: {
    position: 'absolute',
    top: -4,
    width: 2,
    height: 20,
    marginLeft: -1,
    backgroundColor: 'rgba(41,60,67,0.5)',
    boxShadow: '0 0 0 1px rgba(245,235,220,0.75)',
  },
  number: {
    width: 40,
    textAlign: 'right',
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 28,
    color: PAPER_TEXT.primary,
  },
  key: { flexDirection: 'row', alignItems: 'center', gap: 9, marginLeft: ICON + 12 },
  keyTick: { width: 2, height: 16, backgroundColor: 'rgba(41,60,67,0.5)' },
  known: { gap: 18 },
  knownWide: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 64, rowGap: 26 },
  half: { width: '45%', flexGrow: 1 },
  power: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 18,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  blurb: {
    marginTop: 3,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  groups: { gap: 14 },
  after: {
    marginTop: 28,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(41,60,67,0.12)',
  },
  group: { gap: 2 },
  groupWide: { flexDirection: 'row', gap: 24 },
  groupName: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14.5,
    lineHeight: 22,
    color: PAPER_TEXT.muted,
  },
  groupNameWide: { width: 156, flexShrink: 0, lineHeight: 25 },
  names: {
    flex: 1,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
});
