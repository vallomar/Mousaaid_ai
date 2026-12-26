import { useLanguage } from '@/context/LanguageContext';
import { useConnectivity } from '@/context/ConnectivityContext';
import { t, tNested } from '@/lib/i18n';
import { ScoredService } from '@/lib/matcher';
import { ExternalLink, Wifi, WifiOff, MapPin, FileText, Globe, Info, Users } from 'lucide-react';

interface ServiceCardProps {
  service: ScoredService;
}

const typeIcons = {
  document: FileText,
  demarche_en_ligne: Globe,
  information: Info,
  association: Users
};

export function ServiceCard({ service }: ServiceCardProps) {
  const { language } = useLanguage();
  const { isOnline } = useConnectivity();

  const TypeIcon = typeIcons[service.type] || FileText;

  return (
    <article className="service-card animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <TypeIcon className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground">
            {language === 'fr' ? service.name_fr : service.name_ar}
          </h3>
          {/* The name in the other language. It carries its own lang and dir: the Arabic name
              inside the French card ran left to right (its punctuation at the wrong end), and the
              French name in the Arabic card was set in the Arabic font. */}
          {language === 'fr' ? (
            <p className="text-sm text-muted-foreground font-arabic" lang="ar" dir="rtl">
              {service.name_ar}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground" lang="fr" dir="ltr">
              {service.name_fr}
            </p>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-muted-foreground mb-4">
        {language === 'fr' ? service.description_fr : service.description_ar}
      </p>

      {/* Badges */}
      <div className="flex flex-wrap gap-2 mb-4">
        {/* Type badge */}
        <span className="category-pill">
          {tNested('serviceTypes', service.type, language)}
        </span>

        {/* Categories */}
        {service.categories.slice(0, 2).map(cat => (
          <span key={cat} className="category-pill">
            {tNested('categories', cat, language)}
          </span>
        ))}

        {/* Connectivity indicator */}
        {service.requires_online ? (
          <span className="badge-online">
            <Wifi className="w-3 h-3" />
            {t('onlineRequired', language)}
          </span>
        ) : (
          <span className="badge-offline">
            <WifiOff className="w-3 h-3" />
            {t('offlineAvailable', language)}
          </span>
        )}

        {/* Bandwidth */}
        {service.bandwidth_level === 'low' && (
          <span className="badge-offline">
            {t('lowBandwidth', language)}
          </span>
        )}

        {/* Country */}
        {service.country !== 'ALL' && (
          <span className="category-pill">
            <MapPin className="w-3 h-3 inline mr-1" />
            {tNested('countries', service.country, language)}
          </span>
        )}
      </div>

      {/* Action. Online, a real link: it was a button that called window.open, so it could not be
          opened in a new tab with a long press or a middle click, copied, or announced as a link,
          and a pop-up blocker could stop it. Offline it stays a disabled button. */}
      {service.link && (isOnline ? (
        <a
          href={service.link}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-colors focus-ring bg-primary text-primary-foreground hover:bg-primary-hover"
        >
          <ExternalLink className="w-4 h-4" />
          {t('viewLink', language)}
        </a>
      ) : (
        <button
          disabled
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-colors focus-ring bg-muted text-muted-foreground cursor-not-allowed"
        >
          <ExternalLink className="w-4 h-4" />
          {t('viewLink', language)}
          <span className="text-xs">({t('offline', language).split(':')[0].trim()})</span>
        </button>
      ))}
    </article>
  );
}
