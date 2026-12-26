import { useState, useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useConnectivity } from '@/context/ConnectivityContext';
import { t, tNested, translations } from '@/lib/i18n';
import { matchServices, SearchCriteria, ScoredService } from '@/lib/matcher';
import servicesData from '@/data/services_publics.json';
import { ServiceCard } from '@/components/ServiceCard';
import { SelectionCard } from '@/components/SelectionCard';
import { StepIndicator } from '@/components/StepIndicator';
import { 
  GraduationCap, Briefcase, Users, Building2, Globe, User,
  FileText, Monitor, Heart, Scale, Building, BookOpen,
  ArrowLeft, ArrowRight, Search, RotateCcw, Pencil
} from 'lucide-react';

const TOTAL_STEPS = 4;

const profileOptions = [
  { key: 'etudiant', icon: <GraduationCap className="w-5 h-5" /> },
  { key: 'demandeur_emploi', icon: <Briefcase className="w-5 h-5" /> },
  { key: 'parent', icon: <Users className="w-5 h-5" /> },
  { key: 'travailleur', icon: <Building2 className="w-5 h-5" /> },
  { key: 'citoyen', icon: <User className="w-5 h-5" /> },
  { key: 'etranger', icon: <Globe className="w-5 h-5" /> }
];

const categoryOptions = [
  { key: 'documents', icon: <FileText className="w-5 h-5" /> },
  { key: 'demarche', icon: <Monitor className="w-5 h-5" /> },
  { key: 'aide_sociale', icon: <Heart className="w-5 h-5" /> },
  { key: 'juridique', icon: <Scale className="w-5 h-5" /> },
  { key: 'association', icon: <Building className="w-5 h-5" /> },
  { key: 'education', icon: <BookOpen className="w-5 h-5" /> }
];

const countryOptions = ['ALL', 'FR', 'MR', 'MA', 'DZ', 'TN'];

const Assistant = () => {
  const { language, dir } = useLanguage();
  const { isOnline } = useConnectivity();

  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState('');
  const [needType, setNeedType] = useState('');
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('ALL');
  const [results, setResults] = useState<ScoredService[]>([]);
  const [showResults, setShowResults] = useState(false);

  const stepTitles = [
    t('step1Title', language),
    t('step2Title', language),
    t('step3Title', language),
    t('step4Title', language)
  ];

  const handleSearch = () => {
    const criteria: SearchCriteria = {
      profile,
      needType,
      query,
      country,
      isOnline
    };
    const matched = matchServices(servicesData as any, criteria, 5);
    setResults(matched);
    setShowResults(true);
  };

  const handleReset = () => {
    setStep(0);
    setProfile('');
    setNeedType('');
    setQuery('');
    setCountry('ALL');
    setResults([]);
    setShowResults(false);
  };

  // Back to the question with every answer kept. "No service found, try changing your criteria"
  // used to offer only "Start over", which threw away the profile, need and country too.
  const handleEdit = () => {
    setStep(2);
    setShowResults(false);
  };

  const canGoNext = () => {
    if (step === 0) return !!profile;
    if (step === 1) return !!needType;
    return true;
  };

  const nextStep = () => {
    if (step < TOTAL_STEPS - 1) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 0) setStep(step - 1);
  };

  if (showResults) {
    return (
      <main className="flex-1 py-8 px-4" dir={dir}>
        <div className="container max-w-2xl mx-auto">
          {/* Results Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">
              {t('resultsTitle', language)}
            </h2>
            <div className="flex items-center gap-1">
              <button
                onClick={handleEdit}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors focus-ring rounded-lg"
              >
                <Pencil className="w-4 h-4" />
                {t('editSearch', language)}
              </button>
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors focus-ring rounded-lg"
              >
                <RotateCcw className="w-4 h-4" />
                {t('reset', language)}
              </button>
            </div>
          </div>

          {/* Results List */}
          {results.length > 0 ? (
            <div className="space-y-4">
              {results.map(service => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>{t('noResults', language)}</p>
              <button
                onClick={handleEdit}
                className="mt-4 btn-secondary"
              >
                {t('editSearch', language)}
              </button>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 py-8 px-4" dir={dir}>
      <div className="container max-w-2xl mx-auto">
        {/* Step Indicator */}
        <div className="mb-8">
          <StepIndicator currentStep={step} totalSteps={TOTAL_STEPS} />
        </div>

        {/* Step Title */}
        <h2 className="text-2xl font-bold text-center text-foreground mb-6">
          {stepTitles[step]}
        </h2>

        {/* Step Content */}
        <div className="mb-8">
          {/* Step 0: Profile Selection */}
          {step === 0 && (
            <div className="grid grid-cols-2 gap-3">
              {profileOptions.map(opt => (
                <SelectionCard
                  key={opt.key}
                  labelFr={tNested('profiles', opt.key, 'fr')}
                  labelAr={tNested('profiles', opt.key, 'ar')}
                  selected={profile === opt.key}
                  onClick={() => setProfile(opt.key)}
                  icon={opt.icon}
                />
              ))}
            </div>
          )}

          {/* Step 1: Need Type Selection */}
          {step === 1 && (
            <div className="grid grid-cols-2 gap-3">
              {categoryOptions.map(opt => (
                <SelectionCard
                  key={opt.key}
                  labelFr={tNested('categories', opt.key, 'fr')}
                  labelAr={tNested('categories', opt.key, 'ar')}
                  selected={needType === opt.key}
                  onClick={() => setNeedType(opt.key)}
                  icon={opt.icon}
                />
              ))}
            </div>
          )}

          {/* Step 2: Free Text Query */}
          {step === 2 && (
            <div>
              <textarea
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={t('queryPlaceholder', language)}
                className="w-full h-32 px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                // "auto" follows what is typed, not the interface language: an Arabic question in
                // the French interface (or a French one in the Arabic interface) used to run the
                // wrong way, with its punctuation at the wrong end.
                dir="auto"
                aria-label={stepTitles[2]}
              />
              <p className="text-sm text-muted-foreground mt-2 text-center">
                {t('skip', language === 'fr' ? 'ar' : 'fr')} / {t('skip', language)}
              </p>
            </div>
          )}

          {/* Step 3: Location Selection */}
          {step === 3 && (
            <div className="space-y-4">
              <select
                value={country}
                onChange={e => setCountry(e.target.value)}
                // No visible label sits next to the list, so screen readers announced only
                // "combo box"; name it with the step title ("Où êtes-vous ?").
                aria-label={stepTitles[3]}
                className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {countryOptions.map(c => (
                  <option key={c} value={c}>
                    {tNested('countries', c, language)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={prevStep}
            disabled={step === 0}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors focus-ring ${
              step === 0
                ? 'text-muted-foreground cursor-not-allowed'
                : 'text-foreground hover:bg-muted'
            }`}
          >
            <ArrowLeft className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            {t('back', language)}
          </button>

          {step < TOTAL_STEPS - 1 ? (
            <button
              onClick={nextStep}
              disabled={!canGoNext()}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors focus-ring ${
                canGoNext()
                  ? 'bg-primary text-primary-foreground hover:bg-primary-hover'
                  : 'bg-muted text-muted-foreground cursor-not-allowed'
              }`}
            >
              {t('next', language)}
              <ArrowRight className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            </button>
          ) : (
            <button
              onClick={handleSearch}
              className="btn-primary flex items-center gap-2"
            >
              <Search className="w-4 h-4" />
              {t('search', language)}
            </button>
          )}
        </div>
      </div>
    </main>
  );
};

export default Assistant;
