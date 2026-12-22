// Command-center placeholders for the pages that arrive in one request (Traffic,
// Visitors, Community, Errors, Sources). Each mirrors its page's rows and panels, so the
// content lands in place. Pages fed by several requests don't have one: their
// real panels draw at once and each shows a kit placeholder of its own.
import { StyleSheet, View } from 'react-native';
import { Bento } from '../Bento';
import { DENSITY } from '../format';
import { SkPanel, SkTiles, SkBars, SkBarList, SkRows } from './kit';

export { SkPanel, SkTiles, SkBars, SkBarList, SkRows, SkLine } from './kit';

// ── Sources ─────────────────────────────────────────────────────────────────────
export function SourcesSkeleton({ narrow }: { narrow: boolean }) {
  return (
    <Bento>
      <Bento.Row narrow={narrow}>
        <SkPanel style={s.flex1}>
          <SkBarList n={5} />
        </SkPanel>
        <SkPanel style={s.flex1}>
          <SkBarList n={5} />
        </SkPanel>
      </Bento.Row>
      <Bento.Row narrow={narrow}>
        <SkPanel style={s.flex1}>
          <SkBarList n={6} />
        </SkPanel>
        <SkPanel style={s.flex1}>
          <SkBarList n={6} />
        </SkPanel>
      </Bento.Row>
    </Bento>
  );
}

// ── Community ────────────────────────────────────────────────────────────────────
export function CommunitySkeleton({ narrow }: { narrow: boolean }) {
  return (
    <Bento>
      <Bento.Row narrow={narrow}>
        <SkPanel style={s.flex15}>
          <SkTiles n={6} />
        </SkPanel>
        <SkPanel style={s.flex1}>
          <SkRows n={4} thumb />
        </SkPanel>
      </Bento.Row>
      {/* Members roster */}
      <SkPanel>
        <SkRows n={5} thumb />
      </SkPanel>
      {/* Hero leaderboards — three compact columns */}
      <Bento.Row narrow={narrow}>
        <SkPanel style={s.flex1}>
          <SkRows n={5} thumb />
        </SkPanel>
        <SkPanel style={s.flex1}>
          <SkRows n={5} thumb />
        </SkPanel>
        <SkPanel style={s.flex1}>
          <SkRows n={5} thumb />
        </SkPanel>
      </Bento.Row>
      {/* Contributors + activity */}
      <Bento.Row narrow={narrow}>
        <SkPanel style={s.flex1}>
          <SkRows n={4} thumb />
        </SkPanel>
        <SkPanel style={s.flex15}>
          <SkRows n={6} thumb />
        </SkPanel>
      </Bento.Row>
    </Bento>
  );
}

// ── Traffic ──────────────────────────────────────────────────────────────────────
export function TrafficSkeleton({ narrow }: { narrow: boolean }) {
  return (
    <Bento>
      {/* Headline KPI band */}
      <SkTiles n={4} />
      {/* Trend chart */}
      <SkPanel>
        <SkBars n={narrow ? 16 : 24} height={narrow ? 150 : 180} />
      </SkPanel>
      {/* Top heroes + live */}
      <Bento.Row narrow={narrow}>
        <SkPanel style={s.flex15}>
          <SkRows n={6} thumb />
        </SkPanel>
        <SkPanel style={s.flex1}>
          <SkRows n={6} thumb={false} />
        </SkPanel>
      </Bento.Row>
      {/* Breakdowns */}
      <Bento.Row narrow={narrow}>
        <SkPanel style={s.flex1}>
          <SkBarList n={5} />
        </SkPanel>
        <SkPanel style={s.flex1}>
          <SkBarList n={5} />
        </SkPanel>
        <SkPanel style={s.flex1}>
          <SkBarList n={4} />
        </SkPanel>
      </Bento.Row>
    </Bento>
  );
}

// ── Visitors ─────────────────────────────────────────────────────────────────────
export function VisitorsSkeleton({ narrow }: { narrow: boolean }) {
  return (
    <Bento>
      <SkPanel>
        <SkTiles n={6} />
      </SkPanel>
      <Bento.Row narrow={narrow} align="start">
        <SkPanel style={s.flex16}>
          <SkRows n={9} thumb />
        </SkPanel>
        <View style={s.side}>
          <SkPanel>
            <SkBarList n={4} />
          </SkPanel>
          <SkPanel>
            <SkBarList n={4} />
          </SkPanel>
        </View>
      </Bento.Row>
    </Bento>
  );
}

// ── Errors ───────────────────────────────────────────────────────────────────────
export function ErrorsSkeleton({ narrow }: { narrow: boolean }) {
  return (
    <Bento>
      <Bento.Row narrow={narrow}>
        <SkPanel style={s.flex1}>
          <SkTiles n={4} />
        </SkPanel>
      </Bento.Row>
      <SkPanel>
        <SkRows n={5} thumb={false} />
      </SkPanel>
      <SkPanel>
        <SkRows n={6} thumb={false} />
      </SkPanel>
    </Bento>
  );
}

// Reports / Review / Campaigns render their real Panel + title/pills immediately and
// only defer the list body, so they skeleton at the row level with <SkRows> in place
// rather than replacing the whole panel — see those domain files.

const s = StyleSheet.create({
  flex1: { flex: 1 },
  flex15: { flex: 1.5 },
  flex16: { flex: 1.6 },
  side: { flex: 1, gap: DENSITY.gap },
});
