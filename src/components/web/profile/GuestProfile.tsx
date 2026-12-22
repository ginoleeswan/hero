import { View } from 'react-native';
import { GuestSheet } from '../../profile/GuestSheet';
import { PageEndCap } from '../PageEndCap';
import { GuestCover } from './ProfileCover';
import { pageStyles } from './pageStyles';

// The signed-out profile, in both layouts.
export function GuestProfile({ isMobile }: { isMobile: boolean }) {
  return (
    <View style={pageStyles.root}>
      <GuestCover isMobile={isMobile} />
      <GuestSheet />
      {/* Close the paper sheet onto the ink floor (constant-ink chrome). */}
      <PageEndCap />
    </View>
  );
}
