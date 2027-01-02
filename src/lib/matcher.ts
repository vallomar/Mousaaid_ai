// Moussaaid Public - Lightweight IA Matcher
// Rule-based + keyword search for public services

export interface PublicService {
  id: string;
  name_fr: string;
  name_ar: string;
  description_fr: string;
  description_ar: string;
  keywords_fr: string[];
  keywords_ar: string[];
  categories: string[];
  target_profiles: string[];
  country: string;
  bandwidth_level: 'low' | 'medium' | 'high';
  requires_online: boolean;
  type: 'document' | 'demarche_en_ligne' | 'information' | 'association';
  link: string;
}

export interface SearchCriteria {
  profile: string;
  needType: string;
  query: string;
  country: string;
  isOnline: boolean;
}

export interface ScoredService extends PublicService {
  score: number;
}

// Normalize text for matching (lowercase, remove accents).
// Arabic is folded the way people actually type it: short vowels, shadda,
// tatweel and hamza marks are dropped, and common letter variants are unified
// (أ إ آ ٱ -> ا, ة -> ه, ى ی -> ي, ک -> ك), so "هويه" finds "هوية" and "اجر" finds "أجر".
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    // œ and æ are letters of their own, not accented o or a, so NFD keeps them and the
    // ASCII-only \w below turned them into spaces: "sœur" became "s ur". Spell them out.
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    // NFKD, not NFD: it also turns Arabic presentation forms copied out of a PDF
    // ("ﺑﻄﺎﻗﺔ", "ﻻ"), full-width letters and ligatures such as "ﬁ" into plain letters.
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064A')
    // Persian/Urdu keyboards (and some phone keyboards) type ی (U+06CC) and ک (U+06A9)
    // for ي and ك; they look the same but did not match, so fold them too.
    .replace(/\u06CC/g, '\u064A')
    .replace(/\u06A9/g, '\u0643')
    // Maghrebi and Hassaniya spellings. ق is said "g" in Mauritania and much of the Maghreb,
    // so a word typed with ڭ, ݣ or ڨ is usually the ق word; ڤ (v) stands for ف, as in
    // "ڤيزا". ݣ (U+0763) is outside the Arabic block, so the last step below used to turn
    // it into a space and cut the word in two. Fold them to the letters the dataset uses.
    .replace(/[\u06AD\u0763\u06A8]/g, '\u0642')
    .replace(/\u06A4/g, '\u0641')
    // Arabic-Indic (٠-٩) and Persian (۰-۹) digits are the same numbers as 0-9; a phone
    // keyboard types them, and "١٥ ans" did not match "15 ans".
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    // Hamza on a seat is often typed without it: "وثايق" for "وثائق", "طواري" for "طوارئ",
    // "مسوول" for "مسؤول". Fold ئ to ي and ؤ to و so both spellings match.
    .replace(/\u0626/g, '\u064A')
    .replace(/\u0624/g, '\u0648')
    // Arabic punctuation sits inside the Arabic block, so the next line kept it:
    // "هوية؟" or "جواز،هوية" did not match a name. ، ؛ ؟ ٪ ٫ ٬ ٭ ۔ become spaces.
    .replace(/[\u060C\u061B\u061F\u066A-\u066D\u06D4]/g, ' ')
    .replace(/[^\w\s\u0600-\u06FF]/g, ' ')
    .trim();
}

// Arabic definite article, alone or after و ب ف ك: "الهوية" -> "هويه".
// After ل the article's alef is not written ("for the families" is للعائلات, not لالعائلات),
// so a leading لل (or ولل) is the article too: "للعائلات" -> "عائلات".
const ARABIC_ARTICLE = /^(?:[وبفك]?ال|و?لل)(?=.{3,})/;

// Tokenize text into words
function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(/\s+/)
    .map(w => w.replace(ARABIC_ARTICLE, ''))
    .filter(w => w.length > 2);
}

