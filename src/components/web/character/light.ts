// The light behind somebody: what they were painted on, or the colour their page already is.
import type { Light } from '../../../lib/debate/light';
import { lampOf } from '../../../lib/profile/stage';
import { groundOf } from '../../../lib/profile/star';
import { PLAIN_TINT } from '../../../lib/clash/clash';

export function lightFor(id: string, accent: string): Light {
  const ground = groundOf(id);
  return lampOf(ground === PLAIN_TINT ? accent : ground);
}
