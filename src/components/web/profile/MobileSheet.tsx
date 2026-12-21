import { View, StyleSheet } from 'react-native';
import { GettingStartedCard } from '../../ui/GettingStartedCard';
import { SectionShell } from '../../profile/SectionShell';
import { ContributionsList } from '../../profile/ContributionsList';
import { MyTakes } from '../../profile/MyTakes';
import { MobileAccountCards } from './AccountCards';
import { MobileBadges } from './BadgeWall';
import { MobileCollection } from './Collection';
import { MobileIdentity } from './MobileIdentity';
import { MobileUniverse } from './YourUniverse';
import { pageStyles } from './pageStyles';
import type { ProfilePageModel } from './types';

// Everything below the mobile cover, in scroll order.
export function MobileSheet(props: ProfilePageModel) {
  const {
    gettingStartedReady,
    gettingStartedSteps,
    showTaste,
    contributions,
    takes,
    battle,
    handleDeleteTake,
  } = props;
  return (
    <>
      <MobileIdentity {...props} />

      <View style={styles.hairline} />

      {gettingStartedReady && <GettingStartedCard steps={gettingStartedSteps} />}

      {/* ── Your Universe ── */}
      {showTaste && <MobileUniverse {...props} />}

      {/* ── Collection (anchor) ── */}
      <MobileCollection {...props} />

      {/* ── Badges ── */}
      <MobileBadges {...props} />

      {/* ── Contributions ── */}
      {contributions.length > 0 && (
        <SectionShell
          title="Contributions"
          count={String(contributions.length)}
          style={pageStyles.shellGutter}
        >
          <ContributionsList contributions={contributions} />
        </SectionShell>
      )}

      {/* ── My takes + debate record ── */}
      {(takes.length > 0 || (battle?.total ?? 0) > 0) && (
        <SectionShell title="My takes" style={pageStyles.shellGutter}>
          <MyTakes battle={battle} takes={takes} onDelete={handleDeleteTake} />
        </SectionShell>
      )}

      <MobileAccountCards {...props} />
    </>
  );
}

const styles = StyleSheet.create({
  hairline: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e8ddd0',
    marginHorizontal: 16,
    marginBottom: 20,
  },
});