// Question words and filler that carry no meaning for the search. They counted in the
// share of matched words, so "comment faire une carte d'identité pour mon fils" scored far
// below "carte identité" for the same service. Written as normalizeText leaves them.
const STOP_WORDS = new Set([
  'comment', 'faire', 'une', 'des', 'les', 'aux', 'pour', 'avec', 'dans', 'sur', 'par',
  'mon', 'mes', 'son', 'ses', 'votre', 'vos', 'notre', 'nos', 'cette', 'ces', 'est', 'qui',
  'que', 'quoi', 'quel', 'quelle', 'veux', 'voudrais', 'besoin',
  // "comment obtenir..." / "كيفية الحصول على..." are the usual ways to start a question,
  // and halved the score of the words that name the service.
  'obtenir', 'avoir', 'peux', 'puis',
  'كيف', 'ماذا', 'هذا', 'هذه', 'الي', 'علي', 'اريد', 'احصل', 'اين', 'متي',
  'كيفيه', 'حصول', 'لماذا', 'ممكن', 'عندي',
  // Greetings, thanks and "I'm looking for / I need to know" are how people write to an
  // assistant ("Bonjour, je cherche...", "مرحبا، أحتاج...") and, like the words above,
  // lowered the score of the words that name the service.
  'bonjour', 'merci', 'cherche', 'chercher', 'aimerais', 'savoir', 'suis', 'etre', 'faut',
  'dois', 'doit', 'quand', 'chez',
  'مرحبا', 'شكرا', 'ابحث', 'احتاج', 'اود', 'اعرف', 'يجب', 'لدي', 'طريقه',
  // The same "how / what / I want / where" said in Hassaniya and Maghrebi Darija, as people in
  // Mauritania and the Maghreb type it ("كيفاش نبغي بطاقة تعريف"): كيفاش how, شنهو / شنو what,
  // نبغي / بغيت / نحب I want, نحتاج I need, فين / وين where. They halved the score the same way.
  'كيفاش', 'شنهو', 'شنو', 'نبغي', 'بغيت', 'نحب', 'نحتاج', 'فين', 'وين',
  // Polite requests: "s'il vous plaît", "svp", "pouvez-vous", "من فضلك", "لو سمحت", "هل يمكنني",
  // and the Gulf/Hassaniya "أبغي" and "محتاج" (I want, I need). They are how people ask, not
  // what they ask for, and lowered the score of the service words like the words above.
  'vous', 'pouvez', 'pourriez', 'plait', 'svp', 'possible',
  'فضلك', 'سمحت', 'يمكنني', 'يمكن', 'ابغي', 'محتاج',
  // More Darija and Hassaniya filler: واش (the yes/no question word), باش (in order to),
  // ديال / متاع (of), نقدر (can I) and ندير / نعمل (do, make): "واش نقدر ندير بطاقة تعريف"
  // is "can I get an identity card". Like the words above, they lowered the score.
  'واش', 'باش', 'ديال', 'متاع', 'نقدر', 'ندير', 'نعمل',
  // "Information on / the steps for / the procedure for ..." says what kind of answer is wanted,
  // not which service. إجراءات also starts with أجر (wage), so "إجراءات جواز سفر" listed the
  // labour-law service after the passport.
  'information', 'informations', 'renseignement', 'renseignements', 'demarche', 'demarches',
  'procedure', 'procedures', 'etapes',
  'معلومات', 'اجراءات', 'اجراء', 'خطوات',
  // When it is wanted (aujourd'hui, demain, maintenant, vite / اليوم, غدا, الآن, بسرعة) says how
  // soon, not which service: "passeport aujourd'hui" scored a third of "passeport", since the
  // apostrophe makes "aujourd" and "hui" two words. Written as normalizeText and the article leave
  // them (اليوم -> يوم, الآن -> الان, بسرعة -> بسرعه).
  'aujourd', 'hui', 'demain', 'maintenant', 'vite', 'rapidement', 'urgemment',
  'يوم', 'غدا', 'الان', 'بسرعه', 'حالا',
]);

// A word made only of digits: a year, an age, a number of children.
const isNumber = (word: string) => /^\d+$/.test(word);

// Two words match when one starts with the other, so plurals and
// derived forms still match ("cartes" -> "carte", "médecins" -> "médecin")
// but a word hidden inside another does not ("cin" in "médecine",
// "bourse" in "remboursement").
function wordsMatch(a: string, b: string): boolean {
  return a.startsWith(b) || b.startsWith(a) || oneTypoApart(a, b);
}

