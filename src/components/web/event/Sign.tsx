// What an event is called, the way it writes it itself. A mark is always drawn to look as big as
// the next one, and where there is no mark for it yet, it is its name.
import { StyleSheet } from 'react-native';
import { COLORS } from '../../../constants/colors';
import { brandForEvent, evenMark } from '../../../constants/eventBrands';
import { Text } from '../../ui/Text';

export function Sign({
  slug,
  name,
  area,
  maxW,
  maxH,
  color = COLORS.beige,
}: {
  slug: string;
  name: string;
  /** How much room it is to take up, whatever shape it is. */
  area: number;
  maxW: number;
  maxH: number;
  color?: string;
}) {
  const brand = brandForEvent(slug);
  if (!brand) {
    const size = maxW > 300 ? 46 : maxW > 150 ? 23 : 15;
    return (
      <Text
        numberOfLines={2}
        style={[styles.name, { maxWidth: maxW, fontSize: size, lineHeight: Math.round(size * 1.24), color }]} // prettier-ignore
      >
        {name}
      </Text>
    );
  }
  return <brand.mark {...evenMark(brand, area, maxW, maxH)} color={color} />;
}

const styles = StyleSheet.create({
  name: { fontFamily: 'Flame-Regular', textAlign: 'center' },
});
