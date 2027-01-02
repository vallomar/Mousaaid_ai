// Unit tests for the rule-based matcher. Run with: npm test
// (Node 22.18+ runs TypeScript files directly, so no extra packages are needed.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  matchServices,
  normalizeText,
  getCategories,
  getProfiles,
  type PublicService,
  type SearchCriteria,
} from '../src/lib/matcher.ts';

const services: PublicService[] = JSON.parse(
  readFileSync(new URL('../src/data/services_publics.json', import.meta.url), 'utf8'),
);

const base: SearchCriteria = { profile: '', needType: '', query: '', country: '', isOnline: true };
const ids = (r: { id: string }[]) => r.map((s) => s.id);

test('dataset: every service has the fields the matcher relies on', () => {
  const seen = new Set<string>();
  for (const s of services) {
    assert.ok(!seen.has(s.id), `duplicate id ${s.id}`);
    seen.add(s.id);
    for (const k of ['keywords_fr', 'keywords_ar', 'categories', 'target_profiles'] as const) {
      assert.ok(Array.isArray(s[k]) && s[k].length > 0, `${s.id}.${k} must be a non-empty list`);
    }
    assert.ok(['low', 'medium', 'high'].includes(s.bandwidth_level), `${s.id}.bandwidth_level`);
    assert.equal(typeof s.requires_online, 'boolean', `${s.id}.requires_online`);
  }
});

test('French keyword finds the birth certificate service first', () => {
  const r = matchServices(services, { ...base, query: 'acte de naissance' });
  assert.equal(r[0].id, 'srv-001');
});

test('accents in the query do not matter', () => {
  const plain = ids(matchServices(services, { ...base, query: 'identite' }));
  const accented = ids(matchServices(services, { ...base, query: 'identité' }));
  assert.deepEqual(plain, accented);
  assert.equal(plain[0], 'srv-002');
});

test('Arabic keyword finds the ID card service first', () => {
  const r = matchServices(services, { ...base, query: 'بطاقة هوية' });
  assert.equal(r[0].id, 'srv-002');
});

test('Arabic is matched however the user spells it', () => {
  // ta marbuta typed as ha, short vowels, tatweel
  for (const q of ['هويه', 'بِطَاقَة', 'بطــاقة']) {
    assert.equal(matchServices(services, { ...base, query: q })[0]?.id, 'srv-002', q);
  }
  // hamza left out: "اجر" must still find "أجر" (labour rights)
  assert.ok(ids(matchServices(services, { ...base, query: 'اجر' })).includes('srv-008'));
});

test('normalizeText folds Arabic letter variants', () => {
  assert.equal(normalizeText('أَجْر'), normalizeText('اجر'));
  assert.equal(normalizeText('هوية'), normalizeText('هويه'));
  assert.equal(normalizeText('مستشفى'), normalizeText('مستشفي'));
  assert.equal(normalizeText('Identité'), 'identite');
});

test('a keyword hidden inside another word does not count as a match', () => {
  // "cin" (CIN) sits inside "médecine"; the ID card must not come first.
  const health = ids(matchServices(services, { ...base, query: 'médecine' }, 2));
  assert.deepEqual(health.sort(), ['srv-013', 'srv-020']);
  // "bourse" sits inside "remboursement" (health insurance keyword).
  const r = matchServices(services, { ...base, query: 'bourse' });
  assert.equal(r[0].id, 'srv-005');
  assert.ok(r[0].score - (r[1]?.score ?? 0) >= 30);
});

test('plurals and the Arabic article still match', () => {
  assert.equal(matchServices(services, { ...base, query: 'cartes' })[0].id, 'srv-002');
  assert.equal(matchServices(services, { ...base, query: 'médecins' })[0].id, 'srv-020');
  assert.equal(matchServices(services, { ...base, query: 'الهوية' })[0].id, 'srv-002');
  assert.equal(matchServices(services, { ...base, query: 'بالبطاقة' })[0].id, 'srv-002');
});

test('results are sorted by score and capped at maxResults', () => {
  const r = matchServices(services, { ...base, query: 'carte', profile: 'citoyen' }, 3);
  assert.ok(r.length <= 3);
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].score >= r[i].score);
});

test('offline users see services that work offline before online-only ones', () => {
  const r = matchServices(services, { ...base, isOnline: false }, services.length);
  assert.ok(r.length > 0);
  assert.equal(r[0].requires_online, false);
});

