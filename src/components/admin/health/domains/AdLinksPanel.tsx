// Ad Links — the copy-paste answer to "which link do I put behind this ad?".
// Lives in the Acquisition sub-tab so the link you tag and the results it
// produces sit on the same screen. Builds every link through
// src/lib/marketing/adLinks (the single home of the UTM convention).
import { useState } from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Text, TextInput } from '../../../ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../../constants/colors';
import { CC } from '../format';
import { Panel } from '../Panel';
import { HeroPicker, PillGroup } from '../ui';
import type { HeroSearchResult } from '../../../../lib/db/heroes/types';
import {
  buildAdLink,
  battlePath,
  bioLink,
  slugifyCampaign,
  type AdSource,
  type AdMedium,
} from '../../../../lib/marketing/adLinks';

const SOURCES = [
  { label: 'TikTok', value: 'tiktok' },
  { label: 'Instagram', value: 'instagram' },
  { label: 'Reddit', value: 'reddit' },
  { label: 'X', value: 'x' },
] as const;
const MEDIUMS = [
  { label: 'Paid (promote/ads)', value: 'paid' },
  { label: 'Organic post', value: 'social' },
] as const;
const DESTS = [
  { label: 'Battle page', value: 'battle' },
  { label: 'Homepage', value: 'home' },
] as const;

function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => false,
      );
    }
  } catch {
    // fall through
  }
  return Promise.resolve(false);
}

// Link display + copy button, used for the built link and the bio link.
function LinkRow({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <View style={s.linkRow}>
      <Text style={s.linkText} selectable>
        {url}
      </Text>
      <Pressable
        style={[s.copyBtn, copied && s.copyBtnDone]}
        onPress={() => {
          void copyToClipboard(url).then((ok) => {
            setCopied(ok);
            if (ok) setTimeout(() => setCopied(false), 1600);
          });
        }}
      >
        <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color="#fff" />
        <Text style={s.copyText}>{copied ? 'Copied' : 'Copy'}</Text>
      </Pressable>
    </View>
  );
}

export function AdLinksPanel() {
  const [source, setSource] = useState<AdSource>('tiktok');
  const [medium, setMedium] = useState<AdMedium>('paid');
  const [dest, setDest] = useState<'battle' | 'home'>('battle');
  const [campaign, setCampaign] = useState('');
  const [heroA, setHeroA] = useState<HeroSearchResult | null>(null);
  const [heroB, setHeroB] = useState<HeroSearchResult | null>(null);

  const narrow = useWindowDimensions().width < 760;
  const needsHeroes = dest === 'battle' && (!heroA || !heroB);
  const path = dest === 'battle' && heroA && heroB ? battlePath(heroA.id, heroB.id) : '/';
  const link = buildAdLink({ source, medium, campaign: campaign || 'untitled', path });

  return (
    <Panel title="Ad links" hint="The link to paste into a promote or a post" style={s.panel}>
      <View style={s.rows}>
        <View style={s.pillRow}>
          <PillGroup options={[...SOURCES]} value={source} onChange={setSource} />
          <PillGroup options={[...MEDIUMS]} value={medium} onChange={setMedium} />
        </View>
        <View style={s.pillRow}>
          <PillGroup options={[...DESTS]} value={dest} onChange={setDest} />
          <TextInput
            value={campaign}
            onChangeText={setCampaign}
            placeholder="campaign name — e.g. aquaman v2"
            placeholderTextColor="rgba(41,60,67,0.35)"
            style={[s.input, s.campaignInput]}
          />
        </View>
        {dest === 'battle' ? (
          <View style={[s.heroRow, narrow && s.heroRowNarrow]}>
            <HeroPicker placeholder="First fighter…" picked={heroA} onPick={setHeroA} />
            {narrow ? null : <Text style={s.vs}>vs</Text>}
            <HeroPicker placeholder="Second fighter…" picked={heroB} onPick={setHeroB} />
          </View>
        ) : null}
        {needsHeroes ? (
          <Text style={s.note}>Pick both fighters to build the battle link.</Text>
        ) : (
          <LinkRow url={link} />
        )}
        {campaign.trim() && slugifyCampaign(campaign) !== campaign.trim() ? (
          <Text style={s.note}>
            Campaign will appear in Acquisition as “{slugifyCampaign(campaign) || 'untitled'}”.
          </Text>
        ) : null}
        <View style={s.divider} />
        <Text style={s.bioLabel}>Bio / profile link ({source}) — evergreen, set once:</Text>
        <LinkRow url={bioLink(source)} />
      </View>
    </Panel>
  );
}

const s = StyleSheet.create({
  panel: { flex: 1.3 },
  rows: { gap: 10 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  input: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: COLORS.black,
    backgroundColor: '#efe6d6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 180,
  },
  campaignInput: { flex: 1 },
  heroRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  heroRowNarrow: { flexDirection: 'column', alignItems: 'stretch' },
  vs: { fontFamily: 'Flame-Regular', fontSize: 13, color: COLORS.navy, marginTop: 9 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // minWidth 0 + break-all: without them, web flexbox sizes the flex child to
  // the UNBREAKABLE URL's min-content width (min-width:auto), shoving the Copy
  // button ~50px off-screen at 390px. The URL may break anywhere — it's a link,
  // not prose.
  linkText: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: COLORS.navy,
    backgroundColor: 'rgba(41,60,67,0.06)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    wordBreak: 'break-all',
  } as object,
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.orange,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  copyBtnDone: { backgroundColor: COLORS.green },
  copyText: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: '#fff' },
  note: { fontFamily: 'Nunito_400Regular', fontSize: 11.5, color: CC.muted },
  divider: { height: 1, backgroundColor: 'rgba(41,60,67,0.08)', marginVertical: 2 },
  bioLabel: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: CC.muted },
});
