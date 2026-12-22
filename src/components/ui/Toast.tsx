// A line at the foot of the screen that says what has just happened, and lets it be undone.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { COLORS } from '../../constants/colors';
import { DUR, EASE_OUT, EASE_REVEAL } from '../../lib/nativeMotion';
import { Text } from './Text';

const isWeb = Platform.OS === 'web';
const MS = 2500;
/** Long enough to read it, change your mind and get there. */
const MS_UNDO = 6000;

export interface ToastAction {
  label: string;
  run: () => void;
}

interface ToastState {
  message: string;
  visible: boolean;
  action?: ToastAction;
}

export function useToast() {
  const [toast, setToast] = useState<ToastState>({ message: '', visible: false });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const showToast = useCallback((message: string, action?: ToastAction) => {
    if (timer.current) clearTimeout(timer.current);
    // The words stay while it leaves, or it would leave as an empty box.
    const leave = () => setToast((was) => ({ ...was, visible: false }));
    const once = action && {
      label: action.label,
      run: () => {
        if (timer.current) clearTimeout(timer.current);
        leave();
        action.run();
      },
    };
    setToast({ message, visible: true, action: once });
    timer.current = setTimeout(leave, action ? MS_UNDO : MS);
  }, []);

  return { toast, showToast };
}

export function Toast({ message, visible, action }: ToastState) {
  const still = useReducedMotion();
  const up = useSharedValue(0);
  useEffect(() => {
    up.value = visible
      ? withTiming(1, { duration: DUR.enter, easing: EASE_REVEAL })
      : withTiming(0, { duration: DUR.exit, easing: EASE_OUT });
  }, [visible, up]);
  const style = useAnimatedStyle(() => ({
    opacity: up.value,
    transform: [{ translateY: still ? 0 : (1 - up.value) * 20 }],
  }));

  if (!message) return null;

  return (
    <View style={[styles.foot, { pointerEvents: 'box-none' }]}>
      <Animated.View
        role="status"
        aria-live="polite"
        style={[styles.toast, style, { pointerEvents: visible ? 'auto' : 'none' }]}
      >
        <Text style={styles.text}>{message}</Text>
        {action ? (
          <Pressable
            onPress={action.run}
            disabled={!visible}
            role="button"
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.action,
              (pressed || hovered) && styles.over,
            ]}
          >
            <Text style={styles.label}>{action.label}</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // On the web it is the page that scrolls, so "absolute" is the foot of the page and not
  // of the screen.
  foot: {
    position: (isWeb ? 'fixed' : 'absolute') as 'absolute',
    left: 0,
    right: 0,
    bottom: isWeb ? 28 : 104,
    zIndex: 9999,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  toast: {
    maxWidth: 440,
    minHeight: 52,
    paddingLeft: 22,
    paddingRight: 22,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0e2029',
    borderWidth: 1,
    borderColor: 'rgba(245,235,220,0.16)',
    ...(isWeb ? ({ boxShadow: '0 12px 32px rgba(6,14,20,0.36)' } as object) : { elevation: 8 }),
  },
  text: {
    flexShrink: 1,
    paddingVertical: 12,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.beige,
  },
  action: {
    height: 44,
    marginLeft: 10,
    marginRight: -18,
    paddingHorizontal: 16,
    borderRadius: 999,
    justifyContent: 'center',
  },
  over: { backgroundColor: 'rgba(245,235,220,0.12)' },
  label: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 20, color: '#f08a4b' },
});
