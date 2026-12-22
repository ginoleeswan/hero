// The canvases the packet scene is dressed with: the painting cropped to sit
// inside the foil, the print on the front, and the paper on the back of a
// sticker. Drawn once per packet, in the browser (or the native webview).
import { MARK_PATH } from '../../../constants/brandMark';
import { WORDMARK_PATH, WORDMARK_VIEW_H } from '../../../constants/logo';
import { pictureBackupInScene } from '../../../lib/pictureBackup';
import { PACKET_H, PACKET_W } from './shaders';

const INK = '#10242d';
/** The painting inside the packet, in pixels. 1 x 1.32 scene units. */
const CARD = { w: 900, h: 1188 };
/** The mark's own artboard centre and width (see MARK_VIEWBOX). */
const MARK = { cx: 513, cy: 518, w: 907 };

const load = (src: string): Promise<HTMLImageElement> =>
  new Promise((ok, no) => {
    const img = new Image();
    // Cloudinary answers with Access-Control-Allow-Origin: *, which WebGL needs.
    img.crossOrigin = 'anonymous';
    img.onload = () => ok(img);
    img.onerror = () => no(new Error('image failed to load'));
    img.src = src;
  });

export const loadImage = (src: string): Promise<HTMLImageElement> =>
  load(src).catch((err: unknown) => {
    const other = pictureBackupInScene(src);
    if (!other) throw err;
    return load(other);
  });

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('no 2d canvas');
  return { canvas, g };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Fill the card with the painting, face a little above the middle. */
export function cropPainting(
  img: HTMLImageElement,
  face: [number, number, number, number],
  trim: [number, number, number, number] = [0, 0, 1, 1],
) {
  const { canvas, g } = surface(CARD.w, CARD.h);
  const sx = trim[0] * img.width;
  const sy = trim[1] * img.height;
  const sw = trim[2] * img.width;
  const sh = trim[3] * img.height;
  const k = Math.max(CARD.w / sw, CARD.h / sh);
  const faceX = (face[0] + face[2] / 2) * img.width - sx;
  const faceY = (face[1] + face[3] / 2) * img.height - sy;
  const x = clamp(CARD.w * 0.5 - faceX * k, CARD.w - sw * k, 0);
  const y = clamp(CARD.h * 0.44 - faceY * k, CARD.h - sh * k, 0);
  g.drawImage(img, sx, sy, sw, sh, x, y, sw * k, sh * k);
  return {
    canvas,
    face: { x: (x + faceX * k) / CARD.w - 0.5, y: 0.66 - ((y + faceY * k) / CARD.h) * 1.32 },
  };
}

/** What is printed on the foil: the mask, large, and the wordmark under it. */
export function drawPrint() {
  const w = 1024;
  const { canvas, g } = surface(w, (w * PACKET_H) / PACKET_W);
  const unit = w / PACKET_W;
  g.fillStyle = INK;
  g.save();
  g.translate(w / 2, canvas.height / 2 - 0.085 * unit);
  g.scale((0.7 * unit) / MARK.w, (0.7 * unit) / MARK.w);
  g.translate(-MARK.cx, -MARK.cy);
  g.fill(new Path2D(MARK_PATH));
  g.restore();
  const k = (0.27 * unit) / 1000;
  g.save();
  g.translate(w / 2 - 500 * k, canvas.height / 2 - 0.652 * unit - (WORDMARK_VIEW_H * k) / 2);
  g.scale(k, k);
  g.fill(new Path2D(WORDMARK_PATH));
  g.restore();
  return canvas;
}

/** Backing paper: a repeat of the mask, the way sticker stock is printed. */
export function drawBacking() {
  const { canvas, g } = surface(512, 512);
  const mark = new Path2D(MARK_PATH);
  g.fillStyle = '#f6f0e4';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#ded3bf';
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 8; j++) {
      g.save();
      g.translate(i * 128 + (j % 2 ? 64 : 0) + 32, j * 64 + 32);
      g.rotate(-0.5);
      g.scale(0.06, 0.06);
      g.translate(-MARK.cx, -MARK.cy);
      g.fill(mark);
      g.restore();
    }
  }
  return canvas;
}

/** A sticker as a canvas, so its alpha can be read for hit tests. Its longest side is
 *  its own, or `most` if that is less. */
export function toCanvas(img: HTMLImageElement, most: number) {
  const k = Math.min(1, most / Math.max(img.width, img.height));
  const { canvas, g } = surface(img.width * k, img.height * k);
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}
