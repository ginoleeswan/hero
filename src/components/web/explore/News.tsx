// What has happened. The biggest of it has its picture right across, what it is about, and
// everybody in it to go to. The rest are a line each.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import type { Story } from '../../../lib/home/stories';
import { playTrailer, TrailerPlayer } from '../../film/FilmTrailer';
import { over } from '../../film/Sections';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { More, Section, type Column } from '../character/parts';
import { PeopleRail } from './People';

const THUMB = { w: 128, h: 80 };
const CAST = { wide: 7, narrow: 8 };

export function News({
  stories,
  c,
  onStory,
  onMeet,
  onEvents,
}: {
  stories: Story[];
  c: Column;
  onStory: (story: Story) => void;
  onMeet: (id: string, name: string) => void;
  onEvents: () => void;
}) {
  const [playing, setPlaying] = useState<string | null>(null);
  const [lead, ...rest] = stories;
  if (!lead) return null;
  const w = c.wide ? Math.round(c.column * 0.6) : c.column;
  const h = Math.round(w * (c.wide ? 0.54 : 0.6));
  const cast = lead.cast.slice(0, CAST[c.wide ? 'wide' : 'narrow']);
  const who =
    cast.length > 2 ? (
      <View style={[styles.cast, c.wide && styles.castWide]}>
        <Text style={[styles.who, { paddingHorizontal: c.edge }]}>Who’s in {lead.title}</Text>
        <PeopleRail people={cast} c={c} onMeet={onMeet} />
      </View>
    ) : null;
  return (
    <Section title="What’s new" c={c}>
      <View style={[styles.both, c.wide && styles.bothWide, { paddingHorizontal: c.edge }]}>
        <View style={{ width: w }}>
          <Pressable
            role="link"
            accessibilityLabel={`${lead.title}. ${lead.kicker}`}
            onPress={() => onStory(lead)}
            style={over}
          >
            <View style={[styles.picture, { width: w, height: h }]}>
              {lead.picture ? (
                <Image
                  source={{ uri: lead.picture }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  accessible={false}
                />
              ) : null}
            </View>
            <Text style={[styles.kicker, styles.under]}>{lead.kicker}</Text>
            <Text role="heading" aria-level={3} style={[styles.lead, c.wide && styles.leadWide]}>
              {lead.title}
            </Text>
          </Pressable>
          {lead.more ? (
            <Text style={styles.more} numberOfLines={3}>
              {lead.more}
            </Text>
          ) : null}
          <View style={styles.calls}>
            {lead.trailer ? (
              <CallButton
                solid
                tight={!c.wide}
                role="button"
                icon="play"
                label={lead.kicker.includes('teaser') ? 'Watch the teaser' : 'Watch the trailer'}
                onPress={() => playTrailer(lead.trailer!, () => setPlaying(lead.trailer))}
              />
            ) : null}
            <CallButton
              quiet
              paper
              tight={!c.wide}
              label={lead.kind === 'event' ? 'See the event' : 'About the film'}
              onPress={() => onStory(lead)}
            />
          </View>
        </View>
        {c.wide ? null : <View style={{ marginHorizontal: -c.edge }}>{who}</View>}
        <View style={c.wide ? styles.list : null}>
          {rest.map((s) => (
            <Pressable
              key={s.key}
              role="link"
              accessibilityLabel={`${s.title}. ${s.kicker}`}
              onPress={() => onStory(s)}
              style={(state) => [styles.row, ...over(state)]}
            >
              <View style={styles.thumb}>
                {s.picture ? (
                  <Image
                    source={{ uri: s.picture.replace('/w1280/', '/w300/') }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    accessible={false}
                  />
                ) : null}
              </View>
              <View style={styles.words}>
                <Text style={styles.title} numberOfLines={2}>
                  {s.title}
                </Text>
                <Text style={styles.kicker}>{s.kicker}</Text>
              </View>
            </Pressable>
          ))}
          <View style={styles.all}>
            <More label="Every event" onPress={onEvents} />
          </View>
        </View>
      </View>
      {c.wide ? who : null}
      {playing ? (
        <TrailerPlayer trailerKey={playing} open onClose={() => setPlaying(null)} />
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  both: { gap: 30 },
  bothWide: { flexDirection: 'row', gap: 48 },
  picture: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.13)',
  },
  under: { marginTop: 14 },
  kicker: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, lineHeight: 19, color: PAPER_TEXT.muted },
  lead: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 37,
    color: PAPER_TEXT.primary,
  },
  leadWide: { fontSize: 46, lineHeight: 57 },
  more: {
    marginTop: 6,
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
  },
  calls: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  list: { flex: 1, justifyContent: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 10 },
  thumb: {
    width: THUMB.w,
    height: THUMB.h,
    borderRadius: 12,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.13)',
  },
  words: { flex: 1, gap: 2 },
  title: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 23, color: PAPER_TEXT.primary },
  all: { alignSelf: 'flex-start', marginTop: 6 },
  cast: { gap: 14 },
  castWide: { marginTop: 34 },
  who: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 21, color: ORANGE_INK },
});
