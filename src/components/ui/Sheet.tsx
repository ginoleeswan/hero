// src/components/ui/Sheet.tsx — the one bottom sheet.
//
// Eight screens hand-rolled this: ReportSheet, ContributeSheet, StatsSheet,
// EditDisplayNameModal, ChangePasswordModal, BadgeDetailModal, HousePicker and
// DonateNudge. Between them they had three backdrop alphas, two grabber
// colours, two different animations, and only one remembered to lift above the
// keyboard.
//
// THE ANIMATION IS THE POINT. `Modal animationType="slide"` translates the
// ENTIRE modal — backdrop included — up from the bottom edge. The scrim rides
// up with the sheet, and the strip beneath it shows the live app until the
// animation lands, so the sheet appears to drag the page up behind it. The
// other five used `fade`, which doesn't slide at all and reads as a pop.
//
// Both are wrong for the same reason: a sheet and its scrim are two different
// objects. The scrim belongs to the screen and should dim in place; only the
// sheet travels. So the Modal animates nothing (`animationType="none"`) and
// this drives the two independently — backdrop opacity, panel translateY.
//
// ON A PHONE it is at the bottom, in the app and in a browser alike: it comes up from
// there, and a drag on the grabber takes it away again. On anything wider it is a dialog in
// the middle, with no grabber, because there is nothing to drag it with.
//
// `tone` picks the canvas — 'paper' for beige form sheets, 'ink' for the dark
// stat/contents sheets — and carries the grabber and backdrop with it, since a
// paper grabber on an ink sheet is invisible and vice versa.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { useKeyboardInset } from '../../hooks/useKeyboardInset';
import { DUR, EASE_OUT, EASE_REVEAL } from '../../lib/nativeMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Fallback travel before the panel has measured itself. */
const ASSUMED_H = 700;
/** From here up it is a dialog in the middle. */
const DIALOG = 640;
/** Let go of further down than this, or faster, and it goes. */
const FAR = 90;
const FAST = 0.5;
const isWeb = Platform.OS === 'web';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Canvas. 'paper' = beige (forms), 'ink' = deep navy (data, contents). */
  tone?: 'paper' | 'ink';
  /**
   * Lift the sheet above the keyboard. Only for sheets with a text input —
   * it wraps the panel in a KeyboardAvoidingView, which changes layout even
   * when no keyboard is up, so sheets without inputs opt out.
   */
  avoidKeyboard?: boolean;
  /** Extra bottom padding beyond the home-indicator clearance. */
  footPad?: number;
  /** Accessible name for the sheet, e.g. "Report a problem". */
  label?: string;
  /** A cross in the corner of the dialog, for a sheet with no way out of its own. */
  closer?: boolean;
  /** Behind everything in it, to its edges: a light, say. */
  behind?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Sheet({
  visible,
  onClose,
  children,
  tone = 'paper',
  avoidKeyboard = false,
  footPad = 20,
  label,
  closer = false,
  behind,
  style,
}: SheetProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const ink = tone === 'ink';
  const { width } = useWindowDimensions();
  const dialog = isWeb && width >= DIALOG;
  const slides = !dialog && !reduceMotion;
  const covered = useKeyboardInset(visible && avoidKeyboard);

  // Kept mounted through the exit so the close animates instead of vanishing.
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(visible ? 1 : 0);
  const panelH = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      // Mount first, then animate in from progress 0. Driving the Reanimated
      // timeline IS the external system this effect synchronises with, and the
      // unmount has to wait for it to finish, so the state lives here.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      progress.value = withTiming(1, { duration: slides ? 420 : DUR.enter, easing: EASE_REVEAL });
    } else {
      progress.value = withTiming(0, { duration: DUR.exit, easing: EASE_OUT }, (done) => {
        if (done) runOnJS(setMounted)(false);
      });
    }
    // Shared values are stable refs; re-running on them would restart the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // The scrim dims IN PLACE. It never translates — that is the whole fix.
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  const panelStyle = useAnimatedStyle(() => {
    if (!slides) {
      const from = reduceMotion ? 1 : 0.95;
      return {
        opacity: progress.value,
        transform: [{ scale: from + (1 - from) * progress.value }],
      };
    }
    const travel = panelH.value || ASSUMED_H;
    return { opacity: 1, transform: [{ translateY: (1 - progress.value) * travel }] };
  });

  const onPanelLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) panelH.value = h;
  };

  // The one that is current when it is let go of, and not when it was picked up.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  /* eslint-disable react-hooks/refs, react-hooks/immutability -- both are only touched from
     inside a drag, which is long after this has rendered */
  const drag = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_e, { dy }) => {
          progress.value = Math.min(1, 1 - dy / (panelH.value || ASSUMED_H));
        },
        onPanResponderRelease: (_e, { dy, vy }) => {
          if (dy > FAR || vy > FAST) close.current();
          else progress.value = withTiming(1, { duration: DUR.base, easing: EASE_OUT });
        },
        onPanResponderTerminate: () => {
          progress.value = withTiming(1, { duration: DUR.base, easing: EASE_OUT });
        },
      }),
    [progress, panelH],
  );
  /* eslint-enable react-hooks/refs, react-hooks/immutability */

  const panel = (
    <Animated.View
      onLayout={onPanelLayout}
      accessibilityViewIsModal
      accessibilityLabel={label}
      style={[
        s.sheet,
        ink ? s.sheetInk : s.sheetPaper,
        dialog && s.dialog,
        // Padding, not a gap: the sheet's own surface runs to the physical
        // bottom edge and the home indicator sits ON it. A margin here would
        // leave a strip of scrim under the sheet.
        { paddingBottom: (dialog ? 8 : Math.max(insets.bottom, 8)) + footPad },
        panelStyle,
        style,
      ]}
    >
      {behind ? (
        <View pointerEvents="none" style={s.behind}>
          {behind}
        </View>
      ) : null}
      {dialog ? null : (
        <View style={s.handle} {...(slides ? drag.panHandlers : null)}>
          <View style={[s.grabber, ink ? s.grabberInk : s.grabberPaper]} />
        </View>
      )}
      {children}
      {dialog && closer ? (
        <Pressable
          onPress={onClose}
          role="button"
          accessibilityLabel="Close"
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            s.cross,
            (pressed || hovered) && (ink ? s.crossInk : s.crossPaper),
          ]}
        >
          <Ionicons name="close" size={22} color={ink ? COLORS.beige : COLORS.navy} />
        </Pressable>
      ) : null}
    </Animated.View>
  );

  return (
    <Modal
      visible={mounted}
      transparent
      // We own both animations; letting the Modal also animate is what dragged
      // the backdrop up with the sheet.
      animationType="none"
      onRequestClose={onClose}
      // Android: without these the modal stops at the system bars, so the scrim
      // leaves an undimmed band top and bottom and the sheet cannot reach the
      // real bottom edge. No-ops on iOS.
      statusBarTranslucent
      navigationBarTranslucent
    >
      <AnimatedPressable
        style={[s.backdrop, backdropStyle]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
      />
      <View
        style={[s.dock, dialog && s.middle, covered > 0 && { paddingBottom: covered }]}
        pointerEvents="box-none"
      >
        {avoidKeyboard ? (
          // iOS needs the lift; Android resizes the window itself.
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            pointerEvents="box-none"
            // At the foot of the room it has, when it does not take all of it.
            style={[s.lift, !dialog && s.foot]}
          >
            {panel}
          </KeyboardAvoidingView>
        ) : (
          panel
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  // One scrim value for every sheet — deep-navy tinted, never neutral black,
  // so the dimmed page keeps the warm ink-on-paper material.
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(11,24,32,0.62)',
    // A finger on it does not scroll the page that is under it.
    ...(isWeb ? ({ touchAction: 'none', cursor: 'auto', outlineStyle: 'none' } as object) : null),
  },
  // Separate layer from the scrim so the panel can travel while the scrim
  // holds still. box-none lets taps fall through to the backdrop beside the
  // sheet, which is how tap-outside-to-dismiss keeps working.
  dock: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  middle: { justifyContent: 'center' },
  // As wide as the screen, or the panel is as wide as whatever is in it.
  lift: { width: '100%', maxHeight: '94%', flexShrink: 1, alignItems: 'center' },
  foot: { justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '100%',
    flexShrink: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  dialog: { borderRadius: 24, paddingTop: 28 },
  behind: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sheetPaper: { backgroundColor: COLORS.beige },
  sheetInk: { backgroundColor: '#0e2029' },
  // Room for a thumb: the bar itself is far too thin to get hold of.
  handle: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 14,
    ...(isWeb ? ({ touchAction: 'none', cursor: 'grab' } as object) : null),
  },
  grabber: { width: 40, height: 4, borderRadius: 999 },
  grabberPaper: { backgroundColor: 'rgba(41,60,67,0.25)' },
  grabberInk: { backgroundColor: 'rgba(245,235,220,0.25)' },
  cross: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossInk: { backgroundColor: 'rgba(245,235,220,0.12)' },
  crossPaper: { backgroundColor: 'rgba(41,60,67,0.08)' },
});
