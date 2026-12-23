// Somebody's page, in the order people want it: who they are, everybody in their life, whether
// they would win, what they can do, what they have been in, and then everything else. The big
// moments are on the dark, and what there is to read and look through is on the beige.
import { useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { StyleSheet, View } from 'react-native';
import { SURFACE } from '../../../constants/colors';
import { circleOf } from '../../../lib/character/circle';
import { stands } from '../../../lib/debate/stands';
import { INK } from '../../landing/light';
import { PaperSheet } from '../../ui/PaperSheet';
import { PageEndCap } from '../PageEndCap';
import { Circle } from './Circle';
import { Beginning, Gallery, hasBeginning, hasMoreToTell, OutNow } from './Comics';
import { ContributeFooter } from './ContributeFooter';
import { Elsewhere, Facts } from './Facts';
import { Family } from './Family';
import { OnScreen } from './OnScreen';
import { Opening } from './Opening';
import { columnOf } from './parts';
import { People, Teams } from './People';
import { Abilities } from './Abilities';
import { Stats } from './Powers';
import { Story } from './Story';
import type { CharacterPageModel, ReportTarget } from './types';

export function CharacterPage({
  page,
  area,
  setReportCtx,
}: {
  page: CharacterPageModel;
  area: { width: number; height: number };
  setReportCtx: Dispatch<SetStateAction<ReportTarget | null>>;
}) {
  const [contributing, setContributing] = useState(false);
  const { id, stats, enemyNames, allyNames, teammateNames, relatedHeroMap } = page;
  const { publisher, alignment } = stats.biography;
  const c = columnOf(area.width);
  const groups = useMemo(
    () =>
      circleOf(
        { publisher, alignment },
        { enemy: enemyNames, ally: allyNames, teammate: teammateNames },
        relatedHeroMap,
      ),
    [publisher, alignment, enemyNames, allyNames, teammateNames, relatedHeroMap],
  );
  const staged = groups.length > 0 && stands(id);
  const [kin, team] = [page.family.length > 0, page.affiliations.length > 0];
  const played = page.portrayals;
  const onScreen =
    !!page.titles?.length || !!played?.performers.length || !!played?.voiceActors.length;
  const rated = page.measures !== null || page.statsGenerating || page.isAdmin;
  const able = !!page.details.powers?.length;
  const who = {
    id,
    name: stats.name,
    image_url: stats.image.url,
    portrait_url: stats.image.portraitUrl ?? null,
  };

  const sheet = (children: ReactNode) => (
    <PaperSheet foot style={[styles.sheet, c.wide && styles.sheetWide]}>
      {children}
    </PaperSheet>
  );
  const can = (
    <>
      <Family c={c} first={staged} {...page} />
      <Teams c={c} first={staged && !kin} {...page} />
      <Stats c={c} first={staged && !kin && !team} {...page} />
      <Abilities c={c} first={staged && !kin && !team && !rated} who={who} {...page} />
    </>
  );
  // After a stage it is the top of a sheet, and otherwise it goes on from what is above it.
  const top = onScreen;
  const began = hasBeginning(page);
  // Most of them have a first comic and a few facts, and neither is wide enough on its own.
  const paired = c.wide && began && !hasMoreToTell(page);
  const half = { ...c, edge: 0 };
  const more = !!page.newIssues.length || !!page.galleryImages?.length;
  const rest = (
    <>
      {paired ? (
        <View style={[styles.pair, { paddingHorizontal: c.edge }, !top && styles.apart]}>
          <View style={styles.half}>
            <Beginning c={half} first {...page} />
          </View>
          <View style={styles.half}>
            <Facts c={half} first beside {...page} />
          </View>
        </View>
      ) : (
        <Beginning c={c} first={top} {...page} />
      )}
      <OutNow c={c} first={top && !began} {...page} />
      <Gallery c={c} first={top && !began && page.newIssues.length === 0} {...page} />
      {paired ? null : <Facts c={c} first={top && !began && !more} {...page} />}
      <Elsewhere c={c} {...page} />
      <ContributeFooter
        contributeMenu={contributing}
        setContributeMenu={setContributing}
        setEditTarget={page.setEditTarget}
        setReportCtx={setReportCtx}
      />
    </>
  );

  return (
    <View style={styles.page}>
      <Opening page={page} width={area.width} height={area.height} />
      <View style={styles.over}>
        {sheet(
          <>
            <Story c={c} {...page} />
            {/* With no stage to come between them, it is all the one sheet. */}
            {staged ? null : <People c={c} groups={groups} {...page} />}
            {staged ? null : can}
            {staged || onScreen ? null : rest}
          </>,
        )}
        {staged ? (
          <>
            <Circle key={id} c={c} groups={groups} {...page} />
            {kin || team || rated || able || !onScreen
              ? sheet(
                  <>
                    {can}
                    {onScreen ? null : rest}
                  </>,
                )
              : null}
          </>
        ) : null}
        {onScreen ? (
          <>
            <OnScreen c={c} last={false} screen={area.height} {...page} />
            {sheet(rest)}
          </>
        ) : null}
      </View>
      <PageEndCap sheetFoot={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK } as object,
  /** What comes up over the painting on a phone. */
  over: { zIndex: 1, backgroundColor: SURFACE.ink },
  sheet: { paddingTop: 32, paddingBottom: 56 },
  sheetWide: { paddingTop: 60, paddingBottom: 88 },
  pair: { flexDirection: 'row', gap: 72 },
  apart: { marginTop: 76 },
  half: { flex: 1 },
});
