// One family. This file has what is in the address and what is said to a search engine; the page
// is src/components/web/house/HousePage. See docs/architecture/family-trees-and-houses.md.
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Text } from '../../src/components/ui/Text';
import { COLORS, SURFACE } from '../../src/constants/colors';
import { useHouse } from '../../src/hooks/useHouse';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { useStageArea } from '../../src/hooks/useStageArea';
import { HousePage } from '../../src/components/web/house/HousePage';
import { HousePageSkeleton } from '../../src/components/web/house/HousePageSkeleton';
import { SeoHead } from '../../src/components/web/SeoHead';

export default function HouseScreen() {
  const { slug, focus, with: withId } = useLocalSearchParams<{ slug: string; focus?: string; with?: string }>(); // prettier-ignore
  const area = useStageArea();
  // A Safari tab has one colour for the top of the screen and the bottom of it, and it is ink.
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const data = useHouse(slug, focus || null, withId || null);
  const { house, chrome, isLoading, error, retry } = data;

  // Only the address, and not where the router thinks it is: nothing on the page is to start
  // again because somebody has been pressed.
  const onAsk = useCallback(
    (who: string | null, other: string | null) => {
      const asked = new URLSearchParams();
      if (who) asked.set('focus', who);
      if (other) asked.set('with', other);
      const said = asked.toString();
      window.history.replaceState(window.history.state, '', `/house/${slug}${said ? `?${said}` : ''}`); // prettier-ignore
    },
    [slug],
  );

  if (isLoading) return <HousePageSkeleton chrome={chrome} area={area} />;
  // Not having been able to ask is not the same as there not being one.
  if (error || !house) {
    return (
      <View style={styles.none}>
        <Text style={styles.title}>{error ? 'Couldn’t load this family' : 'No such family'}</Text>
        <Text style={styles.line}>
          {error ? 'Check your connection and try again.' : 'There is nobody here by that name.'}
        </Text>
        {error ? (
          <Pressable onPress={retry} role="button" style={styles.retry}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  return (
    <>
      <SeoHead
        title={`${house.name} family tree | Mythique`}
        description={`Everybody in ${house.name}, and how they are related.`}
        path={`/house/${house.slug}`}
      />
      <HousePage
        key={house.slug}
        data={{ ...data, house }}
        area={area}
        asked={focus || null}
        withId={withId || null}
        onAsk={onAsk}
      />
    </>
  );
}

const styles = StyleSheet.create({
  none: {
    minHeight: '100lvh',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 40,
    backgroundColor: COLORS.beige,
  } as object,
  title: { fontFamily: 'Flame-Regular', fontSize: 30, lineHeight: 38, color: COLORS.black },
  line: { fontFamily: 'FlameSans-Regular', fontSize: 16, lineHeight: 24, color: COLORS.navy },
  retry: {
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: COLORS.orange,
  },
  retryText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.deepNavy },
});
