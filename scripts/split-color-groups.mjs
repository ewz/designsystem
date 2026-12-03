// Splits the generated "Color" theme group into several groups, so each Figma
// collection stays under the mode limit. Run AFTER the designsystemet CLI,
// because the CLI regenerates $themes.json (and resets the group to "Color").
//
// Usage: node scripts/split-color-groups.mjs [path/to/$themes.json] [maxModes]
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2] ?? 'designsystemet/design-tokens/$themes.json';
const maxModes = Number(process.argv[3] ?? 9); // keep 1 below your plan limit (Pro 10, Org 20, Ent 40)

// Themes that should always sit together in the first collection.
const core = ['default', 'neutral', 'info', 'success', 'warning', 'danger'];

const themes = JSON.parse(readFileSync(file, 'utf8'));
const isColor = (t) => t.group === 'Color' || /^Color \d+$/.test(t.group ?? '');
const colorThemes = themes.filter(isColor);

const byName = new Map(colorThemes.map((t) => [t.name, t]));
const first = core.filter((n) => byName.has(n)).map((n) => byName.get(n));
const rest = colorThemes
  .filter((t) => !core.includes(t.name))
  .sort((a, b) => a.name.localeCompare(b.name)); // alphabetical, stable between runs

const ordered = [...first, ...rest];
ordered.forEach((t, i) => {
  t.group = `Color ${Math.floor(i / maxModes) + 1}`;
});

// Keep themes of the same group next to each other in the file.
const others = themes.filter((t) => !isColor(t));
writeFileSync(file, JSON.stringify([...others, ...ordered], null, 2) + '\n');

const groups = new Set(ordered.map((t) => t.group));
console.log(`${ordered.length} color themes -> ${groups.size} groups (max ${maxModes} modes each)`);