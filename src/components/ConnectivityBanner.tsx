import { useConnectivity } from '@/context/ConnectivityContext';
import { useLanguage } from '@/context/LanguageContext';
import { t } from '@/lib/i18n';
import { Wifi, WifiOff } from 'lucide-react';

export function ConnectivityBanner() {
  const { isOnline } = useConnectivity();
  const { language } = useLanguage();

  return (
    <div className={isOnline ? 'connectivity-online' : 'connectivity-offline'}>
      <div className="container flex items-center justify-center gap-2 px-4">
        {isOnline ? (
          <>
            <Wifi className="w-4 h-4" />
            <span>{t('online', language)}</span>
          </>
        ) : (
          <>
            <WifiOff className="w-4 h-4" />
            <span>{t('offline', language)}</span>
          </>
        )}
      </div>
    </div>
  );
}
