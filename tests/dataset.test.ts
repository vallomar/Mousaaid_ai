// Checks that every value in the services dataset can be shown in both
// languages, and that service links are safe to open. A new service with a
// misspelt category or country would otherwise show its raw key (for example
// "aide_social") on the result card. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { translations } from '../src/lib/i18n.ts';
import type { PublicService } from '../src/lib/matcher.ts';

const services: PublicService[] = JSON.parse(
  readFileSync(new URL('../src/data/services_publics.json', import.meta.url), 'utf8'),
);

function assertTranslated(group: keyof typeof translations, key: string, where: string) {
  const entry = (translations[group] as Record<string, { fr?: string; ar?: string }>)[key];
  assert.ok(entry, `${where}: no ${String(group)} translation for "${key}"`);
  assert.ok(entry.fr && entry.ar, `${where}: "${key}" needs both fr and ar`);
}

test('every category, profile, type and country has a French and Arabic label', () => {
  for (const s of services) {
    s.categories.forEach((c) => assertTranslated('categories', c, s.id));
    s.target_profiles.forEach((p) => assertTranslated('profiles', p, s.id));
    assertTranslated('serviceTypes', s.type, s.id);
    assertTranslated('countries', s.country, s.id);
  }
});

test('every service has French and Arabic text', () => {
  for (const s of services) {
    for (const k of ['name_fr', 'name_ar', 'description_fr', 'description_ar'] as const) {
      assert.ok(s[k].trim().length > 0, `${s.id}.${k} is empty`);
    }
    assert.match(s.name_ar + s.description_ar, /[\u0600-\u06FF]/, `${s.id}: Arabic fields hold no Arabic`);
  }
});

test('links are empty or https', () => {
  for (const s of services) {
    if (s.link) assert.match(s.link, /^https:\/\/[^\s/]+\.[^\s/]+/, `${s.id}.link`);
  }
});

test('every service comes first when searched by its own name, in French and in Arabic', async () => {
  // A new service whose name is drowned out by another's keywords would be hard to find;
  // this catches it when the service is added, not when a user cannot find it.
  const { matchServices } = await import('../src/lib/matcher.ts');
  const criteria = { profile: '', needType: '', country: '', isOnline: true };
  for (const s of services) {
    for (const k of ['name_fr', 'name_ar'] as const) {
      const top = matchServices(services, { ...criteria, query: s[k] }, 1)[0];
      assert.equal(top?.id, s.id, `searching "${s[k]}" (${s.id}.${k}) puts ${top?.id} first`);
    }
  }
});