test('getCategories and getProfiles return sorted unique values', () => {
  for (const list of [getCategories(services), getProfiles(services)]) {
    assert.deepEqual(list, [...new Set(list)].sort());
    assert.ok(list.length > 0);
  }
});

test('name and description only match at the start of a word', () => {
  // srv-013's description says "remboursement"; a search for "bourse" must
  // give it nothing at all, not the +10 a substring match used to give.
  const health = matchServices(services, { ...base, query: 'bourse' }, 20).find((s) => s.id === 'srv-013');
  assert.equal(health, undefined);
  // A phrase from the start of a name still earns the name bonus.
  const card = matchServices(services, { ...base, query: "carte d'identité" })[0];
  assert.equal(card.id, 'srv-002');
  assert.ok(card.score >= 45, `score ${card.score}`);
});

test('the job-seeker service is found by its new and old names', () => {
  for (const q of ['France Travail', 'pôle emploi', 'pole emploi']) {
    assert.equal(matchServices(services, { ...base, query: q })[0]?.id, 'srv-007', q);
  }
});

test('the Arabic article does not hide a name or description match', () => {
  // "تعريف" must get the same name + description bonus as "بطاقة التعريف" does,
  // and "وطنية" (only in the name, as "الوطنية") must find the ID card at all.
  const score = (q: string) => matchServices(services, { ...base, query: q }).find((s) => s.id === 'srv-002')?.score ?? 0;
  assert.equal(score('تعريف'), score('التعريف'));
  assert.ok(score('تعريف') > 35, 'name and description bonus missing');
  assert.equal(matchServices(services, { ...base, query: 'وطنية' })[0]?.id, 'srv-002');
  assert.equal(matchServices(services, { ...base, query: 'البلدية' })[0]?.id, 'srv-001');
});

test('"ALL" countries is no preference, so country-only services are not pushed down', () => {
  const fr = services.find((s) => s.country === 'FR')!;
  const intl = services.find((s) => s.country === 'ALL')!;
  const scoreOf = (country: string, id: string) =>
    matchServices(services, { ...base, country }, services.length).find((s) => s.id === id)?.score ?? 0;
  assert.equal(scoreOf('ALL', fr.id), scoreOf('', fr.id));
  assert.equal(scoreOf('ALL', intl.id), scoreOf('', intl.id));
  // a real country still favours its own services, then international ones
  assert.equal(scoreOf('FR', fr.id) - scoreOf('', fr.id), 10);
  assert.equal(scoreOf('FR', intl.id) - scoreOf('', intl.id), 5);
});

test('a search that matches nothing lists nothing, not every low-bandwidth service', () => {
  assert.deepEqual(matchServices(services, { ...base, query: 'xyzzy' }), []);
  // only the passport service matches; offline, country and bandwidth bonuses
  // must not pull unrelated services in after it
  const r = matchServices(services, { ...base, query: 'passeport', country: 'MR', isOnline: false });
  assert.ok(r.length >= 1);
  for (const s of r) {
    const text = normalizeText([s.name_fr, s.description_fr, ...s.keywords_fr].join(' '));
    assert.match(text, /passeport/, `${s.id} does not mention a passport`);
  }
  // with no criteria at all the list is still offered (sorted by the bonuses)
  assert.ok(matchServices(services, base).length > 0);
});

test('the article written as لل (for the) is ignored like ال', () => {
  // srv-006 is named "المساعدة الاجتماعية للعائلات"
  for (const q of ['عائلات', 'العائلات', 'للعائلات']) {
    assert.equal(matchServices(services, { ...base, query: q })[0]?.id, 'srv-006', q);
  }
});

test('question words and filler do not lower the score of a match', () => {
  const score = (query: string) => matchServices(services, { ...base, query })
    .find((s) => s.id === 'srv-002')?.score ?? 0;
  assert.equal(score('comment faire une carte identité ?'), score('carte identité'));
  assert.equal(score('كيف احصل على بطاقة هوية'), score('بطاقة هوية'));
  // a query made only of filler matches nothing
  assert.deepEqual(matchServices(services, { ...base, query: 'comment faire pour' }), []);
});

