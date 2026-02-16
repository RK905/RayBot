import { useState, useCallback, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Button, Input, Select } from './ui';

declare const window: Window & { raybot?: import('../../global').RaybotApi };

interface ChatPanelProps {
  sessionId: string | null;
}

export function ChatPanel({ sessionId }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sessionTitleEdit, setSessionTitleEdit] = useState('');
  const setCurrentSession = useAppStore((s) => s.setCurrentSession);
  const setSessions = useAppStore((s) => s.setSessions);
  const resetPlanStream = useAppStore((s) => s.resetPlanStream);
  const sessions = useAppStore((s) => s.sessions);

  const currentSession = sessionId ? sessions.find((s) => s.id === sessionId) : null;
  const displayTitle = currentSession?.title || currentSession?.id?.slice(0, 8) || 'New chat';

  useEffect(() => {
    setSessionTitleEdit(displayTitle);
  }, [sessionId, displayTitle]);

  const createNew = useCallback(async () => {
    const api = window.raybot;
    if (!api) return;
    const { id } = await api.createSession();
    setCurrentSession(id);
    setSessions((await api.listSessions()) as { id: string; title: string; created_at: string }[]);
  }, [setCurrentSession, setSessions]);

  const saveSessionTitle = useCallback(async () => {
    const api = window.raybot;
    if (!api || !sessionId) return;
    const title = sessionTitleEdit.trim() || 'New chat';
    await api.setSessionTitle(sessionId, title);
    setSessions((await api.listSessions()) as { id: string; title: string; created_at: string }[]);
  }, [sessionId, sessionTitleEdit, setSessions]);

  const send = useCallback(async () => {
    const api = window.raybot;
    const sid = sessionId;
    if (!api || !sid || !input.trim()) return;
    setSending(true);
    resetPlanStream();
    const result = await api.sendMessage(sid, input.trim());
    setSending(false);
    if (result.ok) {
      setInput('');
    } else {
      console.error(result.error);
    }
  }, [sessionId, input, resetPlanStream]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="p-3 border-b border-default flex flex-col gap-2">
        <div className="flex gap-2">
          <Select
            className="flex-1 min-w-0"
            value={sessionId ?? ''}
            onChange={(e) => setCurrentSession(e.target.value || null)}
            aria-label="Select session"
          >
            <option value="">New chat</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title || s.id.slice(0, 8)}
              </option>
            ))}
          </Select>
          <Button variant="secondary" onClick={createNew}>
            New
          </Button>
        </div>
        {sessionId && (
          <Input
            className="text-sm"
            value={sessionTitleEdit}
            onChange={(e) => setSessionTitleEdit(e.target.value)}
            onBlur={saveSessionTitle}
            onKeyDown={(e) => e.key === 'Enter' && saveSessionTitle()}
            placeholder="Session name"
            aria-label="Session name"
          />
        )}
      </div>
      <div className="flex-1 overflow-auto p-3">
        <p className="text-caption text-neutral-caption">
          Type a request. RAYBot will propose a plan (RAP) for your approval.
        </p>
      </div>
      <div className="p-3 border-t border-default flex gap-2">
        <Input
          placeholder="Ask RAYBot..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
          disabled={sending}
          aria-label="Message"
        />
        <Button variant="primary" onClick={send} loading={sending} disabled={!input.trim()}>
          Send
        </Button>
      </div>
    </div>
  );
}
