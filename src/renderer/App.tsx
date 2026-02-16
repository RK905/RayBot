import { useEffect, useState } from 'react';
import { MainPage } from './pages/MainPage';
import { SettingsPage } from './pages/SettingsPage';
import { QuickSkillsPage } from './pages/QuickSkillsPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { useAppStore } from './store/useAppStore';
import { Badge, Button, Card } from './components/ui';

declare const window: Window & { raybot?: import('../global').RaybotApi };

type DomainApprovalPending = { requestId: string; domain: string } | null;

function App() {
  const [page, setPage] = useState<'main' | 'settings' | 'quick-skills'>('main');
  const [domainApproval, setDomainApproval] = useState<DomainApprovalPending>(null);
  const readyState = useAppStore((s) => s.readyState);
  const onboardingSkipped = useAppStore((s) => s.onboardingSkipped);
  const setReadyState = useAppStore((s) => s.setReadyState);
  const setOnboardingSkipped = useAppStore((s) => s.setOnboardingSkipped);
  const setPlan = useAppStore((s) => s.setPlan);
  const setPlanError = useAppStore((s) => s.setPlanError);
  const appendPlanChunk = useAppStore((s) => s.appendPlanChunk);
  const resetPlanStream = useAppStore((s) => s.resetPlanStream);
  const setCurrentSession = useAppStore((s) => s.setCurrentSession);
  const setSessions = useAppStore((s) => s.setSessions);
  const refreshActivity = useAppStore((s) => s.refreshActivity);

  const showOnboarding = !onboardingSkipped && readyState.status !== 'ready';

  useEffect(() => {
    const api = window.raybot;
    if (!api) return;
    api.getReadyState().then(setReadyState);
    api.onReadyState((s) => setReadyState(s as { status: string; message?: string }));
    api.onPlanChunk(appendPlanChunk);
    api.onPlanComplete((plan) => {
      setPlan(plan as import('./store/useAppStore').PlanMessage);
      resetPlanStream();
    });
    api.onPlanError((err) => {
      setPlanError(err);
      resetPlanStream();
    });
  }, [setReadyState, setPlan, setPlanError, appendPlanChunk, resetPlanStream]);

  useEffect(() => {
    const api = window.raybot;
    if (!api) return;
    api.onTelegramSessionCreated(async (sessionId) => {
      setCurrentSession(sessionId);
      const list = (await api.listSessions()) as { id: string; title: string; created_at: string }[];
      setSessions(list);
    });
  }, [setCurrentSession, setSessions]);

  useEffect(() => {
    const api = window.raybot;
    if (!api?.onTelegramPlanAccepted) return;
    api.onTelegramPlanAccepted(async (sessionId) => {
      setCurrentSession(sessionId);
      const list = (await api.listSessions()) as { id: string; title: string; created_at: string }[];
      setSessions(list);
      refreshActivity();
    });
  }, [setCurrentSession, setSessions, refreshActivity]);

  useEffect(() => {
    const api = window.raybot;
    if (!api?.onDomainApprovalRequested) return;
    api.onDomainApprovalRequested((payload) => setDomainApproval(payload));
  }, []);

  const handleDomainApprove = async () => {
    if (!domainApproval) return;
    const api = window.raybot;
    if (api) await api.respondToDomainApproval(domainApproval.requestId, true);
    setDomainApproval(null);
  };

  const handleDomainDeny = async () => {
    if (!domainApproval) return;
    const api = window.raybot;
    if (api) await api.respondToDomainApproval(domainApproval.requestId, false);
    setDomainApproval(null);
  };

  if (showOnboarding) {
    return (
      <div className="min-h-screen flex flex-col bg-base text-neutral-text">
        {domainApproval && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="domain-approval-title-onboard">
            <Card className="max-w-md w-full p-6 shadow-lg">
              <h2 id="domain-approval-title-onboard" className="text-heading text-neutral-text mb-2">Allow domain?</h2>
              <p className="text-body text-neutral-muted mb-4">
                A step wants to open <strong className="text-neutral-text">{domainApproval.domain}</strong>. Add it to Settings &gt; Domains?
              </p>
              <div className="flex gap-2 justify-end">
                <Button variant="secondary" onClick={handleDomainDeny}>Deny</Button>
                <Button variant="primary" onClick={handleDomainApprove}>Approve</Button>
              </div>
            </Card>
          </div>
        )}
        <header className="sticky top-0 z-10 h-14 flex items-center gap-3 border-b border-default bg-surface px-4">
          <img src="https://geeksdobyte.com/assets/img/logotop.png" alt="Logo" className="h-8 w-auto object-contain" />
          <span className="text-heading-lg text-neutral-text">RAYBot</span>
        </header>
        <main className="flex-1 overflow-auto">
          <OnboardingPage
            onContinue={() => setOnboardingSkipped(true)}
            onSkip={() => setOnboardingSkipped(true)}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-base text-neutral-text">
      {domainApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="domain-approval-title">
          <Card className="max-w-md w-full p-6 shadow-lg">
            <h2 id="domain-approval-title" className="text-heading text-neutral-text mb-2">Allow domain?</h2>
            <p className="text-body text-neutral-muted mb-4">
              A step wants to open <strong className="text-neutral-text">{domainApproval.domain}</strong>. Add it to Settings &gt; Domains?
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" onClick={handleDomainDeny}>
                Deny
              </Button>
              <Button variant="primary" onClick={handleDomainApprove}>
                Approve
              </Button>
            </div>
          </Card>
        </div>
      )}
      <header className="sticky top-0 z-10 h-14 flex items-center gap-3 border-b border-default bg-surface px-4">
        <img src="https://geeksdobyte.com/assets/img/logotop.png" alt="Logo" className="h-7 w-auto object-contain" />
        <span className="text-heading-lg text-neutral-text">RAYBot</span>
        <ReadyBadge />
        <nav className="ml-6 flex gap-1" role="navigation" aria-label="Main">
          <button
            className={`rounded-input px-3 py-2 text-body font-medium transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-base ${
              page === 'main' ? 'bg-elevated text-neutral-text' : 'text-neutral-caption hover:text-neutral-muted'
            }`}
            onClick={() => setPage('main')}
          >
            Chat
          </button>
          <button
            className={`rounded-input px-3 py-2 text-body font-medium transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-base ${
              page === 'quick-skills' ? 'bg-elevated text-neutral-text' : 'text-neutral-caption hover:text-neutral-muted'
            }`}
            onClick={() => setPage('quick-skills')}
          >
            Quick skills
          </button>
          <button
            className={`rounded-input px-3 py-2 text-body font-medium transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-base ${
              page === 'settings' ? 'bg-elevated text-neutral-text' : 'text-neutral-caption hover:text-neutral-muted'
            }`}
            onClick={() => setPage('settings')}
          >
            Settings
          </button>
        </nav>
      </header>
      <main className="flex-1 overflow-hidden">
        {page === 'main' && <MainPage />}
        {page === 'quick-skills' && <QuickSkillsPage />}
        {page === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}

function ReadyBadge() {
  const readyState = useAppStore((s) => s.readyState);
  const status = readyState.status;
  const variant = status === 'ready' ? 'success' : status === 'error' ? 'danger' : 'warning';
  return (
    <Badge variant={variant}>
      {status === 'ready' ? 'Ready' : readyState.message ?? status}
    </Badge>
  );
}

export default App;
