import { useAppStore } from '../store/useAppStore';
import { EmptyState } from './ui';

export function PlanViewer() {
  const plan = useAppStore((s) => s.plan);
  const planStream = useAppStore((s) => s.planStream);
  const planError = useAppStore((s) => s.planError);

  if (planError) {
    return (
      <div className="flex-1 overflow-auto p-4">
        <p className="text-body font-medium text-danger">Error</p>
        <p className="text-body text-neutral-muted mt-1">{planError}</p>
      </div>
    );
  }

  if (plan) {
    return (
      <div className="flex-1 overflow-auto min-h-0 flex flex-col">
        <div className="p-4 space-y-4">
          <p className="text-body text-neutral-text">{plan.plan.goal}</p>
          <ul className="space-y-2" role="list">
            {plan.plan.steps.map((step, i) => (
              <li
                key={step.step_id}
                className="flex gap-3 rounded-input bg-elevated/50 px-3 py-2 text-body text-neutral-text"
              >
                <span className="text-neutral-caption font-medium shrink-0">{i + 1}.</span>
                <span>{step.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (planStream) {
    return (
      <div className="flex-1 overflow-auto min-h-0 flex flex-col">
        <div className="px-3 py-2 border-b border-default text-caption text-neutral-caption font-medium">
          Streaming…
        </div>
        <pre className="flex-1 overflow-auto p-4 text-code text-neutral-muted whitespace-pre-wrap break-all animate-pulse">
          {planStream}
        </pre>
      </div>
    );
  }

  return (
    <EmptyState
      title="Plan will appear here after you send a message."
      description="Send a request from the Chat panel to generate a step-by-step plan."
    />
  );
}
