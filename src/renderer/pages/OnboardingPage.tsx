import { useEffect, useState } from 'react';
import { Button, Badge } from '../components/ui';

declare const window: Window & { raybot?: import('../../global').RaybotApi };

interface OnboardingStep {
  id: string;
  label: string;
  status: string;
  message?: string;
  instruction?: string;
  optional?: boolean;
}

interface OnboardingChecks {
  steps: OnboardingStep[];
  ready: boolean;
}

interface OnboardingPageProps {
  onContinue: () => void;
  onSkip: () => void;
}

function StepStatusBadge({ status, message }: { status: string; message?: string }) {
  const label = message ?? status;
  const variant = status === 'ok' ? 'success' : status === 'missing' || status === 'error' ? 'warning' : 'neutral';
  return <Badge variant={variant}>{label}</Badge>;
}

export function OnboardingPage({ onContinue, onSkip }: OnboardingPageProps) {
  const [checks, setChecks] = useState<OnboardingChecks | null>(null);
  const [loading, setLoading] = useState(true);
  const [rechecking, setRechecking] = useState(false);
  const [progressMessage, setProgressMessage] = useState<string | null>(null);

  const load = async () => {
    const api = window.raybot;
    if (!api) return;
    setLoading(true);
    try {
      const result = await api.getOnboardingSteps();
      setChecks(result as OnboardingChecks);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const api = window.raybot;
    if (!api) return;
    const onState = (state: { status: string; message?: string }) => {
      setProgressMessage(state.message ?? state.status);
    };
    api.onReadyState((s) => onState(s as { status: string; message?: string }));
    return () => setProgressMessage(null);
  }, []);

  const handleRecheck = async () => {
    const api = window.raybot;
    if (!api) return;
    setRechecking(true);
    setProgressMessage('Checking…');
    try {
      await api.recheckDependencies();
      await load();
    } finally {
      setRechecking(false);
      setProgressMessage(null);
    }
  };

  if (loading && !checks) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-neutral-muted">
        <p className="text-body">Checking dependencies…</p>
      </div>
    );
  }

  const ready = checks?.ready ?? false;

  return (
    <div className="max-w-lg mx-auto py-12 px-6">
      <div className="flex justify-center mb-6">
        <img src="https://geeksdobyte.com/assets/img/logotop.png" alt="Logo" className="h-12 w-auto object-contain" />
      </div>
      <h1 className="text-heading-lg text-neutral-text mb-2">Welcome to RAYBot</h1>
      <p className="text-body text-neutral-caption mb-8">
        We need a few things before you can chat. Check the list below and fix any missing items, then click Recheck.
      </p>

      <ul className="space-y-4 mb-8" role="list">
        {(checks?.steps ?? []).map((step) => (
          <li
            key={step.id}
            className={`rounded-panel border p-4 flex flex-col gap-2 ${
              step.status === 'ok'
                ? 'border-success/40 bg-success/10'
                : 'border-default bg-surface'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-body font-medium text-neutral-text">
                {step.label}
                {step.optional && <span className="text-caption text-neutral-caption ml-2">(optional)</span>}
              </span>
              <StepStatusBadge status={step.status} message={step.message} />
            </div>
            {step.instruction && step.status !== 'ok' && (
              <p className="text-caption text-neutral-caption">{step.instruction}</p>
            )}
          </li>
        ))}
      </ul>

      {progressMessage && (
        <p className="text-body text-warning mb-4 animate-pulse">{progressMessage}</p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={handleRecheck} loading={rechecking} disabled={rechecking}>
          {rechecking ? 'Checking…' : 'Recheck'}
        </Button>
        {ready && (
          <Button variant="secondary" onClick={onContinue}>
            Get started
          </Button>
        )}
        {!ready && (
          <Button variant="ghost" onClick={onSkip}>
            Skip for now
          </Button>
        )}
      </div>

      <p className="text-caption text-neutral-caption mt-8">
        On Linux, RAYBot can install Ollama and pull the model automatically when you click Recheck. On other systems, follow the instructions above.
      </p>
    </div>
  );
}
