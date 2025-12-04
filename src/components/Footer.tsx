import { useLanguage } from '@/context/LanguageContext';
import { t } from '@/lib/i18n';

export function Footer() {
  const { language } = useLanguage();

  return (
    <footer className="border-t border-border bg-card py-6">
      <div className="container px-4 text-center">
        <p className="text-sm text-muted-foreground">
          {t('footerText', language)}
        </p>
        <p className="text-xs text-muted-foreground mt-2 font-arabic">
          {t('footerText', language === 'fr' ? 'ar' : 'fr')}
        </p>
      </div>
    </footer>
  );
}
