import { View, StyleSheet } from 'react-native';
import { GettingStartedCard } from '../../ui/GettingStartedCard';
import { SectionShell } from '../../profile/SectionShell';
import { ContributionsList } from '../../profile/ContributionsList';
import { MyTakes } from '../../profile/MyTakes';
import { DesktopAccountCards } from './AccountCards';
import { DesktopBadges } from './BadgeWall';
import { DesktopCollection } from './Collection';
import { DesktopIdentity } from './DesktopIdentity';
import { DesktopUniverse } from './YourUniverse';
import type { ProfilePageModel } from './types';

// Everything below the desktop cover: the sticky sidebar and the main column.
export function DesktopColumns(props: ProfilePageModel) {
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
    <View style={styles.contentRow as object}>
      {/* ── Sidebar ── */}
      <View style={styles.sidebar as object}>
        <DesktopIdentity {...props} />
        <DesktopAccountCards {...props} />
      </View>

      {/* ── Main: Your Universe, Collection, Badges, Contributions, Takes ── */}
      <View style={styles.main}>
        {gettingStartedReady && <GettingStartedCard steps={gettingStartedSteps} />}

        {showTaste && <DesktopUniverse {...props} />}

        <DesktopCollection {...props} />

        <DesktopBadges {...props} />

        {contributions.length > 0 && (
          <SectionShell title="Contributions" count={String(contributions.length)}>
            <ContributionsList contributions={contributions} />
          </SectionShell>
        )}

        {(takes.length > 0 || (battle?.total ?? 0) > 0) && (
          <SectionShell title="My takes">
            <MyTakes battle={battle} takes={takes} onDelete={handleDeleteTake} />
          </SectionShell>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contentRow: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'flex-start',
    paddingBottom: 60,
  } as object,
  // Sidebar
  sidebar: {
    width: 280,
    flexShrink: 0,
    marginTop: -60,
    zIndex: 10,
    // Pin identity + stats in view while the long right column scrolls. Clears
    // the fixed nav header at the top.
    position: 'sticky',
    top: 88,
    alignSelf: 'flex-start',
  } as object,
  // Main panel
  main: {
    flex: 1,
    paddingTop: 8,
  },
});
