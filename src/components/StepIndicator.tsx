interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  return (
    <div className="step-indicator justify-center">
      {Array.from({ length: totalSteps }).map((_, index) => (
        <div
          key={index}
          className={
            index < currentStep
              ? 'step-dot-completed'
              : index === currentStep
              ? 'step-dot-active'
              : 'step-dot-inactive'
          }
        />
      ))}
    </div>
  );
}
