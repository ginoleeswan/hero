// Web only: biography HTML → the same HTML with images that load on demand, at the
// size they are drawn. Native renders its own images (components/biography).
//
// A long biography carries ~100 images. Injected as they come, every one was
// fetched at page load, and each at full resolution: `useBiography` drops
// ComicVine's `sizes`, and without it a browser assumes an image fills the window
// and picks the largest `srcset` entry. Hulk's page downloaded 39 MB.

/** Widths the stylesheet in app/biography/[id].web.tsx draws at: full column on a
 *  phone, a floated figure beside the text otherwise. */
const SIZES_FLOATED = '(max-width: 600px) 100vw, 342px';
const SIZES_FULL = '(max-width: 860px) 100vw, 812px';

const IMAGE_BOX =
  /(<figure\b[^>]*>\s*)?(<a\b[^>]*\bclass="[^"]*\bfluid-height\b[^"]*"[^>]*>\s*)<img\b/gi;

export function lazyBiographyImages(html: string): string {
  const boxed = html.replace(IMAGE_BOX, (_match, figure: string = '', anchor: string) => {
    const floated = /\bdata-align="(?:left|right)"/i.test(figure);
    // ComicVine states each image's shape as the anchor's padding. Repeating it on
    // the image reserves the space, so text does not move as images arrive and a
    // jump to a heading lands where it should.
    const ratio = anchor.match(/padding-bottom:\s*([\d.]+)%/i)?.[1];
    const style = ratio ? ` style="aspect-ratio:auto 100 / ${ratio}"` : '';
    return `${figure}${anchor}<img sizes="${floated ? SIZES_FLOATED : SIZES_FULL}"${style}`;
  });
  return boxed.replace(/<img\b/gi, '<img loading="lazy" decoding="async"');
}
