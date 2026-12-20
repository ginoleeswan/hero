// Metro babel transformer: react-native-svg-transformer (SVG → component, then
// Expo's babel transformer for everything else), plus one web-only rule.
//
// On WEB, the native twin of a `.web.tsx` screen (`app/foo.tsx` beside
// `app/foo.web.tsx`) compiles to an empty stub.
//
// Why: expo-router's route context is a require.context over app/, and Metro
// does not filter a require.context by platform, so the web build contains the
// native twins too. Web never renders them (the router prefers `.web`), but
// with async routes on, any component BOTH twins import counts as shared, and
// Metro hoists shared modules into one `__common` chunk every page downloads.
// The twins alone made that chunk several MB.
//
// The twin can't simply be left out of the context: expo-router throws when a
// `.web.tsx` has no plain sibling. A stub keeps the sibling and drops its
// imports. Native builds are untouched.
//
// On EVERY platform, an SVG's coordinates are rounded to the precision its
// size needs before svgr sees it. svgr's built-in SVGO pass keeps 3 decimals
// everywhere, which for a traced logo with a 2000-unit viewBox is a thousandth
// of a pixel at any size we draw it. Rounding to 1/5000 of the viewBox keeps
// every point within 0.1 px at a 500 px render and cut the brand logos'
// bundle cost by ~30%. The files on disk keep full precision for editing.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { optimize } = require('svgo');
const svgTransformer = require('react-native-svg-transformer/expo');
const expoTransformer = require('@expo/metro-config/babel-transformer');

const APP_DIR = path.join(__dirname, 'app');
const STUB = `// native-only screen; web renders its .web twin
export default function NativeOnlyScreen() {
  return null;
}
`;

// The same overrides react-native-svg-transformer gives SVGO (keep viewBox,
// unknown attributes and colours as written — tinting depends on them).
const SVGO_PRESET = {
  name: 'preset-default',
  params: {
    overrides: {
      inlineStyles: { onlyMatchedOnce: false },
      removeViewBox: false,
      removeUnknownsAndDefaults: false,
      convertColors: false,
    },
  },
};

/** Decimals that keep a step at or under 1/5000 of the viewBox's longer side. */
function precisionFor(svg) {
  const vb = svg.match(/viewBox\s*=\s*["']([^"']+)["']/);
  const dims = vb
    ? vb[1]
        .trim()
        .split(/[\s,]+/)
        .map(Number)
    : [];
  const span = Math.max(dims[2] || 0, dims[3] || 0);
  if (!Number.isFinite(span) || span <= 0) return 3;
  return Math.max(0, Math.min(3, Math.ceil(Math.log10(5000 / span))));
}

function tuneSvg(svg) {
  try {
    return optimize(svg, {
      multipass: true,
      floatPrecision: precisionFor(svg),
      plugins: [SVGO_PRESET],
    }).data;
  } catch {
    // SVGO throws on a few malformed paths. Pass the file through untouched;
    // svgr's own SVGO pass handles it exactly as it did before this existed.
    return svg;
  }
}

function isNativeTwin(filename) {
  const abs = path.resolve(__dirname, filename);
  if (!abs.startsWith(APP_DIR + path.sep)) return false;
  if (/\.(web|native|ios|android)\.[tj]sx?$/.test(abs)) return false;
  const m = abs.match(/^(.*)\.([tj]sx?)$/);
  return Boolean(m) && fs.existsSync(`${m[1]}.web.${m[2]}`);
}

/** Every native twin, so adding or deleting a `.web` file busts the cache. */
function twinList(dir = APP_DIR) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return twinList(p);
      return isNativeTwin(p) ? [path.relative(APP_DIR, p)] : [];
    })
    .sort();
}

module.exports.transform = (params) => {
  if (params.options.platform === 'web' && isNativeTwin(params.filename)) {
    return svgTransformer.transform({ ...params, src: STUB });
  }
  if (params.filename.endsWith('.svg')) {
    return svgTransformer.transform({ ...params, src: tuneSvg(params.src) });
  }
  return svgTransformer.transform(params);
};

module.exports.getCacheKey = (...args) =>
  crypto
    .createHash('sha1')
    .update(expoTransformer.getCacheKey ? expoTransformer.getCacheKey(...args) : '')
    .update(fs.readFileSync(__filename))
    .update(twinList().join('\n'))
    .digest('hex');

module.exports.isNativeTwin = isNativeTwin;
module.exports.tuneSvg = tuneSvg;
module.exports.precisionFor = precisionFor;
