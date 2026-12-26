// Where in the world it was, and where it usually is when that was somewhere else.
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { EventDossierEvent } from '../../../lib/db/events.dossier';
import { lightOf } from '../../../lib/debate/light';
import { Text } from '../../ui/Text';
import { paintGlobe } from './paintGlobe';

/** The light goes on past the edge of it. */
const AIR = 1.14;

export function Where({
  event,
  tint,
  size,
}: {
  event: EventDossierEvent;
  tint: string;
  size: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const {
    venueLat: lat,
    venueLon: lon,
    venueCity,
    venueUsualCity,
    venueUsualLat,
    venueUsualLon,
  } = event;
  const box = Math.round(size * AIR);
  const moved = !!venueCity && !!venueUsualCity && venueCity !== venueUsualCity;
  const usual = useMemo(
    () => (moved && venueUsualLat !== null && venueUsualLon !== null ? [{ lat: venueUsualLat, lon: venueUsualLon }] : []), // prettier-ignore
    [moved, venueUsualLat, venueUsualLon],
  );
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g || lat === null || lon === null) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = box * dpr;
    el.height = box * dpr;
    const it = { lat, lon };
    // A little under the middle of it, so that there is more of the north to know it by.
    paintGlobe(g, { w: box, h: box, dpr }, { x: box / 2, y: box / 2, r: size / 2 }, { lat: Math.max(-50, Math.min(50, lat - 6)), lon }, it, lightOf(tint), [...usual, it]); // prettier-ignore
  }, [box, size, lat, lon, tint, usual]);
  if (lat === null || lon === null || !venueCity) return null;
  const [city] = venueCity.split(',');
  return (
    <View style={styles.where}>
      <canvas ref={canvas} aria-hidden style={{ width: box, height: box }} />
      <Text style={styles.city}>{city}</Text>
      {event.venue ? <Text style={styles.small}>{event.venue}</Text> : null}
      {moved ? (
        <Text style={styles.small}>{`It is usually in ${venueUsualCity.split(',')[0]}`}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  where: { alignItems: 'center' },
  city: {
    marginTop: 6,
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: COLORS.beige,
  },
  small: {
    marginTop: 2,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
});
