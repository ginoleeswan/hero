// Somebody's painting, framed: at any size, in its own background. See lib/landing/frame.
import { useMemo, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { closeUp, hang, pictureFor } from '../../lib/landing/frame';
import { boxStyle } from '../game/packet/GuessField';
import { HeroMonogram } from '../HeroImage';

export interface Sitter {
  id: string;
  name: string;
  /** Null when it is our own copy of their painting. */
  art?: string | null;
}

export function Framed({
  who,
  w,
  h,
  round = 20,
  close = false,
  eager = false,
  style,
}: {
  who: Sitter;
  w: number;
  h: number;
  round?: number;
  /** Nearly all face, for a small one. */
  close?: boolean;
  eager?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const { id, name, art } = who;
  const picture = useMemo(() => pictureFor({ id, art }, w), [id, art, w]);
  const at = useMemo(
    () => (picture?.painted ? (close ? closeUp : hang)(id, w, h) : null),
    [picture?.painted, close, id, w, h],
  );
  return (
    <View style={[styles.frame, { width: w, height: h, borderRadius: round }, style]}>
      {picture && failed !== picture.uri ? (
        <Image
          source={{ uri: picture.uri }}
          style={at ? [styles.at, boxStyle(at)] : StyleSheet.absoluteFill}
          contentFit={at ? 'fill' : 'cover'}
          contentPosition="top"
          loading={eager ? 'eager' : 'lazy'}
          onError={() => setFailed(picture.uri)}
          accessible={false}
        />
      ) : (
        <HeroMonogram seed={id} name={name} style={StyleSheet.absoluteFill} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', borderCurve: 'continuous', backgroundColor: '#1b3440' },
  at: { position: 'absolute' },
});