test('Arabic punctuation is ignored like Latin punctuation', () => {
  assert.equal(normalizeText('هوية؟').trim(), normalizeText('هوية'));
  assert.deepEqual(normalizeText('جواز،هوية').split(/\s+/), ['جواز', 'هويه']);
  // A question typed with ؟ finds the same first service as without it.
  const plain = matchServices(services, { ...base, query: 'بطاقة التعريف' });
  const asked = matchServices(services, { ...base, query: 'بطاقة التعريف؟' });
  assert.equal(asked[0].id, plain[0].id);
  assert.equal(asked[0].score, plain[0].score);
});

test('Persian keyboard letters ی and ک match ي and ك', () => {
  assert.equal(normalizeText('مدرسی'), normalizeText('مدرسي'));
  assert.equal(normalizeText('کتاب'), normalizeText('كتاب'));
  // An Arabic keyword typed on a Persian keyboard finds the same service.
  const word = services.flatMap((s) => s.keywords_ar).find((k) => /[يك]/.test(k))!;
  const persian = word.replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  assert.notEqual(persian, word);
  assert.deepEqual(ids(matchServices(services, { ...base, query: persian })), ids(matchServices(services, { ...base, query: word })));
});

test('a maxResults below 1 returns nothing, not all but the last service', () => {
  const criteria = { ...base, needType: 'documents' };
  const all = matchServices(services, criteria, 100);
  assert.ok(all.length > 2);
  assert.deepEqual(matchServices(services, criteria, 0), []);
  assert.deepEqual(matchServices(services, criteria, -1), []);
  assert.equal(matchServices(services, criteria, 2.7).length, 2);
  assert.equal(matchServices(services, criteria, Number.NaN).length, Math.min(5, all.length));
});

test('normalizeText spells out œ and æ instead of splitting the word', () => {
  assert.equal(normalizeText('Sœur'), 'soeur');
  assert.equal(normalizeText("main-d'Œuvre"), 'main d oeuvre');
  assert.equal(normalizeText('ex æquo'), 'ex aequo');
});

test('hamza on a seat matches the spelling without it (وثايق, مسوول)', () => {
  assert.equal(normalizeText('وثائق'), normalizeText('وثايق'));
  assert.equal(normalizeText('طوارئ'), normalizeText('طواري'));
  assert.equal(normalizeText('مسؤول'), normalizeText('مسوول'));
  const withHamza = ids(matchServices(services, { ...base, query: 'وثائق' }));
  assert.ok(withHamza.length > 0);
  assert.deepEqual(ids(matchServices(services, { ...base, query: 'وثايق' })), withHamza);
});

test('Arabic-Indic and Persian digits match 0-9', () => {
  assert.equal(normalizeText('١٥ ans'), '15 ans');
  assert.equal(normalizeText('۲۰۲۶'), '2026');
  assert.equal(normalizeText('0123456789'), normalizeText('٠١٢٣٤٥٦٧٨٩'));
});

test('text pasted from a PDF (presentation forms, ligatures) matches plain text', () => {
  assert.equal(normalizeText('ﺑﻄﺎﻗﺔ'), normalizeText('بطاقة'));
  assert.equal(normalizeText('ﻻ'), normalizeText('لا'));
  assert.equal(normalizeText('ﬁche'), 'fiche');
  assert.equal(normalizeText('ＣＡＲＴＥ'), 'carte');
  assert.deepEqual(ids(matchServices(services, { ...base, query: 'ﺑﻄﺎﻗﺔ' })), ids(matchServices(services, { ...base, query: 'بطاقة' })));
});

test('"how do I get" phrasing does not lower the score of the service words', () => {
  const plainAr = matchServices(services, { ...base, query: 'بطاقة التعريف' })[0];
  const askedAr = matchServices(services, { ...base, query: 'كيفية الحصول على بطاقة التعريف' })[0];
  assert.equal(askedAr.id, plainAr.id);
  assert.ok(askedAr.score >= 30, `score ${askedAr.score}`);
  const plainFr = matchServices(services, { ...base, query: "carte d'identité" })[0];
  const askedFr = matchServices(services, { ...base, query: "comment obtenir une carte d'identité" })[0];
  assert.equal(askedFr.id, plainFr.id);
  assert.ok(askedFr.score >= 30, `score ${askedFr.score}`);
});

