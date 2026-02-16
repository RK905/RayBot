import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Button } from './ui';

declare const window: Window & { raybot?: import('../../global').RaybotApi };

interface LogViewerProps {
  sessionId: string | null;
}

interface ActionRow {
  id: string;
  session_id: string;
  step_id: string;
  type: string;
  status: string;
  result_json: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
}

export function LogViewer({ sessionId }: LogViewerProps) {
  const [actions, setActions] = useState<ActionRow[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const activityRefreshAt = useAppStore((s) => s.activityRefreshAt);

  useEffect(() => {
    const api = window.raybot;
    if (!api) return;
    api.getActions(sessionId ?? undefined).then((a) => setActions((a ?? []) as ActionRow[]));
  }, [sessionId, activityRefreshAt]);

  const exportLog = async () => {
    const api = window.raybot;
    if (!api) return;
    const json = await api.exportLog(sessionId ?? undefined);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `raybot-log-${sessionId ?? 'all'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="flex-1 overflow-auto flex flex-col min-h-0">
      <div className="flex items-center justify-between px-3 py-2 border-b border-default">
        <span className="text-body font-medium text-neutral-muted">Activity</span>
        <Button variant="ghost" onClick={exportLog}>
          Export
        </Button>
      </div>
      <ul className="flex-1 overflow-auto p-3 space-y-1" role="list">
        {actions.map((a) => (
          <li key={a.id} className="border-l-2 border-default pl-3 py-2">
            <button
              className="text-left w-full text-body text-neutral-text hover:text-neutral-muted flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface rounded-input"
              onClick={() => setExpandedId(expandedId === a.id ? null : a.id)}
              aria-expanded={expandedId === a.id}
            >
              <span
                className="shrink-0 transition-transform duration-150"
                aria-hidden
              >
                {expandedId === a.id ? '▼' : '▶'}
              </span>
              <span className="min-w-0 truncate">
                {a.type} — {a.status}
              </span>
              <span className="text-caption text-neutral-caption shrink-0">{a.created_at}</span>
            </button>
            {expandedId === a.id && (
              <div className="mt-2 ml-5 p-3 rounded-input bg-elevated border border-default text-code text-neutral-muted overflow-auto max-h-40">
                {a.result_json && <pre className="whitespace-pre-wrap break-all">{a.result_json}</pre>}
                {a.started_at && <p className="mt-1">Started: {a.started_at}</p>}
                {a.ended_at && <p>Ended: {a.ended_at}</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
