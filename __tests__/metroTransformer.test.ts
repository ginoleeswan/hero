/**
 * @jest-environment node
 */
// metro.transformer.js decides, per file, whether a screen is compiled to an
// empty stub on web. Getting that wrong in the "stub" direction blanks a web
// route, so the classifier is pinned against the real app/ directory.
import fs from 'fs';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- the transformer is a CommonJS Metro module, not part of the app's import graph
const transformer = require('../metro.transformer.js') as {
  isNativeTwin: (filename: string) => boolean;
  precisionFor: (svg: string) => number;
  tuneSvg: (svg: string) => string;
};

const root = path.resolve(__dirname, '..');
const app = (p: string) => path.join(root, 'app', p);

describe('isNativeTwin', () => {
  it('flags a native screen that has a .web twin', () => {
    expect(fs.existsSync(app('(tabs)/explore.web.tsx'))).toBe(true);
    expect(transformer.isNativeTwin(app('(tabs)/explore.tsx'))).toBe(true);
    expect(transformer.isNativeTwin(app('character/[id].tsx'))).toBe(true);
    // The landing page is the web's; the app goes straight to Explore.
    expect(transformer.isNativeTwin(app('index.tsx'))).toBe(true);
  });

  it('never flags the .web file itself', () => {
    expect(transformer.isNativeTwin(app('(tabs)/explore.web.tsx'))).toBe(false);
  });

  it('leaves a screen with no .web twin alone — web renders that file', () => {
    expect(fs.existsSync(app('issue/[id].web.tsx'))).toBe(false);
    expect(transformer.isNativeTwin(app('issue/[id].tsx'))).toBe(false);
  });

  it('ignores files outside app/, even with a .web sibling', () => {
    const outside = path.join(root, 'src/components/ui/LogoLoader.tsx');
    expect(fs.existsSync(path.join(root, 'src/components/ui/LogoLoader.web.tsx'))).toBe(true);
    expect(transformer.isNativeTwin(outside)).toBe(false);
  });

  it('accepts the project-relative paths Metro passes', () => {
    expect(transformer.isNativeTwin('app/(tabs)/explore.tsx')).toBe(true);
  });
});

describe('SVG precision', () => {
  const svg = (vb: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"/>`;

  it('keeps a step at or under 1/5000 of the viewBox', () => {
    expect(transformer.precisionFor(svg('0 0 2071.875 1393.75'))).toBe(1);
    expect(transformer.precisionFor(svg('0 0 340 120'))).toBe(2);
    expect(transformer.precisionFor(svg('0 0 24 24'))).toBe(3);
    expect(transformer.precisionFor(svg('0 0 6000 3000'))).toBe(0);
  });

  it('falls back to 3 decimals without a usable viewBox', () => {
    expect(transformer.precisionFor('<svg xmlns="http://www.w3.org/2000/svg"/>')).toBe(3);
  });

  it('keeps the viewBox and passes an SVG it cannot optimise through unchanged', () => {
    const tuned = transformer.tuneSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 1000"><path d="M10.123456 20.987654L30.5 40.25z"/></svg>',
    );
    expect(tuned).toContain('viewBox="0 0 2000 1000"');
    expect(tuned).toMatch(/m10\.1[\s,]21\b/i);
    const broken = '<svg viewBox="0 0 10 10"><path d="M1 1 S"/>';
    expect(transformer.tuneSvg(broken)).toBe(broken);
  });
});