test('criteria with a field left out do not throw', () => {
  const partial = { needType: 'documents', country: '', isOnline: true } as unknown as SearchCriteria;
  assert.deepEqual(ids(matchServices(services, partial)), ids(matchServices(services, { ...base, needType: 'documents' })));
  const nothing = { isOnline: true } as unknown as SearchCriteria;
  assert.equal(matchServices(services, nothing).length, 5);
});

test('a query of only one- or two-letter words does not match every service', () => {
  for (const q of ['a', 'de', 'la', 'ca', 'في']) {
    assert.deepEqual(ids(matchServices(services, { ...base, query: q }, 20)), [], JSON.stringify(q));
  }
  // a short word next to a real one still works
  assert.equal(matchServices(services, { ...base, query: 'acte de naissance' })[0].id, 'srv-001');
});

test('a missing isOnline means online, not offline', () => {
  const noFlag = { needType: 'documents', query: '', profile: '', country: '' } as unknown as SearchCriteria;
  const online = matchServices(services, { ...base, needType: 'documents' }, 20);
  assert.deepEqual(matchServices(services, noFlag, 20).map((s) => [s.id, s.score]), online.map((s) => [s.id, s.score]));
  // offline still has to be asked for with isOnline: false
  const offline = matchServices(services, { ...base, needType: 'documents', isOnline: false }, 20);
  assert.notDeepEqual(offline.map((s) => s.score), online.map((s) => s.score));
});

test('greetings, thanks and "I am looking for" do not lower the score', () => {
  // Compared with the same words in an order that is not a phrase of the name, so only the
  // keyword share differs: the filler words used to cut it in half (35 -> 17).
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  const plain = top('carte identité');
  const chatty = top('Bonjour, je cherche une carte identité, merci');
  assert.equal(chatty.id, plain.id);
  assert.equal(chatty.score, plain.score);
  // the same words in the same order: the filler around them no longer hides the name either
  const ar = top('بطاقة تعريف');
  const arChatty = top('مرحبا، أحتاج بطاقة تعريف، شكرا');
  assert.equal(arChatty.id, ar.id);
  assert.equal(arChatty.score, ar.score);
});

test('Maghrebi and Hassaniya letters ڭ ݣ ڨ ڤ are folded', () => {
  assert.equal(normalizeText('ݣنصلية'), normalizeText('قنصلية'));
  assert.equal(normalizeText('ڭضاء ڨضاء'), normalizeText('قضاء قضاء'));
  assert.equal(normalizeText('ڤيزا'), normalizeText('فيزا'));
  // ݣ is outside the Arabic block and used to become a space, splitting the word
  assert.doesNotMatch(normalizeText('ݣنصلية'), /\s/);
  const typed = matchServices(services, { ...base, query: 'ݣنصلية' });
  const standard = matchServices(services, { ...base, query: 'قنصلية' });
  assert.ok(standard.length > 0);
  assert.deepEqual(ids(typed), ids(standard));
});

test('Hassaniya and Darija question words do not lower the score', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  const plain = top('بطاقة تعريف');
  for (const q of ['كيفاش نبغي بطاقة تعريف', 'شنهو نحتاج بطاقة تعريف', 'وين بغيت بطاقة تعريف']) {
    const chatty = top(q);
    assert.equal(chatty.id, plain.id, q);
    assert.equal(chatty.score, plain.score, q);
  }
  // only the filler words: nothing is looked for, so nothing comes back
  assert.deepEqual(matchServices(services, { ...base, query: 'كيفاش نبغي' }), []);
});

test('Darija and Hassaniya filler (واش, باش, ديال, نقدر, ندير) does not lower the score', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  const plain = top('بطاقة تعريف');
  for (const q of ['واش نقدر ندير بطاقة تعريف', 'باش نعمل بطاقة تعريف', 'بطاقة تعريف ديال', 'بطاقة تعريف متاع']) {
    const chatty = top(q);
    assert.equal(chatty.id, plain.id, q);
    assert.equal(chatty.score, plain.score, q);
  }
  assert.deepEqual(matchServices(services, { ...base, query: 'واش نقدر' }), []);
});

