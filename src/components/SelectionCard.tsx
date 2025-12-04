import { useLanguage } from '@/context/LanguageContext';

interface SelectionCardProps {
  labelFr: string;
  labelAr: string;
  selected: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
}

export function SelectionCard({ labelFr, labelAr, selected, onClick, icon }: SelectionCardProps) {
  const { language } = useLanguage();

  return (
    <button
      onClick={onClick}
      className={selected ? 'selection-card-active' : 'selection-card'}
      type="button"
    >
      <div className="flex items-center gap-3">
        {icon && (
          <div className="text-primary">
            {icon}
          </div>
        )}
        <div className="text-left">
          <div className="font-medium text-foreground">
            {language === 'fr' ? labelFr : labelAr}
          </div>
          <div className="text-sm text-muted-foreground font-arabic">
            {language === 'fr' ? labelAr : labelFr}
          </div>
        </div>
      </div>
      {selected && (
        <div className="absolute top-2 right-2 w-3 h-3 rounded-full bg-primary" />
      )}
    </button>
  );
}
