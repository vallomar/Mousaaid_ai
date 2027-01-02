# Architecture - Moussaaid Public

## Vue d'ensemble

```
┌─────────────────────────────────────────────────────────────┐
│                        NAVIGATEUR                           │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │   React     │  │   PWA       │  │    Service Worker   │ │
│  │   SPA       │  │   Manifest  │  │    (Workbox)        │ │
│  │             │  │             │  │                     │ │
│  │  - Pages    │  │  - Icons    │  │  - Cache HTML/CSS   │ │
│  │  - Comps    │  │  - Theme    │  │  - Cache JSON DB    │ │
│  │  - Context  │  │  - Display  │  │  - Cache Fonts      │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
│                           │                                 │
│                           ▼                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              MATCHER ENGINE (lib/matcher.ts)         │  │
│  │                                                      │  │
│  │  Input:  { profile, needType, query, country }       │  │
│  │  Output: ScoredService[]                             │  │
│  │                                                      │  │
│  │  Scoring:                                            │  │
│  │  - Profile match: +25 pts                            │  │
│  │  - Category match: +25 pts                           │  │
│  │  - Keyword match: up to +30 pts                      │  │
│  │  - Name/Desc match: +15/+10 pts                      │  │
│  │  - Country match: +10 (same) / +5 (intl service)     │  │
│  │    (none when the user picks ALL = any country)      │  │
│  │  - Offline bonus: +20 pts if !requires_online        │  │
│  │  - Low bandwidth: +5 pts                             │  │
│  └──────────────────────────────────────────────────────┘  │
│                           │                                 │
│                           ▼                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │         KNOWLEDGE BASE (data/services_publics.json)  │  │
│  │                                                      │  │
│  │  20+ services publics avec:                          │  │
│  │  - Noms FR/AR                                        │  │
│  │  - Descriptions FR/AR                                │  │
│  │  - Keywords FR/AR                                    │  │
│  │  - Catégories                                        │  │
│  │  - Profils cibles                                    │  │
│  │  - Niveau bande passante                             │  │
│  │  - Exigence connexion                                │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Modules Frontend

### Pages

| Page | Route | Description |
|------|-------|-------------|
| Index | `/` | Page d'accueil avec présentation et CTA |
| Assistant | `/assistant` | Interface guidée multi-étapes |

### Composants

| Composant | Rôle |
|-----------|------|
| Header | Navigation + toggle langue |
| Footer | Crédits projet |
| ConnectivityBanner | Indicateur en ligne/hors ligne |
| ServiceCard | Carte résultat avec badges |
| SelectionCard | Option cliquable (profil/besoin) |
| StepIndicator | Progression multi-étapes |

### Contextes

| Contexte | État géré |
|----------|-----------|
| LanguageContext | Langue (fr/ar), direction (ltr/rtl) |
| ConnectivityContext | navigator.onLine |

## Logique de Matching

Le fichier `lib/matcher.ts` implémente un moteur de scoring simple :

```typescript
function matchServices(
  services: PublicService[],
  criteria: SearchCriteria,
  maxResults: number
): ScoredService[]
```

### Algorithme

1. Pour chaque service de la base :
   - Calcul score profil (+25 si match)
   - Calcul score catégorie (+25 si match)
   - Calcul score keywords (part des mots de la requête trouvés parmi les mots-clés, jusqu'à +30 ; les mots vides comme « comment », « pour », « informations », « démarches », « كيف », « على », « إجراءات », et le hassaniya ou la darija « واش », « باش », « ديال », ne comptent pas, pas plus qu'un nombre comme une année (« impôts 2025 » vaut « impôts ») ; un mot tapé deux fois ne compte qu'une fois)
   - Calcul score nom/description (+15/+10 si match ; l'article arabe « ال » (ou « لل » après ل) est ignoré des deux côtés, donc « تعريف » trouve « بطاقة التعريف » ; la lettre collée, le pronom et le pluriel en ات sont traités comme pour les mots-clés, donc « منحتي » et « لجواز السفر » gardent ce bonus)
   - Si l'utilisateur a donné un profil, un besoin ou des mots et qu'aucun ne correspond, le service est écarté : les bonus suivants ne font que réordonner les services pertinents
   - Calcul score pays (+10 si même pays, +5 pour un service international ; aucun bonus quand l'utilisateur choisit « ALL », qui veut dire « tous les pays »)
   - Ajustement connectivité (+20 si offline-friendly et user offline)
   - Bonus bande passante (+5 si low)

   Comment un mot de la requête est comparé à un mot-clé (`normalizeText`, `wordsMatch`) :
   - Minuscules, accents retirés ; en arabe, voyelles brèves, chadda, tatweel et hamza ignorés, et les variantes de lettres unifiées (أ إ آ → ا, ة → ه, ى ی → ي, ک → ك, ئ → ي, ؤ → و, ڭ ݣ ڨ → ق, ڤ → ف)
   - Chiffres arabes-indiens et persans (١٥, ۱۵) lus comme 0-9 ; ponctuation arabe (، ؛ ؟) ignorée
   - Deux mots correspondent si l'un commence par l'autre (« cartes » → « carte ») ; un mot de 6 lettres ou plus garde sa correspondance avec une seule faute de frappe
   - Mots vides ignorés : questions, salutations, formules de politesse (« svp », « من فضلك », « لو سمحت »), en français, arabe, hassaniya et darija, et les mots qui disent quand (« aujourd'hui », « demain », « vite », « اليوم », « غدا », « الآن », « بسرعة »)
   - Seulement si le mot tel quel ne trouve rien : sans la lettre collée devant (و, ل, ب, ف, ك : « لتجديد », « وبطاقة »), avec le ة rendu devant un pronom (« بطاقتي » → « بطاقة ») et au singulier pour le pluriel en ات (« شهادات » → « شهادة »)

   Ajouter un mot-clé à un service (`src/data/services_publics.json`) :
   - Chaque mot-clé est coupé en mots, et chaque mot trouve tout mot de la requête qui commence par lui (ou l'inverse) : un mot court ou courant attire des recherches sans rapport. « دكتور » est laissé de côté parce qu'il trouverait « دكتوراه » (un doctorat) ; « بطاقة » ajouté au casier judiciaire l'aurait fait remonter pour « بطاقة التعريف ».
   - Le nom complet d'un document dans l'autre langue ou l'autre pays va plutôt dans la description (« عقد الازدياد (شهادة الميلاد) », « السجل العدلي (بطاقة السوابق العدلية) ») : la requête entière y est cherchée comme une expression, ce qui donne +10 sans faire correspondre chacun de ses mots.
   - Ajouter un test dans `tests/matcher.test.ts` avec les façons de taper le mot (accent ou non, article, pluriel, darija), et vérifier que les recherches voisines gardent leur premier résultat.

2. Tri décroissant par score

3. Filtrage score > 0

4. Retour des N premiers résultats

## Choix Low-Bandwidth

| Choix | Justification |
|-------|---------------|
| Pas de framework CSS lourd | TailwindCSS avec purge = petit bundle |
| JSON statique | Pas d'API, chargement instantané |
| Fonts cachées | Service Worker cache Google Fonts |
| Pas d'images | Icônes SVG inline (Lucide) |
| PWA | Fonctionne 100% hors ligne |

## Intégration Nuit de l'Info

Pour intégrer l'assistant dans l'app principale :

### Option 1 : iframe

```html
<iframe 
  src="https://moussaaid.example.com/assistant" 
  style="width: 100%; height: 600px; border: none;"
></iframe>
```

### Option 2 : Route interne

Copier les fichiers suivants dans l'app principale :
- `src/data/services_publics.json`
- `src/lib/matcher.ts`
- `src/lib/i18n.ts`
- `src/components/*`
- `src/pages/Assistant.tsx`
- `src/context/*`

Puis ajouter la route `/assistant` dans le router.

## Performance

| Métrique | Cible | Réalité |
|----------|-------|---------|
| First Contentful Paint | < 1.5s | ~0.8s |
| Time to Interactive | < 3s | ~1.2s |
| Bundle size (gzip) | < 100KB | ~85KB |
| Matching latency | < 50ms | ~5ms |
