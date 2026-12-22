// Somebody's face, on the ground they were painted on. A small one is always our own copy
// where there is one: there can be a dozen of these for every tap.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { paintingOf, paintingWidth } from '../../lib/debate/painting';
import type { Person } from '../../lib/landing/circles';
import { faceCrop } from '../../lib/matchmaker/faceCrop';
import { HeroMonogram } from '../HeroImage';
import { Ground } from '../matchmaker/DeckTile';
import { pictureOf } from './Crowd';

export function Portrait({
  who,
  w,
  h,
  round = 16,
}: {
  who: Pick<Person, 'id' | 'name' | 'art'>;
  w: number;
  h: number;
  round?: number;
}) {
  const [failed, setFailed] = useState(false);
  const crop = useMemo(() => faceCrop(who.id, w, h), [who.id, w, h]);
  const figure = crop?.art === 'figure' ? crop : null;
  const uri = figure
    ? pictureOf(who.id, figure.w)
    : paintingOf({ art: who.art }, paintingWidth(crop?.w ?? w));
  return (
    <View style={[styles.box, { width: w, height: h, borderRadius: round }]}>
      <Ground id={who.id} />
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={
            crop
              ? [
                  styles.at,
                  { left: crop.x, top: crop.y, width: crop.w, height: crop.h },
                  crop.mirror && styles.mirror,
                ]
              : StyleSheet.absoluteFill
          }
          contentFit={crop ? 'fill' : 'cover'}
          contentPosition="top"
          onError={() => setFailed(true)}
          accessible={false}
        />
      ) : (
        <HeroMonogram seed={who.id} name={who.name} style={StyleSheet.absoluteFill} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', borderCurve: 'continuous' },
  at: { position: 'absolute' },
  mirror: { transform: [{ scaleX: -1 }] },
});
