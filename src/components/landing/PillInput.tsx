// The one field on the landing page, for a name: yours, or your favourite's.
import { useState, type ComponentProps, type Ref } from 'react';
import { StyleSheet, type TextInput as Field } from 'react-native';
import { COLORS } from '../../constants/colors';
import { TextInput } from '../ui/Text';

export function PillInput({
  onFocus,
  onBlur,
  style,
  ...rest
}: ComponentProps<typeof TextInput> & { ref?: Ref<Field> }) {
  const [typing, setTyping] = useState(false);
  return (
    <TextInput
      placeholderTextColor="rgba(41,60,67,0.66)"
      autoCorrect={false}
      autoComplete="off"
      {...rest}
      onFocus={(e) => {
        setTyping(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setTyping(false);
        onBlur?.(e);
      }}
      style={[styles.input, typing && styles.on, style]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    height: 52,
    minWidth: 0,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    color: COLORS.deepNavy,
    backgroundColor: COLORS.beige,
    outlineStyle: 'none',
  } as object,
  on: { borderColor: COLORS.orange },
});
