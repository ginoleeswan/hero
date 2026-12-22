// Command-center domain: schedule & manage Explore's editorial campaigns
// (premieres, events, launches). List + create/edit form + delete, all through
// the is_admin-gated RPCs. Web-only, like the rest of the command center.
import { useRef, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Text, TextInput } from '../../../ui/Text';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmSheet, type ConfirmRequest } from '../../../ui/ConfirmSheet';
import { Bento } from '../Bento';
import { Panel } from '../Panel';
import { Button, EmptyState, Loaded, PillGroup, toLoad } from '../ui';
import { SkRows } from '../skeletons';
import { COLORS } from '../../../../constants/colors';
import { CC } from '../format';
import {
  listCampaigns,
  upsertCampaign,
  deleteCampaign,
  campaignStatus,
  type Campaign,
  type CampaignInput,
  type CampaignStatus,
} from '../../../../lib/db/campaigns';

type TargetType = 'franchise' | 'title' | 'heroes';

interface FormState {
  id: string | null;
  label: string;
  headline: string;
  blurb: string;
  accent: string;
  priority: string;
  startsAt: string;
  endsAt: string;
  targetType: TargetType;
  targetValue: string;
}

const EMPTY: FormState = {
  id: null,
  label: '',
  headline: '',
  blurb: '',
  accent: '#E77333',
  priority: '0',
  startsAt: '',
  endsAt: '',
  targetType: 'franchise',
  targetValue: '',
};

const STATUS_COLOR: Record<CampaignStatus, string> = {
  live: COLORS.green,
  scheduled: COLORS.gold,
  ended: COLORS.grey,
};

const TARGETS: { label: string; value: TargetType }[] = [
  { label: 'Franchise', value: 'franchise' },
  { label: 'Film or show', value: 'title' },
  { label: 'Heroes', value: 'heroes' },
];

const TARGET_HINT: Record<TargetType, string> = {
  franchise: 'Franchise name, e.g. "The Boys"',
  title: 'Title id, e.g. "tmdb:454639"',
  heroes: 'Comma-separated hero ids, e.g. "cv-16423, 69"',
};

