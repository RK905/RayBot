import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ApproveReject } from './ApproveReject';
import { Badge, Button, EmptyState } from './ui';

declare const window: Window & { raybot?: import('../../global').RaybotApi };

interface StepPreviewProps {
  sessionId: string | null;
}

export function StepPreview({ sessionId }: StepPreviewProps) {
  const plan = useAppStore((s) => s.plan);
  const approvedStepIds = useAppStore((s) => s.approvedStepIds);
  const setApprovedStepIds = useAppStore((s) => s.setApprovedStepIds);
  const [running, setRunning] = useState(false);

  if (!plan || !sessionId) {
    return (
      <EmptyState
        title="Approve all steps, then run"
        description="Send a message and wait for a plan. Approve each step, then click Run plan."
      />
    );
  }

  const steps = plan.plan.steps;
  const allApproved = steps.length > 0 && steps.every((s) => approvedStepIds.includes(s.step_id));

  const handleRunPlan = async () => {
    const api = window.raybot;
    if (!api || !allApproved) return;
    setRunning(true);
    const result = await api.runApprovedSteps(sessionId);
    setRunning(false);
    if (!result.ok) {
      console.error(result.error);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {steps.map((step, i) => {
          const approved = approvedStepIds.includes(step.step_id);
          const riskLevel = step.action.risk?.level ?? 'medium';
          const riskVariant = riskLevel === 'low' ? 'success' : riskLevel === 'high' ? 'danger' : 'warning';
          return (
            <div
              key={step.step_id}
              className="rounded-input bg-elevated/50 border border-default p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-caption text-neutral-caption font-medium">
                  {i + 1}. {step.title}
                </span>
                {approved ? (
                  <Badge variant="success">Approved</Badge>
                ) : (
                  <Badge variant={riskVariant}>{riskLevel}</Badge>
                )}
              </div>
              <p className="text-caption text-neutral-caption">{step.rationale}</p>
              <pre className="text-code text-neutral-muted text-xs bg-base rounded p-2 overflow-auto max-h-24 border border-default">
                {JSON.stringify(step.action.payload, null, 2)}
              </pre>
              {!approved && (
                <ApproveReject
                  sessionId={sessionId}
                  stepId={step.step_id}
                  onApproved={() => setApprovedStepIds((prev) => (prev.includes(step.step_id) ? prev : [...prev, step.step_id]))}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="p-3 border-t border-default flex flex-col gap-2">
        <p className="text-caption text-neutral-caption">
          {allApproved
            ? 'All steps approved. Click Run plan to execute.'
            : `${approvedStepIds.length} / ${steps.length} steps approved.`}
        </p>
        <Button
          variant="primary"
          onClick={handleRunPlan}
          loading={running}
          disabled={!allApproved || running}
        >
          Run plan
        </Button>
      </div>
    </div>
  );
}
