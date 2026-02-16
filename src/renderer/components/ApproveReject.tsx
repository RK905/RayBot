import { useState } from 'react';
import { Button } from './ui';

declare const window: Window & { raybot?: import('../../global').RaybotApi };

interface ApproveRejectProps {
  sessionId: string;
  stepId: string;
  onApproved?: () => void;
}

export function ApproveReject({ sessionId, stepId, onApproved }: ApproveRejectProps) {
  const [loading, setLoading] = useState(false);

  const handleApprove = async () => {
    const api = window.raybot;
    if (!api) return;
    setLoading(true);
    const result = await api.approveStep(sessionId, stepId);
    setLoading(false);
    if (result.ok) onApproved?.();
  };

  const handleReject = async () => {
    const api = window.raybot;
    if (!api) return;
    setLoading(true);
    await api.rejectStep(sessionId, stepId);
    setLoading(false);
  };

  const handleCancel = () => {
    const api = window.raybot;
    if (api) api.cancelExecution(sessionId);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" onClick={handleApprove} loading={loading} disabled={loading}>
        Approve
      </Button>
      <Button variant="danger" onClick={handleReject} loading={loading} disabled={loading}>
        Reject
      </Button>
      <Button variant="ghost" onClick={handleCancel}>
        Cancel all
      </Button>
    </div>
  );
}
