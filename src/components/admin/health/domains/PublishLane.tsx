// Publish lane — outbound content in one place, ordered by the actual flow:
// Social (what to post) → Promote (put money/a link behind it) → Insights
// (what it earned on-platform) → Campaigns / Debate / Share cards (editorial surfaces).
// The app-side results (visitors/engaged/signups per campaign) live in
// Audience → Acquisition; Promote cross-links there.
import { useUrlTabState } from '../../../../hooks/useUrlTabState';
import { SubTabs } from '../SubTabs';
import { SocialDomain } from './SocialDomain';
import { PromotePanel } from './PromotePanel';
import { CampaignsDomain } from './CampaignsDomain';
import { DebatePickerPanel } from './DebatePickerPanel';
import { SocialInsightsDomain } from './SocialInsightsDomain';
import { OgCardsDomain } from './OgCardsDomain';

export type PublishSub = 'social' | 'promote' | 'insights' | 'campaigns' | 'debate' | 'og';

export function PublishLane({ onOpenAcquisition }: { onOpenAcquisition?: () => void }) {
  const [sub, setSub] = useUrlTabState<PublishSub>('sub', 'social', [
    'social',
    'promote',
    'insights',
    'campaigns',
    'debate',
    'og',
  ] as const);
  return (
    <>
      <SubTabs<PublishSub>
        tabs={[
          {
            key: 'social',
            label: 'Social',
            blurb: 'What to post today',
            icon: 'share-social-outline',
          },
          {
            key: 'promote',
            label: 'Promote',
            blurb: 'Links for ads and profiles',
            icon: 'rocket-outline',
          },
          {
            key: 'insights',
            label: 'Insights',
            blurb: 'What your posts earned',
            icon: 'stats-chart-outline',
          },
          {
            key: 'campaigns',
            label: 'Campaigns',
            blurb: 'Moments shown at the top of Explore',
            icon: 'megaphone-outline',
          },
          {
            key: 'debate',
            label: 'Debate',
            blurb: 'The Arena’s featured pair, day by day',
            icon: 'flash-outline',
          },
          {
            key: 'og',
            label: 'Share cards',
            blurb: 'The picture people see when they share a link',
            icon: 'image-outline',
          },
        ]}
        active={sub}
        onChange={setSub}
      />
      {sub === 'social' ? (
        <SocialDomain />
      ) : sub === 'promote' ? (
        <PromotePanel onOpenAcquisition={onOpenAcquisition} />
      ) : sub === 'insights' ? (
        <SocialInsightsDomain />
      ) : sub === 'campaigns' ? (
        <CampaignsDomain />
      ) : sub === 'debate' ? (
        <DebatePickerPanel />
      ) : (
        <OgCardsDomain />
      )}
    </>
  );
}