test('a long word with one typo still finds its service, a short one does not', () => {
  const top = (query: string) => ids(matchServices(services, { ...base, query }))[0];
  assert.equal(top('acte de naissence'), top('acte de naissance'), 'one wrong letter');
  assert.equal(top('passport'), top('passeport'), 'one missing letter (the English spelling)');
  assert.equal(top('passseport'), top('passeport'), 'one extra letter');
  // two letters off is another word
  assert.deepEqual(matchServices(services, { ...base, query: 'pasport' }), []);
  // short words keep needing the right letters: بطاقة (card) must not find بطالة (unemployment)
  const card = matchServices(services, { ...base, query: 'بطاقة' }, 20);
  const jobless = matchServices(services, { ...base, query: 'بطالة' }, 20);
  assert.ok(card.length > 0 && jobless.length > 0);
  assert.equal(ids(card).filter((id) => ids(jobless).includes(id)).length, 0);
});

test('a word with "and" (و) joined to it still matches', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  assert.equal(top('وجواز')?.id, top('جواز')?.id);
  assert.equal(top('وتجديد')?.id, top('تجديد')?.id);
  // both words of "passport and card" now count
  const both = matchServices(services, { ...base, query: 'جواز وبطاقة' }, 5);
  assert.ok(ids(both).includes(top('بطاقة').id), 'the card service is found too');
  assert.ok(both[0].score > 15);
  // a word that really begins with و keeps matching as it is
  assert.ok(matchServices(services, { ...base, query: 'وثائق' }).length > 0);
});

test('a question around the name of a service still gets the name bonus', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  const plain = top("carte d'identité nationale");
  for (const q of ["comment faire une carte d'identité nationale", "je cherche carte d'identité nationale",
    "bonjour, carte d'identité nationale merci"]) {
    assert.equal(top(q).id, plain.id, q);
    assert.equal(top(q).score, plain.score, q);
  }
  const ar = top('بطاقة التعريف الوطنية');
  assert.equal(top('كيف احصل على بطاقة التعريف الوطنية').score, ar.score);
  // filler alone still finds nothing
  assert.deepEqual(matchServices(services, { ...base, query: 'bonjour je cherche' }), []);
});

test('polite requests (s\'il vous plaît, من فضلك) do not lower the score', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  const plain = top('carte identité');
  for (const q of ["S'il vous plaît, carte identité", 'Pouvez-vous carte identité svp', 'carte identité si possible']) {
    assert.equal(top(q).id, plain.id, q);
    assert.equal(top(q).score, plain.score, q);
  }
  const ar = top('بطاقة تعريف');
  for (const q of ['من فضلك بطاقة تعريف', 'لو سمحت، هل يمكنني بطاقة تعريف', 'أبغي بطاقة تعريف', 'محتاج بطاقة تعريف']) {
    assert.equal(top(q).id, ar.id, q);
    assert.equal(top(q).score, ar.score, q);
  }
});

test('a word with ل, ب, ف or ك joined to it still matches', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  assert.equal(top('لتجديد جواز')?.id, top('تجديد جواز')?.id);
  // both words count, and the phrase "تجديد جواز" of the description is found, as without the ل
  assert.equal(top('لتجديد جواز')?.score, top('تجديد جواز')?.score);
  assert.equal(top('بجواز')?.id, top('جواز')?.id);
  assert.equal(top('لطفل')?.id, top('طفل')?.id);
  assert.equal(top('وللطفل')?.id, top('طفل')?.id, 'the article after و ل is still taken off');
  assert.equal(top('ولتجديد')?.id, top('تجديد')?.id, 'و and ل together');
  // a word that begins with one of these letters for real keeps matching as it is
  assert.equal(top('بطاقة')?.id, top('بطاقة تعريف')?.id);
});

test('a word with "my / your / his" after its ة (بطاقتي) still matches', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  for (const [q, plain] of [['بطاقتي', 'بطاقة'], ['شهادتك', 'شهادة'], ['منحتي', 'منحة'], ['لبطاقتي', 'بطاقة']]) {
    assert.ok(top(q), `${q} finds something`);
    assert.equal(top(q).id, top(plain).id, q);
  }
  // a word that only ends in ت with no ة behind it is left alone
  assert.equal(normalizeText('بيتي'), 'بيتي');
});

test('the feminine plural ات (بطاقات, شهادات) finds the singular', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  for (const [q, plain] of [['بطاقات', 'بطاقة'], ['شهادات', 'شهادة'], ['منحات', 'منحة'], ['والشهادات', 'شهادة']]) {
    assert.ok(top(q), `${q} finds something`);
    assert.equal(top(q).id, top(plain).id, q);
  }
});