// A long word with one letter wrong, missing or extra is still the word: phone keyboards make
// that slip all the time, and "naissence", "passseport" or the English "passport" found nothing.
// Only words of six letters or more get this: among shorter ones a single letter changes the
// meaning (بطاقه "card" and بطاله "unemployment" are one letter apart).
const TYPO_MIN_LENGTH = 6;
function oneTypoApart(a: string, b: string): boolean {
  if (a.length < TYPO_MIN_LENGTH || b.length < TYPO_MIN_LENGTH || Math.abs(a.length - b.length) > 1) {
    return false;
  }
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;        // extra letter in a
    else if (a.length < b.length) j++;   // letter missing from a
    else { i++; j++; }                   // one letter swapped for another
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

// "And" (و) is written joined to the next word: "جواز وبطاقة" is "passport and card". The
// article was already taken off after و (والبطاقة), but a word without the article kept its و,
// so "وبطاقة" matched nothing. The prepositions ل (for, to), ب (with, by), ف and ك are joined
// the same way: "لتجديد جواز" (to renew a passport), "لطفل" (for a child), "بجواز" (with a
// passport). Many words begin with one of these letters for real (وثائق, بطاقة, لجوء), so the
// bare word is tried first and these shorter forms only when that finds nothing.
function withoutJoined(word: string): string[] {
  const out: string[] = [];
  let w = word;
  if (w.startsWith('\u0648') && w.length >= 4) { w = w.slice(1); out.push(w); }
  if (/^[\u0628\u0644\u0641\u0643]/.test(w) && w.length >= 4) out.push(w.slice(1));
  return out;
}

// A word ending in ة changes it to ت before "my / your / his / our..." (بطاقة -> بطاقتي,
// شهادة -> شهادتك, منحة -> منحتنا), so "بطاقتي" (my card) did not start with "بطاقه" and found
// nothing. Give back the ة (written ه, as normalizeText leaves it) when such an ending is there.
const POSSESSIVE_AFTER_TA = /^(.{2,})\u062A(?:\u064A|\u0643|\u0647|\u0646\u0627|\u0647\u0627|\u0647\u0645|\u0643\u0645)$/;
// The feminine plural ات replaces the ة too (بطاقة -> بطاقات, شهادة -> شهادات, منحة -> منحات),
// and "بطاقات" did not start with "بطاقه" either. Try the singular for a word of at least
// five letters, so short words that end in ات for another reason are not cut down.
const FEMININE_PLURAL = /^(.{3,})\u0627\u062A$/;
function feminineForms(word: string): string[] {
  const out: string[] = [];
  const m = POSSESSIVE_AFTER_TA.exec(word);
  if (m) out.push(m[1] + '\u0647');
  const p = FEMININE_PLURAL.exec(word);
  if (p) out.push(p[1] + '\u0647');
  return out;
}

// Other spellings to try for a query word that matched nothing as typed.
function fallbacks(word: string): string[] {
  const bases = [word, ...withoutJoined(word)];
  return [...bases.slice(1), ...bases.flatMap(feminineForms)];
}

// Drop the Arabic article from every word, so "التعريف" and "تعريف" compare equal
// in phrase matching just as they already do in keyword matching.
function stripArticles(text: string): string {
  return text.split(/\s+/).map(w => w.replace(ARABIC_ARTICLE, '')).join(' ');
}

// The (normalized) phrase appears in the text starting at a word boundary,
// so "carte d identite" is found in a name, but "bourse" is not found
// inside "remboursement".
function containsPhrase(text: string, phrase: string): boolean {
  let i = text.indexOf(phrase);
  while (i !== -1) {
    if (i === 0 || /\s/.test(text[i - 1])) return true;
    i = text.indexOf(phrase, i + 1);
  }
  return false;
}

// The query without the filler around it: "comment faire une carte d identite nationale" ->
// "carte d identite nationale". The whole question never appears in a service's name, so a
// question lost the name bonus that the same words typed alone got. Only words at the start
// and the end are dropped (stop words, numbers and words under three letters, such as "je" or "d"),
// so a name that holds a short word in the middle ("acte de naissance") still matches as a phrase.
function queryCore(normalized: string): string {
  const words = normalized.split(/\s+/).filter(Boolean);
  const filler = (w: string) => STOP_WORDS.has(w) || w.length < 3 || isNumber(w);
  let start = 0;
  let end = words.length;
  while (start < end && filler(words[start])) start++;
  while (end > start && filler(words[end - 1])) end--;
  return words.slice(start, end).join(' ');
}

// The core phrase, and the same phrase with one word at a time in the other spellings that
// keyword matching already tries (fallbacks): "منحتي" (my grant) gets the name bonus of
// "منحة", and "لجواز السفر" that of "جواز السفر". Keyword matching found these services,
// but the name and description only matched the words as typed, so they ranked them lower.
function phraseForms(core: string): string[] {
  const words = core.split(' ');
  const forms = new Set([core]);
  words.forEach((word, i) => {
    for (const alt of fallbacks(word)) forms.add([...words.slice(0, i), alt, ...words.slice(i + 1)].join(' '));
  });
  return [...forms];
}

// Calculate keyword match score
function calculateKeywordScore(
  query: string,
  keywordsFr: string[],
  keywordsAr: string[]
): number {
  if (!query.trim()) return 0;
  
  // Each word counts once: a word typed twice ("passeport passeport") used to weigh double in
  // the share of matched words, so repeating a word, or an unknown one, moved the score.
  // A number (a year, an age) says when or who, not which service, and no keyword holds one,
  // so "impôts 2025" scored half of "impôts"; numbers are left out of the share.
  const queryTokens = [...new Set(tokenize(query).filter(t => !STOP_WORDS.has(t) && !isNumber(t)))];
  const keywordWords = [...keywordsFr, ...keywordsAr].flatMap(k => tokenize(k));
  
  let matches = 0;
  for (const token of queryTokens) {
    if (keywordWords.some(word => wordsMatch(token, word))) {
      matches++;
    } else if (fallbacks(token).some(t => keywordWords.some(word => wordsMatch(t, word)))) {
      matches++;
    }
  }
  
  return queryTokens.length > 0 ? (matches / queryTokens.length) * 30 : 0;
}

// Main matching function
export function matchServices(
  services: PublicService[],
  criteria: SearchCriteria,
  maxResults: number = 5
): ScoredService[] {
  // When the user said what they look for (profile, need or words), a service has to
  // match at least one of them. Country, offline and bandwidth only reorder relevant
  // services: they used to list every low-bandwidth service (+5) for a search that
  // matched nothing, e.g. "xyzzy" returned five unrelated services.
  // The criteria may come from a saved or hand-built object with a field left out; a missing
  // query used to throw "Cannot read properties of undefined (reading 'trim')".
  // A missing isOnline used to read as offline (!undefined is true), so every service that
  // needs the internet lost 15 points and the offline ones gained 20; it now means online,
  // the case where no offline adjustment is made.
  criteria = {
    ...criteria,
    query: criteria.query ?? '', profile: criteria.profile ?? '', needType: criteria.needType ?? '',
    isOnline: criteria.isOnline ?? true,
  };
  const asked = Boolean(criteria.profile || criteria.needType || criteria.query.trim());
  const scored: ScoredService[] = [];
  for (const service of services) {
    let score = 0;
    
    // Profile match (high importance)
    if (criteria.profile && service.target_profiles.includes(criteria.profile)) {
      score += 25;
    }
    
    // Category/need type match (high importance)
    if (criteria.needType && service.categories.includes(criteria.needType)) {
      score += 25;
    }
    
    // Keyword match from free text query
    score += calculateKeywordScore(
      criteria.query,
      service.keywords_fr,
      service.keywords_ar
    );
    
    // Also search in name and description
    // (the Arabic article is ignored on both sides: "تعريف" finds "بطاقة التعريف")
    // A query with no word of three letters or more ("a", "de") is not looked for as a
    // phrase: it starts a word in almost every name and description, so "de" used to
    // list 14 of the 20 services. Keyword matching already ignores words that short.
    const queryLower = stripArticles(normalizeText(criteria.query));
    const core = queryCore(queryLower);
    if (queryLower && tokenize(criteria.query).length > 0) {
      const nameFr = normalizeText(service.name_fr);
      const nameAr = stripArticles(normalizeText(service.name_ar));
      const descFr = normalizeText(service.description_fr);
      const descAr = stripArticles(normalizeText(service.description_ar));
      
      const phrases = [queryLower, ...(core !== '' ? phraseForms(core) : [])];
      const found = (text: string) => phrases.some(p => containsPhrase(text, p));
      if (found(nameFr) || found(nameAr)) {
        score += 15;
      }
      if (found(descFr) || found(descAr)) {
        score += 10;
      }
    }
    
    if (asked && score === 0) continue;

    // Country match. "ALL" in the form means "any country", not a country of its
    // own: it used to give every international service +10 and none to a
    // France-only one, pushing the French services down for no reason.
    if (criteria.country && criteria.country !== 'ALL') {
      if (service.country === criteria.country) {
        score += 10;
      } else if (service.country === 'ALL') {
        score += 5;
      }
    }
    
    // Offline bonus when user is offline
    if (!criteria.isOnline) {
      if (!service.requires_online) {
        score += 20; // Strong bonus for offline-available services
      } else {
        score -= 15; // Penalty for online-required services when offline
      }
    }
    
    // Low bandwidth bonus
    if (service.bandwidth_level === 'low') {
      score += 5;
    }
    
    scored.push({ ...service, score });
  }
  
  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);
  
  // Filter out negative scores and return top results.
  // slice(0, -1) means "all but the last", so a negative or fractional maxResults
  // used to return almost every service; anything below 1 now returns none.
  const limit = Number.isFinite(maxResults) ? Math.max(0, Math.floor(maxResults)) : 5;
  return scored.filter(s => s.score > 0).slice(0, limit);
}

// Get unique categories from services
export function getCategories(services: PublicService[]): string[] {
  const categories = new Set<string>();
  services.forEach(s => s.categories.forEach(c => categories.add(c)));
  return Array.from(categories).sort();
}

// Get unique profiles from services
export function getProfiles(services: PublicService[]): string[] {
  const profiles = new Set<string>();
  services.forEach(s => s.target_profiles.forEach(p => profiles.add(p)));
  return Array.from(profiles).sort();
}
