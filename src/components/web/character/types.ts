import type { Dispatch, SetStateAction } from 'react';
import type { useRouter } from 'expo-router';
import type { useHeroDetail } from '../../../hooks/useHeroDetail';
import type { HeroHouse } from '../../../hooks/useHeroHouses';
import type { CharacterTheme } from '../../../lib/accent';
import type { EditableFieldDef } from '../../../lib/db/contributions';
import type { TeamFaces } from '../../../lib/db/teams';
import type { ReportContext } from '../../../lib/db/reports';
import type { Stat } from '../../../lib/character/page';
import type { CharacterData } from '../../../types';
import type { useSkeletonAnim } from '../Skeleton';

type HeroDetail = ReturnType<typeof useHeroDetail>;

export type SkeletonOpacity = ReturnType<typeof useSkeletonAnim>;

/** What the ContributeSheet is open on. `field: null` is a Did You Know fact. */
export interface EditTarget {
  field: EditableFieldDef | null;
  current: string | null;
  report?: boolean;
}

/** What the ReportSheet is open on. */
export interface ReportTarget {
  context: ReportContext;
  imageUrl?: string | null;
}

export interface LightboxImage {
  url: string;
  caption?: string | null;
}

/**
 * Everything the web character page's sections render from, assembled once by
 * `app/character/[id].web.tsx`. Data still comes from `useHeroDetail`; the page
 * derives the rest and owns every piece of UI state — the section components
 * are views over this, and each one declares the slice it reads with `Pick`.
 */
export interface CharacterPageModel {
  id: string;
  router: ReturnType<typeof useRouter>;
  /** `data`, or the synthetic morph-arrival data while hydrating. */
  view: CharacterData;
  stats: CharacterData['stats'];
  details: CharacterData['details'];
  heroRow: HeroDetail['heroRow'];
  theme: CharacterTheme;

  // Layout + load state
  hydrating: boolean;
  arrivedViaMorph: boolean;
  skeletonOpacity: SkeletonOpacity;
  comicVineLoading: HeroDetail['comicVineLoading'];
  statsGenerating: HeroDetail['statsGenerating'];

  // Viewer
  isAdmin: HeroDetail['isAdmin'];
  user: HeroDetail['user'];
  favourited: HeroDetail['favourited'];
  favLoading: HeroDetail['favLoading'];
  toggleFavourite: HeroDetail['toggleFavourite'];
  goBack: () => void;

  // Identity
  narrative: HeroDetail['narrative'];
  alias: string | null;
  alignmentLabel: string | null;
  originLabel: string | null;
  /** The year they were first in anything. */
  firstYear: number | null;
  /** All six, or null when nobody has rated them. */
  measures: Stat[] | null;
  /** Rated, so there is something for a fight to go on. */
  canFight: boolean;
  powerScore: number | null;
  percentile: HeroDetail['percentile'];

  // Portrait
  portraitVT: object | null;
  morphGridUri: string | undefined;

  // Editing
  statsEditing: boolean;
  setStatsEditing: Dispatch<SetStateAction<boolean>>;
  factsEditing: boolean;
  setFactsEditing: Dispatch<SetStateAction<boolean>>;
  setEditTarget: Dispatch<SetStateAction<EditTarget | null>>;
  editValues: Record<string, string | null | undefined>;

  // Sections
  enemyNames: HeroDetail['enemyNames'];
  allyNames: HeroDetail['allyNames'];
  teammateNames: HeroDetail['teammateNames'];
  affiliations: string[];
  resolveTeamId: (name: string) => string | undefined;
  /** Who else is in each of them. */
  teamFaces: TeamFaces[];
  relatedHeroMap: HeroDetail['relatedHeroMap'];
  titles: HeroDetail['titles'];
  eventMoments: HeroDetail['eventMoments'];
  portrayals: HeroDetail['portrayals'];
  newIssues: HeroDetail['newIssues'];
  galleryImages: HeroDetail['galleryImages'];
  links: HeroDetail['links'];
  family: HeroDetail['family'];
  heroHouses: HeroHouse[];
  setLightboxImages: Dispatch<SetStateAction<LightboxImage[]>>;
  setLightboxIndex: Dispatch<SetStateAction<number>>;
}