test('a word typed twice counts once in the score', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  assert.equal(top('passeport passeport xyzzy').score, top('passeport xyzzy').score);
  assert.equal(top('xyzzy xyzzy passeport').score, top('passeport xyzzy').score);
  assert.equal(top('تعريف تعريف xyzzy').score, top('تعريف xyzzy').score);
});

test('French verbs (renouveler, inscrire, déclarer) and the French CNI find their service', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0]?.id;
  assert.equal(top('renouveler ma CNI'), 'srv-002');
  assert.equal(top('CNI'), 'srv-002');
  assert.equal(top('renouveler passeport'), 'srv-003');
  assert.equal(top("m'inscrire à l'université"), 'srv-004');
  assert.equal(top('déclarer mes revenus'), 'srv-016');
});

test('"information on", "the steps for" and "the procedure for" do not lower the score', () => {
  const top = (query: string) => matchServices(services, { ...base, query });
  const fr = top('passeport voyage')[0];
  for (const q of ['informations passeport voyage', 'démarches passeport voyage', 'procédure passeport voyage']) {
    assert.equal(top(q)[0].id, fr.id, q);
    assert.equal(top(q)[0].score, fr.score, q);
  }
  // إجراءات starts with أجر (wage) and used to bring in the labour-law service
  assert.deepEqual(ids(top('إجراءات جواز سفر')), ids(top('جواز سفر')));
  assert.deepEqual(ids(top('معلومات جواز سفر')), ids(top('جواز سفر')));
});

test('شهادة ميلاد, the Mashriq name of the birth certificate, finds it before the school certificate', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0]?.id;
  assert.equal(top('شهادة ميلاد'), 'srv-001');
  assert.equal(top('شهادة الميلاد'), 'srv-001');
  assert.equal(top('ميلاد'), 'srv-001');
  assert.equal(top('ولادة'), 'srv-001');
  // the school certificate is still what شهادة التمدرس asks for
  assert.equal(top('شهادة التمدرس'), 'srv-010');
});

test('the plural ضرائب (taxes) and ضريبة الدخل (income tax) find the tax declaration', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  // ضرائب is a broken plural: it does not start with ضريبة, so it found nothing
  for (const q of ['ضرائب', 'الضرائب', 'التصريح بالضرائب', 'ضريبة الدخل']) assert.equal(top(q)?.id, 'srv-016', q);
  assert.equal(top('ضريبة الدخل').score, top('ضريبة').score, 'الدخل is a word of the service too');
});

test('visa, تأشيرة and the spoken فيزا / ڤيزا find the consular services', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0]?.id;
  for (const q of ['visa', 'visas', 'تأشيرة', 'التأشيرة', 'فيزا', 'ڤيزا']) assert.equal(top(q), 'srv-019', q);
  // the passport still comes first for a passport
  assert.equal(top('passeport'), 'srv-003');
});

test('allocations familiales, the CAF, العائلية and أسرة find the family aid with every word matched', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  // familiales did not start with famille, so these matched only half their words
  for (const q of ['allocations familiales', 'CAF', 'التعويضات العائلية', 'أسرة']) {
    assert.equal(top(q)?.id, 'srv-006', q);
    // 30 when every word matches, plus 5 for a low-bandwidth service
    assert.equal(top(q).score, 35, `${q} matches every word`);
  }
});

test('hôpital, مستشفى and علاج find the health services', () => {
  const found = (query: string) => ids(matchServices(services, { ...base, query }));
  for (const q of ['hôpital', 'hopitaux', 'مستشفى', 'المستشفى']) {
    assert.deepEqual(found(q).slice().sort(), ['srv-013', 'srv-020'], q);
  }
  assert.equal(found('علاج')[0], 'srv-020');
});

test('the NNI, the national identification number, finds the identity card', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  for (const q of ['NNI', 'nni', 'numéro national d\'identification', 'الرقم الوطني', 'رقم وطني']) {
    assert.equal(top(q)?.id, 'srv-002', q);
  }
});

