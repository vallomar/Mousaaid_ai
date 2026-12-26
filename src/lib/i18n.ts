// Moussaaid Public - Internationalization
// French (FR) and Arabic (AR) translations

export type Language = 'fr' | 'ar';

export const translations = {
  // App title and branding
  appName: {
    fr: 'Moussaaid Public',
    ar: 'المساعد العمومي'
  },
  appTagline: {
    fr: 'Votre assistant pour les services publics',
    ar: 'مساعدك للخدمات العمومية'
  },
  
  // Navigation
  home: { fr: 'Accueil', ar: 'الرئيسية' },
  assistant: { fr: 'Assistant', ar: 'المساعد' },
  
  // Homepage
  heroTitle: {
    fr: 'Accédez aux services publics simplement',
    ar: 'الوصول إلى الخدمات العمومية ببساطة'
  },
  heroDescription: {
    fr: 'Un assistant intelligent qui fonctionne même avec une connexion faible ou sans internet.',
    ar: 'مساعد ذكي يعمل حتى مع اتصال ضعيف أو بدون إنترنت.'
  },
  startButton: {
    fr: 'Commencer',
    ar: 'ابدأ'
  },
  
  // Assistant steps
  step1Title: { fr: 'Qui êtes-vous ?', ar: 'من أنت؟' },
  step2Title: { fr: 'Que cherchez-vous ?', ar: 'ماذا تبحث عنه؟' },
  step3Title: { fr: 'Décrivez votre besoin', ar: 'اشرح حاجتك' },
  step4Title: { fr: 'Où êtes-vous ?', ar: 'أين أنت؟' },
  
  // Profiles
  profiles: {
    etudiant: { fr: 'Étudiant(e)', ar: 'طالب/ة' },
    demandeur_emploi: { fr: 'Demandeur d\'emploi', ar: 'باحث عن عمل' },
    parent: { fr: 'Parent', ar: 'ولي أمر' },
    travailleur: { fr: 'Travailleur', ar: 'عامل' },
    citoyen: { fr: 'Citoyen', ar: 'مواطن' },
    etranger: { fr: 'Citoyen à l\'étranger', ar: 'مواطن بالخارج' }
  },
  
  // Need types / Categories
  categories: {
    documents: { fr: 'Documents personnels', ar: 'وثائق شخصية' },
    demarche: { fr: 'Démarches en ligne', ar: 'إجراءات رقمية' },
    aide_sociale: { fr: 'Aide sociale', ar: 'مساعدة اجتماعية' },
    juridique: { fr: 'Droit / Juridique', ar: 'قانوني' },
    association: { fr: 'Associations / ONG', ar: 'جمعيات / منظمات' },
    education: { fr: 'Éducation', ar: 'تعليم' },
    emploi: { fr: 'Emploi', ar: 'شغل' },
    sante: { fr: 'Santé', ar: 'صحة' },
    logement: { fr: 'Logement', ar: 'سكن' },
    etat_civil: { fr: 'État civil', ar: 'حالة مدنية' },
    voyage: { fr: 'Voyage', ar: 'سفر' },
    administratif: { fr: 'Administratif', ar: 'إداري' },
    famille: { fr: 'Famille', ar: 'عائلة' }
  },
  
  // Service types
  serviceTypes: {
    document: { fr: 'Document', ar: 'وثيقة' },
    demarche_en_ligne: { fr: 'Démarche en ligne', ar: 'إجراء رقمي' },
    information: { fr: 'Information', ar: 'معلومة' },
    association: { fr: 'Association', ar: 'جمعية' }
  },
  
  // Badges
  lowBandwidth: { fr: 'Faible bande passante', ar: 'اتصال ضعيف ممكن' },
  onlineRequired: { fr: 'En ligne', ar: 'رقمي' },
  inPerson: { fr: 'Présentiel', ar: 'حضوري' },
  offlineAvailable: { fr: 'Hors-ligne', ar: 'بدون إنترنت' },
  
  // Connectivity
  online: {
    fr: 'Connecté : accès complet aux services externes',
    ar: 'متصل: وصول كامل للخدمات الخارجية'
  },
  offline: {
    fr: 'Mode hors-ligne : certaines informations sont limitées',
    ar: 'وضع بدون إنترنت: بعض المعلومات محدودة'
  },
  
  // Actions
  search: { fr: 'Trouver un service', ar: 'البحث عن خدمة' },
  back: { fr: 'Retour', ar: 'رجوع' },
  next: { fr: 'Suivant', ar: 'التالي' },
  skip: { fr: 'Passer', ar: 'تخطي' },
  reset: { fr: 'Recommencer', ar: 'إعادة' },
  editSearch: { fr: 'Modifier la recherche', ar: 'تعديل البحث' },
  viewLink: { fr: 'Accéder au service', ar: 'الوصول للخدمة' },
  
  // Placeholders
  queryPlaceholder: {
    fr: 'Ex: Je cherche un acte de naissance...',
    ar: 'مثال: أبحث عن عقد ازدياد...'
  },
  countryPlaceholder: { fr: 'Sélectionner un pays', ar: 'اختر بلدا' },
  cityPlaceholder: { fr: 'Ville (optionnel)', ar: 'المدينة (اختياري)' },
  
  // Results
  resultsTitle: { fr: 'Services recommandés', ar: 'الخدمات المقترحة' },
  noResults: {
    fr: 'Aucun service trouvé. Essayez de modifier vos critères.',
    ar: 'لم يتم العثور على خدمات. حاول تعديل معاييرك.'
  },
  
  // Countries
  countries: {
    ALL: { fr: 'Tous les pays', ar: 'جميع البلدان' },
    FR: { fr: 'France', ar: 'فرنسا' },
    MR: { fr: 'Mauritanie', ar: 'موريتانيا' },
    MA: { fr: 'Maroc', ar: 'المغرب' },
    DZ: { fr: 'Algérie', ar: 'الجزائر' },
    TN: { fr: 'Tunisie', ar: 'تونس' }
  },
  
  // Footer
  footerText: {
    fr: 'Projet Nuit de l\'Info - IA low-cost pour l\'inclusion numérique',
    ar: 'مشروع ليلة المعلوماتية - ذكاء اصطناعي منخفض التكلفة للإدماج الرقمي'
  },
  
  // About
  aboutTitle: { fr: 'À propos', ar: 'حول' },
  aboutDescription: {
    fr: 'Moussaaid Public est un assistant léger conçu pour aider les citoyens à accéder aux services publics numériques, même avec une connexion internet faible ou inexistante.',
    ar: 'المساعد العمومي هو مساعد خفيف مصمم لمساعدة المواطنين في الوصول إلى الخدمات العمومية الرقمية، حتى مع اتصال إنترنت ضعيف أو معدوم.'
  },
  
  // Features
  feature1Title: { fr: 'Fonctionne hors-ligne', ar: 'يعمل بدون إنترنت' },
  feature1Desc: {
    fr: 'L\'application et la base de connaissances sont stockées localement',
    ar: 'التطبيق وقاعدة المعلومات مخزنة محليا'
  },
  feature2Title: { fr: 'Bilingue FR/AR', ar: 'ثنائي اللغة فر/عر' },
  feature2Desc: {
    fr: 'Interface complète en français et arabe',
    ar: 'واجهة كاملة بالفرنسية والعربية'
  },
  feature3Title: { fr: 'IA légère', ar: 'ذكاء اصطناعي خفيف' },
  feature3Desc: {
    fr: 'Recherche intelligente sans serveur lourd',
    ar: 'بحث ذكي بدون خادم ثقيل'
  },

  // 404 page
  notFoundTitle: {
    fr: 'Page introuvable',
    ar: 'الصفحة غير موجودة'
  },
  notFoundBack: {
    fr: "Retour à l'accueil",
    ar: 'العودة إلى الرئيسية'
  }
} as const;

export type TranslationKey = keyof typeof translations;

export function t(key: TranslationKey, lang: Language): string {
  const entry = translations[key];
  if (typeof entry === 'object' && 'fr' in entry && 'ar' in entry) {
    return entry[lang];
  }
  return key;
}

export function tNested<T extends keyof typeof translations>(
  category: T,
  key: string,
  lang: Language
): string {
  const categoryObj = translations[category];
  if (typeof categoryObj === 'object' && key in categoryObj) {
    const entry = (categoryObj as Record<string, { fr: string; ar: string }>)[key];
    if (entry && typeof entry === 'object') {
      return entry[lang];
    }
  }
  return key;
}
