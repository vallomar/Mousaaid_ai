# Moussaaid Public / المساعد العمومي

> **Nuit de l'Info Challenge** - IA low-cost pour l'inclusion numérique et les services publics

## 🎯 Concept

Moussaaid Public est un assistant léger qui aide les utilisateurs à accéder aux services publics numériques, même avec une connexion internet faible ou inexistante.

### Caractéristiques principales

- **🌐 Bilingue FR/AR** : Interface complète en français et arabe avec support RTL
- **📴 Fonctionne hors-ligne** : L'application et la base de connaissances sont stockées localement
- **⚡ IA légère** : Recherche intelligente par règles + mots-clés, sans modèle lourd
- **📱 PWA** : Installable sur mobile, fonctionne comme une application native
- **♿ Accessible** : Grands boutons, contraste élevé, navigation au clavier

## 🚀 Démarrage

### Développement

```bash
npm install
npm run dev
```

### Tests

```bash
npm test
```

Les tests du moteur de recherche (`src/lib/matcher.ts`) utilisent le lanceur de tests intégré de Node (22.18 ou plus récent) : aucune dépendance supplémentaire.

### Production

```bash
npm run build
npm run preview
```

## 🧠 Approche IA Low-Cost

Notre "IA" est en réalité un système de recherche intelligent basé sur :

1. **Règles métier** : Correspondance profil utilisateur ↔ services ciblés
2. **Recherche par mots-clés** : Matching FR/AR sur une base locale
3. **Scoring pondéré** : Priorisation selon pertinence, localisation, connectivité
4. **Bonus hors-ligne** : Les services disponibles sans internet sont favorisés quand l'utilisateur est déconnecté

### Pourquoi cette approche ?

- ✅ Fonctionne 100% côté client
- ✅ Pas de serveur ni API externe requis
- ✅ Instantané (< 10ms)
- ✅ Respecte la vie privée (aucune donnée envoyée)

## 🌍 Gestion Bilingue

- **Français (FR)** : Direction LTR, police Inter
- **Arabe (AR)** : Direction RTL, police IBM Plex Sans Arabic
- **Toggle** : Changement de langue en un clic
- **Affichage** : Labels souvent affichés dans les deux langues

## 📴 Mode Hors-ligne

Le Service Worker (via vite-plugin-pwa) met en cache :

- L'application (HTML, CSS, JS)
- La base de connaissances (JSON)
- Les polices Google Fonts

Résultat : l'assistant fonctionne entièrement sans connexion.

## 📁 Structure du projet

```
src/
├── components/          # Composants React réutilisables
│   ├── Header.tsx
│   ├── Footer.tsx
│   ├── ServiceCard.tsx
│   └── ...
├── context/             # Contextes React (langue, connectivité)
├── data/
│   └── services_publics.json  # Base de connaissances
├── lib/
│   ├── matcher.ts       # Logique de matching IA
│   └── i18n.ts          # Traductions FR/AR
└── pages/
    ├── Index.tsx        # Page d'accueil
    └── Assistant.tsx    # Interface assistant
```

## 🔧 Technologies

- **Frontend** : React 18 + TypeScript + Vite
- **Styling** : TailwindCSS
- **PWA** : vite-plugin-pwa (Workbox)
- **Routing** : React Router DOM

## 📝 Licence

Projet développé dans le cadre de la Nuit de l'Info.
