// Somebody's painting as a panel of a comic page, with their name along the bottom.
import { memo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { INK_TEXT } from '../../../constants/colors';
import { captionSize } from '../../../lib/profile/page';
import { panelArt, type Star } from '../../../lib/profile/star';
import { HeroImage } from '../../HeroImage';
import { Text } from '../../ui/Text';

interface Props {
  hero: Star;
  width: number;
  height: number;
  role: 'link' | 'button';
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  /** What is in the top corner. */
  corner?: ReactNode;
}

export const PortraitPanel = memo(function PortraitPanel(props: Props) {
  const { hero, width, height, role, label, onPress, onLongPress, corner } = props;
  const [over, setOver] = useState(false);
  const art = panelArt(hero.id, width);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onHoverIn={() => setOver(true)}
      onHoverOut={() => setOver(false)}
      role={role}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.panel, { width, height }, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.art,
          art,
          { height: height - art.top, transform: [{ scale: over ? 1.05 : 1 }] },
        ]}
      >
        <HeroImage
          id={hero.id}
          name={hero.name}
          imageUrl={hero.image_url}
          portraitUrl={hero.portrait_url}
          // The larger one only where it would be seen.
          grid={width <= 300}
          contentFit="cover"
          contentPosition="top"
          style={styles.fill}
        />
      </View>
      <LinearGradient colors={SHADE} locations={[0.55, 1]} style={styles.fill} />
      <Text style={[styles.name, { fontSize: captionSize(hero.name, width) }]} numberOfLines={1}>
        {hero.name}
      </Text>
      {corner}
    </Pressable>
  );
});
const SHADE = ['rgba(11,24,32,0)', 'rgba(11,24,32,0.78)'] as const;

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  panel: {
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: '#24424f',
  },
  pressed: { transform: [{ scale: 0.97 }] },
  art: {
    position: 'absolute',
    transformOrigin: '50% 30%',
    transitionProperty: 'transform',
    transitionDuration: '500ms',
    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
  } as object,
  name: {
    paddingHorizontal: 11,
    paddingBottom: 8,
    fontFamily: 'Flame-Regular',
    lineHeight: 24,
    color: INK_TEXT.primary,
  },
});
