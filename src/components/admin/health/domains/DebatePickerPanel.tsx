// Publish › Debate — choose the Arena's daily pair for a date, beside the week it
// lands in. A day nobody has chosen is filled by the server (pick_daily_debate);
// choosing one here overrides that through the admin-gated set_daily_debate RPC.
import { useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Text, TextInput } from '../../../ui/Text';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bento } from '../Bento';
import { Panel } from '../Panel';
import { SkRows } from '../skeletons';
import { ACCENT_INK, COLORS } from '../../../../constants/colors';
import { CC } from '../format';
import { LABEL } from '../../../../design/type';
import { Button, HeroPicker, HeroThumb, Loaded, toLoad } from '../ui';
import type { HeroSearchResult } from '../../../../lib/db/heroes';
import {
  getDebateSchedule,
  setDailyDebate,
  todayIso,
  type ScheduledDebate,
} from '../../../../lib/db/dailyDebate';

/** The date `n` days from today, as YYYY-MM-DD. */
const dayFromNow = (n: number) => todayIso(new Date(Date.now() + n * 86_400_000));
const tomorrowIso = () => dayFromNow(1);
const WEEK = 7;

const dayName = (iso: string) => {
  if (iso === todayIso()) return 'Today';
  if (iso === tomorrowIso()) return 'Tomorrow';
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

function DayRow({
  date,
  set,
  chosen,
  onChoose,
}: {
  date: string;
  set: ScheduledDebate | undefined;
  /** The form is pointed at this day. */
  chosen: boolean;
  onChoose: () => void;
}) {
  return (
    <View style={[s.day, chosen && s.dayChosen]}>
      <Text style={s.dayName}>{dayName(date)}</Text>
      {set ? (
        <View style={s.pair}>
          <HeroThumb uri={set.a.image} size={30} radius={8} />
          <HeroThumb uri={set.b.image} size={30} radius={8} />
          <Text style={s.pairText} numberOfLines={2}>
            {set.a.name} vs {set.b.name}
          </Text>
        </View>
      ) : (
        <Text style={[s.pair, s.auto]}>Picked automatically</Text>
      )}
      <Button
        size="sm"
        label={set ? 'Change' : 'Choose'}
        accessibilityLabel={`${set ? 'Change' : 'Choose'} the debate for ${dayName(date)}`}
        onPress={onChoose}
      />
    </View>
  );
}

export function DebatePickerPanel() {
  const narrow = useWindowDimensions().width < 760;
  const qc = useQueryClient();
  const [days] = useState(() => Array.from({ length: WEEK }, (_, n) => dayFromNow(n)));
  const scheduleQ = useQuery({
    queryKey: ['debateSchedule', days[0]],
    queryFn: () => getDebateSchedule(days[0], days[WEEK - 1]),
    staleTime: 60_000,
  });
  const setFor = (d: string) => scheduleQ.data?.find((x) => x.date === d);
  const [date, setDate] = useState(tomorrowIso());
  const [heroA, setHeroA] = useState<HeroSearchResult | null>(null);
  const [heroB, setHeroB] = useState<HeroSearchResult | null>(null);
  const [hook, setHook] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  const save = async () => {
    setMsg(null);
    if (!heroA || !heroB) {
      setMsg({ text: 'Pick both heroes.', error: true });
      return;
    }
    if (heroA.id === heroB.id) {
      setMsg({ text: 'Pick two different heroes.', error: true });
      return;
    }
    if (!date.trim()) {
      setMsg({ text: 'Pick a date.', error: true });
      return;
    }
    setSaving(true);
    const result = await setDailyDebate(date.trim(), heroA.id, heroB.id, hook.trim() || null);
    setSaving(false);
    if (result.ok) {
      setMsg({ text: `Set ${heroA.name} vs ${heroB.name} for ${date.trim()}.`, error: false });
      setHeroA(null);
      setHeroB(null);
      setHook('');
      setDate(tomorrowIso());
      void qc.invalidateQueries({ queryKey: ['debateSchedule'] });
    } else {
      setMsg({ text: result.error, error: true });
    }
  };

  const replacing = setFor(date.trim());

  return (
    <Bento.Row narrow={narrow} align="start">
      <Panel
        title="Choose a debate"
        hint="The Arena’s featured pair for one day, instead of the automatic pick"
        style={s.panel}
      >
        <View style={s.field}>
          <Text style={s.fieldLabel}>Date</Text>
          <TextInput
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={CC.muted}
            style={s.input as object}
          />
        </View>
        <View style={s.formGrid}>
          <HeroPicker label="Hero A" picked={heroA} onPick={setHeroA} />
          <HeroPicker label="Hero B" picked={heroB} onPick={setHeroB} />
        </View>
        <View style={s.field}>
          <Text style={s.fieldLabel}>Hook line (optional)</Text>
          <TextInput
            value={hook}
            onChangeText={setHook}
            placeholder="A rivalry decades in the making."
            placeholderTextColor={CC.muted}
            style={s.input as object}
          />
        </View>
        {msg ? <Text style={[s.msg, msg.error && s.msgError] as object}>{msg.text}</Text> : null}
        {replacing && !msg ? (
          <Text style={s.replacing}>
            This replaces {replacing.a.name} vs {replacing.b.name}.
          </Text>
        ) : null}
        <Button
          tone="primary"
          label={saving ? 'Saving…' : 'Set debate'}
          loading={saving}
          onPress={save}
          style={s.save}
        />
      </Panel>
      <Panel title="The next 7 days" hint="What the Arena will show" style={s.panel}>
        <Loaded load={toLoad(scheduleQ)} what="the next debates" skeleton={<SkRows n={WEEK} />}>
          {() =>
            days.map((d) => (
              <DayRow
                key={d}
                date={d}
                set={setFor(d)}
                chosen={d === date.trim()}
                onChoose={() => {
                  setDate(d);
                  setMsg(null);
                }}
              />
            ))
          }
        </Loaded>
      </Panel>
    </Bento.Row>
  );
}

const s = StyleSheet.create({
  formGrid: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginVertical: 14 },
  field: { gap: 5 },
  fieldLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: CC.muted,
  },
  input: {
    backgroundColor: '#f5efe3',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(41,60,67,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: COLORS.black,
  } as object,
  msg: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: ACCENT_INK.green, marginTop: 10 },
  msgError: { color: COLORS.red } as object,
  replacing: { ...LABEL.regular, color: CC.muted, marginTop: 12 },
  save: { alignSelf: 'flex-start', marginTop: 16 },
  panel: { flex: 1 },
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginHorizontal: -10,
    borderRadius: 12,
  },
  dayChosen: { backgroundColor: 'rgba(231,115,51,0.1)' },
  dayName: { width: 86, ...LABEL.md, color: COLORS.navy },
  pair: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  pairText: { flex: 1, minWidth: 0, ...LABEL.md, color: COLORS.black },
  auto: { ...LABEL.regular, color: CC.muted },
});
