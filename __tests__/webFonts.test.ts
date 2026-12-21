/**
 * @jest-environment node
 */
// Web ships icon fonts cut down to the glyphs the source names, and only two icon
// families (metro.config.js, scripts/fonts/build-web-fonts.mjs). Both fail
// silently — a blank icon, or an undefined component — and only on web, so these
// tests are what stops a new icon shipping broken.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('web icon fonts', () => {
  it('cover every icon named in source (if this fails, run: yarn fonts:web)', () => {
    const out = execFileSync('node', ['scripts/fonts/build-web-fonts.mjs', '--check'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(out).toContain('cover every icon');
  });

  it('provide every icon family the app imports', () => {
    const stub = fs.readFileSync(path.join(ROOT, 'src/web-stubs/VectorIcons.js'), 'utf8');
    const provided = [...stub.matchAll(/default as (\w+)/g)].map((m) => m[1]);
    const imported = new Set<string>();
    for (const file of [...sources(path.join(ROOT, 'app')), ...sources(path.join(ROOT, 'src'))]) {
      const text = fs.readFileSync(file, 'utf8');
      for (const m of text.matchAll(/import \{([^}]*)\} from '@expo\/vector-icons'/g)) {
        for (const name of m[1].split(',')) {
          const clean = name.replace(/^\s*type\s+/, '').trim();
          if (clean) imported.add(clean);
        }
      }
    }
    expect(imported.size).toBeGreaterThan(0);
    expect([...imported].filter((n) => !provided.includes(n))).toEqual([]);
  });
});
