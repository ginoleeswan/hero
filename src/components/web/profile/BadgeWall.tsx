import type { StyleProp, ViewStyle } from 'react-native';
import { BadgeStickers } from '../../profile/BadgeStickers';
import { SectionShell } from '../../profile/SectionShell';
import { pageStyles } from './pageStyles';
import type { ProfilePageModel } from './types';

type BadgeProps = Pick<ProfilePageModel, 'badges' | 'badgesEarned' | 'setSelectedBadge'>;

function Badges({
  badges,
  badgesEarned,
  setSelectedBadge,
  style,
}: BadgeProps & { style?: StyleProp<ViewStyle> }) {
  return (
    <SectionShell title="Badges" count={`${badgesEarned}/${badges.length}`} style={style}>
      <BadgeStickers badges={badges} onSelect={setSelectedBadge} />
    </SectionShell>
  );
}

export const MobileBadges = (props: BadgeProps) => (
  <Badges {...props} style={pageStyles.shellGutter} />
);
export const DesktopBadges = Badges;
