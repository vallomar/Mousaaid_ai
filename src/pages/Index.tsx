import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { t } from '@/lib/i18n';
import { ArrowRight, Wifi, WifiOff, Globe, Zap } from 'lucide-react';

const Index = () => {
  const { language, dir } = useLanguage();

  const features = [
    {
      icon: <WifiOff className="w-6 h-6" />,
      titleKey: 'feature1Title' as const,
      descKey: 'feature1Desc' as const
    },
    {
      icon: <Globe className="w-6 h-6" />,
      titleKey: 'feature2Title' as const,
      descKey: 'feature2Desc' as const
    },
    {
      icon: <Zap className="w-6 h-6" />,
      titleKey: 'feature3Title' as const,
      descKey: 'feature3Desc' as const
    }
  ];

  return (
    <main className="flex-1" dir={dir}>
      {/* Hero Section */}
      <section className="py-16 md:py-24 px-4">
        <div className="container max-w-3xl mx-auto text-center">
          {/* App Title */}
          <div className="mb-6">
            <h1 className="text-4xl md:text-5xl font-bold text-primary mb-2">
              {t('appName', language)}
            </h1>
            <p className="text-2xl md:text-3xl text-muted-foreground font-arabic">
              {t('appName', language === 'fr' ? 'ar' : 'fr')}
            </p>
          </div>

          {/* Tagline */}
          <p className="text-xl md:text-2xl text-foreground mb-4 text-balance">
            {t('heroTitle', language)}
          </p>
          <p className="text-lg text-muted-foreground mb-8 text-balance">
            {t('heroDescription', language)}
          </p>

          {/* CTA Button */}
          <Link
            to="/assistant"
            className="btn-primary inline-flex items-center gap-2"
          >
            {t('startButton', language)}
            <ArrowRight className={`w-5 h-5 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-muted/50 px-4">
        <div className="container max-w-4xl mx-auto">
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-card rounded-xl p-6 border border-border text-center"
              >
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 text-primary">
                  {feature.icon}
                </div>
                <h3 className="font-semibold text-foreground mb-2">
                  {t(feature.titleKey, language)}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {t(feature.descKey, language)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-16 px-4">
        <div className="container max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">
            {t('aboutTitle', language)}
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            {t('aboutDescription', language)}
          </p>
        </div>
      </section>
    </main>
  );
};

export default Index;
