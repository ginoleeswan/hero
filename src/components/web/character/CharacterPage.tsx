// Somebody's page, in the order people want it: who they are, everybody in their life, whether
// they would win, what they can do, what they have been in, the facts, the comics, and then
// who to go to next. The big moments are on the dark, and what there is to read and look
// through is on the beige.
import {
  Fragment,
  useMemo,
  type Dispatch,
  type ReactElement,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { SURFACE } from '../../../constants/colors';
import { circleOf } from '../../../lib/character/circle';
import { stands } from '../../../lib/debate/stands';
import { INK } from '../../landing/light';
import { PaperSheet } from '../../ui/PaperSheet';
import { PageEndCap } from '../PageEndCap';
import { Circle } from './Circle';
import { Beginning, beginsInTheDark, Comics, hasBeginning, hasComics, hasStory } from './Comics';
import { DidYouKnow, factsToKnow } from './DidYouKnow';
import { Elsewhere, Next } from './Ending';
import { Facts } from './Facts';
import { Family } from './Family';
import { Moments } from './Moments';
import { OnScreen } from './OnScreen';
import { Opening } from './Opening';
import { columnOf } from './parts';
import { People } from './People';
import { Abilities } from './Abilities';
import { Stats } from './Powers';
import { Story } from './Story';
import { Teams } from './Teams';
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

  const comics = hasComics(page);
  const told = beginsInTheDark(page);
  const began = hasBeginning(page) && !told;
  // With nothing but the pictures next to it on a phone, there is no room for it there.
  const also = !c.wide && hasStory(page) ? page.narrative?.eraSummary : null;
  const known = factsToKnow(page).length > 0 || !!also;
  const moments = page.eventMoments.length > 0;
  const half = { ...c, edge: 0 };
  /** Two of them that are neither of them wide enough on their own. */
  const pair = (first: boolean, one: ReactNode, other: ReactNode) => (
    <View style={[styles.pair, { paddingHorizontal: c.edge }, !first && styles.apart]}>
      <View style={styles.half}>{one}</View>
      <View style={styles.half}>{other}</View>
    </View>
  );

  // Everything on the beige, up to the next thing that is on the dark. Whichever of them turns
  // out to be the first on its sheet is told so.
  const { height } = area;
  const story: Part[] = [
    ['story', () => <Story c={c} groups={groups} {...page} />],
    !staged && groups.length > 0 && ['people', () => <People c={c} groups={groups} {...page} />],
  ];
  const can: Part[] = [
    kin && ['family', (first) => <Family c={c} first={first} height={height} {...page} />],
    team && ['teams', (first) => <Teams c={c} first={first} {...page} />],
    rated && ['stats', (first) => <Stats c={c} first={first} {...page} />],
    able && ['able', (first) => <Abilities c={c} first={first} who={who} {...page} />],
  ];
  const know: Part[] =
    began && c.wide
      ? [
          [
            'facts',
            (first) =>
              pair(
                first,
                <Beginning c={half} first {...page} />,
                <Facts c={half} first beside {...page} />,
              ),
          ],
        ]
      : [
          ['facts', (first) => <Facts c={c} first={first} {...page} />],
          began && ['began', () => <Beginning c={c} {...page} />],
        ];
  const besides: Part[] =
    c.wide && known && moments
      ? [
          [
            'know',
            () =>
              pair(
                false,
                <DidYouKnow c={half} first beside {...page} />,
                <Moments c={half} first {...page} />,
              ),
          ],
        ]
      : [
          known && ['know', () => <DidYouKnow c={c} also={also} {...page} />],
          moments && ['moments', () => <Moments c={c} {...page} />],
        ];
  const end: Part[] = [
    ['next', (first) => <Next c={c} first={first} groups={groups} {...page} />],
    ['elsewhere', () => <Elsewhere c={c} setReportCtx={setReportCtx} {...page} />],
  ];
  const bands: (Part[] | ReactElement)[] = [
    story,
    ...(staged ? [<Circle key={id} c={c} groups={groups} {...page} />] : []),
    can,
    ...(onScreen ? [<OnScreen key="on" c={c} last={false} screen={height} {...page} />] : []),
    [...know, ...besides],
    ...(comics ? [<Comics key="comics" c={c} height={height} {...page} />] : []),
    end,
  ];

  return (
    <View style={styles.page}>
      <Opening page={page} width={area.width} height={height} />
      <View style={styles.over}>
        {sheetsOf(bands).map((band, i) =>
          Array.isArray(band) ? (
            <PaperSheet key={i} foot style={[styles.sheet, c.wide && styles.sheetWide]}>
              {band.map(([key, make], k) => (
                <Fragment key={key}>{make(k === 0)}</Fragment>
              ))}
            </PaperSheet>
          ) : (
            band
          ),
        )}
      </View>
      <PageEndCap sheetFoot={false} />
    </View>
  );
}

type There = [key: string, make: (first: boolean) => ReactNode];
type Part = There | false;

/** With nothing dark to come between two of them, they are one. */
function sheetsOf(bands: (Part[] | ReactElement)[]): (There[] | ReactElement)[] {
  const out: (There[] | ReactElement)[] = [];
  for (const band of bands) {
    if (!Array.isArray(band)) {
      out.push(band);
      continue;
    }
    const there = band.filter((p): p is There => p !== false);
    const last = out[out.length - 1];
    if (Array.isArray(last)) last.push(...there);
    else if (there.length > 0) out.push(there);
  }
  return out;
}

const styles = StyleSheet.create({
  // Whatever flies about on it stays on it. If anything goes past the side for a moment, a phone
  // zooms the whole page out to fit it in, and then back.
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK, overflowX: 'clip' } as object,
  /** What comes up over the painting on a phone. */
  over: { zIndex: 1, backgroundColor: SURFACE.ink },
  sheet: { paddingTop: 32, paddingBottom: 56 },
  sheetWide: { paddingTop: 60, paddingBottom: 88 },
  pair: { flexDirection: 'row', gap: 72 },
  apart: { marginTop: 76 },
  half: { flex: 1 },
});
