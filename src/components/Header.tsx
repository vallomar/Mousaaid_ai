import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { t } from '@/lib/i18n';
import { Globe } from 'lucide-react';

export function Header() {
  const { language, toggleLanguage } = useLanguage();
  const location = useLocation();

  return (
    <header className="sticky top-0 z-50 bg-card/95 backdrop-blur border-b border-border">
      <div className="container flex items-center justify-between h-16 px-4">
        {/* Logo / Title */}
        <Link to="/" className="flex flex-col">
          <span className="text-lg font-bold text-primary">
            {t('appName', language)}
          </span>
          <span className="text-xs text-muted-foreground font-arabic">
            {t('appName', language === 'fr' ? 'ar' : 'fr')}
          </span>
        </Link>

        {/* Navigation */}
        <nav className="flex items-center gap-4">
          <Link
            to="/"
            className={`text-sm font-medium transition-colors hover:text-primary ${
              location.pathname === '/' ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            {t('home', language)}
          </Link>
          <Link
            to="/assistant"
            className={`text-sm font-medium transition-colors hover:text-primary ${
              location.pathname === '/assistant' ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            {t('assistant', language)}
          </Link>

          {/* Language Toggle */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg bg-secondary text-secondary-foreground hover:bg-muted transition-colors focus-ring"
            aria-label="Toggle language"
          >
            <Globe className="w-4 h-4" />
            <span>{language === 'fr' ? 'عربي' : 'FR'}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