export function CampaignsDomain() {
  const qc = useQueryClient();
  const campaignsQ = useQuery({ queryKey: ['campaigns'], queryFn: listCampaigns });
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [asking, setAsking] = useState<ConfirmRequest | null>(null);
  const formRef = useRef<View>(null);
  const narrow = useWindowDimensions().width < 760;

  const set =
    <K extends keyof FormState>(k: K) =>
    (v: FormState[K]) =>
      setForm((f) => ({ ...f, [k]: v }));

  const editRow = (c: Campaign) => {
    const tt: TargetType = c.hero_ids?.length ? 'heroes' : c.title_id ? 'title' : 'franchise';
    setForm({
      id: c.id,
      label: c.label,
      headline: c.headline,
      blurb: c.blurb ?? '',
      accent: c.accent ?? '#E77333',
      priority: String(c.priority),
      startsAt: c.starts_at ? c.starts_at.slice(0, 10) : '',
      endsAt: c.ends_at.slice(0, 10),
      targetType: tt,
      targetValue:
        tt === 'heroes'
          ? (c.hero_ids ?? []).join(', ')
          : tt === 'title'
            ? (c.title_id ?? '')
            : (c.franchise ?? ''),
    });
    setErr(null);
    // On a phone the form is above the list, usually out of sight.
    (formRef.current as unknown as HTMLElement | null)?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  };

  const save = async () => {
    setErr(null);
    if (!form.label.trim() || !form.headline.trim() || !form.endsAt.trim()) {
      setErr('Label, headline and end date are required.');
      return;
    }
    setSaving(true);
    try {
      const v = form.targetValue.trim();
      const input: CampaignInput = {
        id: form.id,
        label: form.label.trim(),
        headline: form.headline.trim(),
        blurb: form.blurb.trim() || null,
        accent: form.accent.trim() || null,
        priority: Number(form.priority) || 0,
        starts_at: form.startsAt ? new Date(form.startsAt).toISOString() : undefined,
        ends_at: new Date(`${form.endsAt}T23:59:59`).toISOString(),
        franchise: form.targetType === 'franchise' ? v || null : null,
        title_id: form.targetType === 'title' ? v || null : null,
        hero_ids:
          form.targetType === 'heroes'
            ? v
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : null,
      };
      await upsertCampaign(input);
      setForm(EMPTY);
      qc.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setErr(null);
    try {
      await deleteCampaign(id);
      if (form.id === id) setForm(EMPTY);
      qc.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const live = campaignsQ.data?.filter((c) => campaignStatus(c) === 'live').length ?? 0;

  return (
    <Bento.Row narrow={narrow} align="start">
      <View ref={formRef} style={s.col}>
        <Panel
          title={form.id ? 'Edit campaign' : 'New campaign'}
          hint="Schedule an editorial moment — it surfaces at the top of Explore while live."
        >
          <View style={s.formGrid}>
            <Field
              inRow
              label="Label (eyebrow)"
              value={form.label}
              onChange={set('label')}
              placeholder="In Theaters Now"
            />
            <Field
              inRow
              label="Headline"
              value={form.headline}
              onChange={set('headline')}
              placeholder="Masters of the Universe"
            />
          </View>
          <Field
            label="Blurb (optional)"
            value={form.blurb}
            onChange={set('blurb')}
            placeholder="One-line description"
          />
          <View style={s.formGrid}>
            <Field
              inRow
              label="Accent (hex)"
              value={form.accent}
              onChange={set('accent')}
              placeholder="#E77333"
            />
            <Field
              inRow
              label="Priority"
              value={form.priority}
              onChange={set('priority')}
              placeholder="0"
            />
          </View>
          <View style={s.formGrid}>
            <Field
              inRow
              label="Start date (optional)"
              value={form.startsAt}
              onChange={set('startsAt')}
              placeholder="YYYY-MM-DD"
            />
            <Field
              inRow
              label="End date"
              value={form.endsAt}
              onChange={set('endsAt')}
              placeholder="YYYY-MM-DD"
            />
          </View>

          <View style={s.target}>
            <Text style={s.fieldLabel}>What it points at</Text>
            <PillGroup
              label="What it points at"
              options={TARGETS}
              value={form.targetType}
              onChange={(t) => setForm((f) => ({ ...f, targetType: t }))}
            />
          </View>
          <Field
            label={TARGETS.find((t) => t.value === form.targetType)?.label ?? ''}
            value={form.targetValue}
            onChange={set('targetValue')}
            placeholder={TARGET_HINT[form.targetType]}
          />

          {!!err && <Text style={s.err}>{err}</Text>}

          <View style={s.actions}>
            <Button
              tone="primary"
              label={saving ? 'Saving…' : form.id ? 'Update campaign' : 'Create campaign'}
              loading={saving}
              onPress={save}
            />
            {form.id ? <Button label="Cancel edit" onPress={() => setForm(EMPTY)} /> : null}
          </View>
        </Panel>
      </View>

      <Panel
        title="Campaigns"
        hint={campaignsQ.data ? `${campaignsQ.data.length} in all · ${live} live now` : undefined}
        style={s.col}
      >
        <Loaded
          load={toLoad(campaignsQ)}
          what="the campaigns"
          skeleton={<SkRows n={4} thumb={false} />}
        >
          {(campaigns) =>
            campaigns.length === 0 ? (
              <EmptyState text="No campaigns yet — create your first one with the form." />
            ) : (
              <View>
                {campaigns.map((c) => {
                  const status = campaignStatus(c);
                  const target = c.hero_ids?.length
                    ? `${c.hero_ids.length} heroes`
                    : c.title_id
                      ? `title ${c.title_id}`
                      : c.franchise
                        ? c.franchise
                        : '—';
                  return (
                    <View key={c.id} style={s.row}>
                      <View style={[s.statusDot, { backgroundColor: STATUS_COLOR[status] }]} />
                      <View style={s.rowMain}>
                        <Text style={s.rowTitle} numberOfLines={1}>
                          {c.headline}
                          <Text style={s.rowMeta}>{`   ·   ${c.label}`}</Text>
                        </Text>
                        <Text style={s.rowSub} numberOfLines={1}>
                          {`${status.toUpperCase()} · P${c.priority} · ${target} · ends ${c.ends_at.slice(0, 10)}`}
                        </Text>
                      </View>
                      <Button
                        size="sm"
                        label="Edit"
                        accessibilityLabel={`Edit ${c.headline}`}
                        onPress={() => editRow(c)}
                      />
                      <Button
                        size="sm"
                        icon="trash-outline"
                        label="Delete"
                        accessibilityLabel={`Delete ${c.headline}`}
                        onPress={() =>
                          setAsking({
                            title: 'Delete this campaign?',
                            message: `“${c.headline}” will be removed for good. If it is live, it leaves Explore straight away.`,
                            confirmLabel: 'Delete',
                            onConfirm: () => void remove(c.id),
                          })
                        }
                      />
                    </View>
                  );
                })}
              </View>
            )
          }
        </Loaded>
      </Panel>
      <ConfirmSheet request={asking} onClose={() => setAsking(null)} />
    </Bento.Row>
  );
}

function Field({
  inRow,
  label,
  value,
  onChange,
  placeholder,
}: {
  /** Shares its line with another field. */
  inRow?: boolean;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={inRow ? s.fieldInRow : s.field}>
      {!!label && <Text style={s.fieldLabel}>{label}</Text>}
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={CC.muted}
        accessibilityLabel={label}
        style={s.input as object}
      />
    </View>
  );
}

const s = StyleSheet.create({
  col: { flex: 1, minWidth: 0 },
  field: { gap: 5, marginBottom: 14 },
  // Side by side until there is no longer 180pt for each.
  fieldInRow: { flexGrow: 1, flexShrink: 1, flexBasis: 180, gap: 5, marginBottom: 14 },
  target: { gap: 8, marginBottom: 14, alignItems: 'flex-start' },
  rowMain: { flex: 1, minWidth: 0 },
  formGrid: { flexDirection: 'row', columnGap: 12, flexWrap: 'wrap' },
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
  err: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: COLORS.red, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(41,60,67,0.06)',
  },
  statusDot: { width: 9, height: 9, borderRadius: 5 },
  rowTitle: { fontFamily: 'Flame-Regular', fontSize: 15, color: COLORS.black },
  rowMeta: { fontFamily: 'Nunito_700Bold', fontSize: 11, color: CC.muted },
  rowSub: { fontFamily: 'Nunito_400Regular', fontSize: 11, color: CC.muted, marginTop: 1 },
});