test('docteur finds the health services like médecin', () => {
  const found = (query: string) => ids(matchServices(services, { ...base, query }));
  for (const q of ['docteur', 'un docteur', 'docteurs']) {
    assert.deepEqual(found(q).slice().sort(), ['srv-013', 'srv-020'], q);
  }
  // The Arabic دكتور is left out on purpose: every word starting with it matches, and
  // دكتوراه (a doctorate) would list the health services.
  assert.deepEqual(found('doctorat'), [], 'a doctorate is not a doctor');
  assert.deepEqual(found('دكتوراه'), []);
});

test('nourriture, manger, طعام and أكل find the food aid associations', () => {
  const found = (query: string) => ids(matchServices(services, { ...base, query }));
  for (const q of ['nourriture', 'manger', 'طعام', 'أكل', 'الاكل', 'وجبة', 'وجبات']) {
    assert.deepEqual(found(q).slice().sort(), ['srv-011', 'srv-015'], q);
  }
  assert.deepEqual(found('repassage'), [], '"repas" is left out, so ironing finds no food');
});

test('a year or another number in the query does not lower the score', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  for (const [q, plain] of [['impôts 2025', 'impôts'], ['passeport 2026', 'passeport'],
    ['bourse 2026-2027', 'bourse'], ['منحة ٢٠٢٦', 'منحة']]) {
    assert.equal(top(q)?.id, top(plain)?.id, q);
    assert.equal(top(q)?.score, top(plain)?.score, `${q} scores as ${plain}`);
  }
  assert.deepEqual(matchServices(services, { ...base, query: '2026' }), [], 'a number alone finds nothing');
});

test('a joined letter, a possessive or a plural keeps the name and description bonus', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  for (const [q, plain] of [['منحتي', 'منحة'], ['بطاقتي', 'بطاقة'], ['لجواز السفر', 'جواز السفر'],
    ['وجواز', 'جواز'], ['شهادات التمدرس', 'شهادة التمدرس']]) {
    assert.equal(top(q)?.id, top(plain)?.id, q);
    assert.equal(top(q)?.score, top(plain)?.score, `${q} scores as ${plain}`);
  }
});

test('chômeur, chômeuse and عاطل find the job seeker registration and the unemployment benefit', () => {
  const found = (query: string) => ids(matchServices(services, { ...base, query }));
  for (const q of ['chômeur', 'chomeuse', 'je suis chômeur', 'chômeurs', 'عاطل', 'عاطلة', 'عاطل عن العمل']) {
    const r = found(q);
    assert.ok(r.includes('srv-007') && r.includes('srv-018'), `${q}: ${r}`);
  }
});

test('سوابق, بطاقة السوابق العدلية and antécédents find the criminal record extract first', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  for (const q of ['سوابق', 'السوابق العدلية', 'بطاقة السوابق', 'بطاقة السوابق العدلية', 'antécédents judiciaires']) {
    assert.equal(top(q)?.id, 'srv-017', q);
  }
  assert.equal(top('بطاقة التعريف')?.id, 'srv-002', 'the identity card keeps its place');
});

test('malade, مريض and مرضى (sick, a patient) find the health services', () => {
  const found = (query: string) => ids(matchServices(services, { ...base, query }));
  for (const q of ['malade', 'je suis malade', 'مريض', 'مريضة', 'مرضى', 'ابني مريض']) {
    assert.deepEqual(found(q).slice().sort(), ['srv-013', 'srv-020'], q);
  }
  assert.equal(found('maladie')[0], 'srv-013', 'the health insurance keeps first place for maladie');
});

test('when it is wanted (aujourd\'hui, demain, vite, اليوم, غدا, الآن, بسرعة) does not lower the score', () => {
  const top = (query: string) => matchServices(services, { ...base, query })[0];
  for (const [q, plain] of [['passeport aujourd\'hui', 'passeport'], ['passeport demain', 'passeport'],
    ['vite passeport', 'passeport'], ['carte identité maintenant', 'carte identité'],
    ['جواز سفر اليوم', 'جواز سفر'], ['جواز غدا', 'جواز'], ['جواز السفر بسرعة', 'جواز السفر'],
    ['بطاقة تعريف الآن', 'بطاقة تعريف']]) {
    assert.equal(top(q)?.id, top(plain)?.id, q);
    assert.equal(top(q)?.score, top(plain)?.score, `${q} scores as ${plain}`);
  }
  assert.deepEqual(matchServices(services, { ...base, query: 'aujourd\'hui' }), [], 'a time alone finds nothing');
});
