// Every text the interface shows exists in French and in Arabic. t() and tNested() fall back to
// the raw key when an entry is missing, so a typo such as t('resultTitle') showed "resultTitle"
// on the page instead of failing anywhere. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { translations } from '../src/lib/i18n.ts';

const SRC = new URL('../src/', import.meta.url).pathname;
const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'ui' ? [] : sources(join(dir, e.name)))
      : /\.tsx?$/.test(e.name) ? [readFileSync(join(dir, e.name), 'utf8')] : []);
const code = sources(SRC).join('\n');
const ARABIC = /[\u0600-\u06FF]/;

type Entry = { fr?: unknown; ar?: unknown };
const isEntry = (v: unknown): v is Entry => typeof v === 'object' && v !== null && ('fr' in v || 'ar' in v);

test('every translation has non-empty French and Arabic text, the Arabic in Arabic letters', () => {
  const check = (path: string, entry: Entry) => {
    assert.ok(typeof entry.fr === 'string' && entry.fr.trim(), `${path}.fr is missing or empty`);
    assert.ok(typeof entry.ar === 'string' && entry.ar.trim(), `${path}.ar is missing or empty`);
    assert.match(entry.ar as string, ARABIC, `${path}.ar holds no Arabic`);
  };
  for (const [key, value] of Object.entries(translations)) {
    if (isEntry(value)) check(key, value);
    else for (const [sub, entry] of Object.entries(value as Record<string, Entry>)) check(`${key}.${sub}`, entry);
  }
});

test("every key the interface passes to t() or tNested() is translated", () => {
  const keys = new Set([
    ...[...code.matchAll(/\bt\(\s*'([A-Za-z0-9_]+)'/g)].map((m) => m[1]),
    // keys kept in a list and passed later, e.g. titleKey: 'feature1Title' as const
    ...[...code.matchAll(/Key:\s*'([A-Za-z0-9_]+)'/g)].map((m) => m[1]),
  ]);
  assert.ok(keys.size > 20, 'found the keys used in src');
  for (const key of keys) {
    assert.ok(isEntry((translations as Record<string, unknown>)[key]), `t('${key}') has no translation`);
  }
});

test('every profile, need and country the assistant offers has a label', () => {
  const assistant = readFileSync(join(SRC, 'pages/Assistant.tsx'), 'utf8');
  const listed = (name: string) => {
    const m = new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`).exec(assistant);
    assert.ok(m, `${name} not found in Assistant.tsx`);
    return [...m[1].matchAll(/(?:key: )?'([A-Za-z_]+)'/g)].map((x) => x[1]);
  };
  for (const [list, group] of [['profileOptions', 'profiles'], ['categoryOptions', 'categories'],
    ['countryOptions', 'countries']] as const) {
    const keys = listed(list);
    assert.ok(keys.length > 0, list);
    for (const key of keys) {
      assert.ok(isEntry((translations[group] as Record<string, unknown>)[key]), `${group}.${key} has no label`);
    }
  }
});
