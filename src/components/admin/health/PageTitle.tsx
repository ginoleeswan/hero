// The header's title and the line under it: which page this is, what it is for.
import { StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { DISPLAY, LABEL } from '../../../design/type';

export function PageTitle({ title, blurb }: { title: string; blurb?: string }) {
  return (
    <>
      <Text style={s.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      {blurb ? (
        <Text style={s.blurb} numberOfLines={1}>
          {blurb}
        </Text>
      ) : null}
    </>
  );
}

const s = StyleSheet.create({
  title: { ...DISPLAY.sm, color: '#fff' },
  blurb: { ...LABEL.regular, color: 'rgba(255,255,255,0.66)' },
});
