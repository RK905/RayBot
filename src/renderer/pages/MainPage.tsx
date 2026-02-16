import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ChatPanel } from '../components/ChatPanel';
import { PlanViewer } from '../components/PlanViewer';
import { StepPreview } from '../components/StepPreview';
import { LogViewer } from '../components/LogViewer';
import { Card, Tabs } from '../components/ui';

declare const window: Window & { raybot?: import('../../global').RaybotApi };

export function MainPage() {
  const currentSessionId = useAppStore((s) => s.currentSessionId);
  const sessions = useAppStore((s) => s.sessions);
  const setSessions = useAppStore((s) => s.setSessions);
  const setCurrentSession = useAppStore((s) => s.setCurrentSession);
  const [activeTab, setActiveTab] = useState<'chat' | 'activity'>('chat');

  useEffect(() => {
    const api = window.raybot;
    if (!api) return;
    api.listSessions().then((list) => {
      setSessions(list as { id: string; title: string; created_at: string }[]);
      if (list.length === 0) {
        api.createSession().then(({ id }) => {
          setCurrentSession(id);
          api.listSessions().then(setSessions);
        });
      }
    });
  }, [setSessions, setCurrentSession]);

  useEffect(() => {
    if (!currentSessionId && sessions.length > 0) {
      setCurrentSession(sessions[0].id);
    }
  }, [currentSessionId, sessions, setCurrentSession]);

  return (
    <div className="h-full grid grid-cols-12 gap-4 p-4 min-w-0">
      <div className="col-span-4 flex flex-col min-w-0 min-h-0">
        <Card className="flex-1 flex flex-col min-h-0">
          <Tabs
            tabs={[
              { id: 'chat', label: 'Chat', content: <ChatPanel sessionId={currentSessionId} /> },
              { id: 'activity', label: 'Activity', content: <LogViewer sessionId={currentSessionId} /> },
            ]}
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as 'chat' | 'activity')}
          />
        </Card>
      </div>
      <div className="col-span-5 flex flex-col min-w-0 min-h-0">
        <Card title="Plan" className="flex-1 min-h-0">
          <PlanViewer />
        </Card>
      </div>
      <div className="col-span-3 flex flex-col min-w-0 min-h-0">
        <Card title="Steps – approve all, then run" className="flex-1 min-h-0">
          <StepPreview sessionId={currentSessionId} />
        </Card>
      </div>
    </div>
  );
}
