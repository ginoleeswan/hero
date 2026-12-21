// React Native's Alert does nothing on web (react-native-web ships an empty
// function), so a web screen that uses it has a button that silently fails.
// Web screens use ConfirmSheet and the toast instead.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');

function webSources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return webSources(full);
    const webOnly = /\.web\.tsx?$/.test(entry.name) || full.includes('/components/web/');
    return webOnly && /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

it('no web-only file calls Alert.alert', () => {
  const files = [...webSources(path.join(ROOT, 'app')), ...webSources(path.join(ROOT, 'src'))];
  expect(files.length).toBeGreaterThan(20);
  const offenders = files.filter((f) => fs.readFileSync(f, 'utf8').includes('Alert.alert('));
  expect(offenders.map((f) => path.relative(ROOT, f))).toEqual([]);
});
