import { useEffect, useState } from 'react';
import { Button, Input, Card } from '../components/ui';

declare const window: Window & { raybot?: import('../../global').RaybotApi };

type QuickSkill = { command: string; url: string; domain: string; goal: string; selector: string };

const BUILT_IN = [
  { command: 'fllotto', description: 'Get Florida Lottery today\'s results' },
  { command: 'nylotto', description: 'Get NY Lottery today\'s results' },
];

export function QuickSkillsPage() {
  const [skills, setSkills] = useState<QuickSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({ command: '', url: '', domain: '', goal: '', selector: 'body' });
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<QuickSkill | null>(null);

  const load = async () => {
    const api = window.raybot;
    if (!api?.getQuickSkills) return;
    setLoading(true);
    try {
      const list = (await api.getQuickSkills()) as QuickSkill[];
      setSkills(list);
    } catch {
      setSkills([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const showSaved = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addSkill = async () => {
    const api = window.raybot;
    if (!api?.addQuickSkill) return;
    setError(null);
    const command = form.command.trim().toLowerCase().replace(/^\//, '');
    if (!command) {
      setError('Command is required (e.g. mycommand)');
      return;
    }
    if (!form.url.trim()) {
      setError('URL is required');
      return;
    }
    if (!form.domain.trim()) {
      setError('Domain is required (e.g. example.com)');
      return;
    }
    const result = await api.addQuickSkill({
      command: command,
      url: form.url.trim(),
      domain: form.domain.trim(),
      goal: form.goal.trim() || form.url,
      selector: form.selector.trim() || 'body',
    });
    if ('error' in result) {
      setError(result.error);
      return;
    }
    setForm({ command: '', url: '', domain: '', goal: '', selector: 'body' });
    showSaved();
    load();
  };

  const startEdit = (s: QuickSkill) => {
    setEditing(s.command);
    setEditForm({ ...s });
    setError(null);
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditForm(null);
    setError(null);
  };

  const saveEdit = async () => {
    const api = window.raybot;
    if (!api?.updateQuickSkill || !editing || !editForm) return;
    setError(null);
    const result = await api.updateQuickSkill(editing, {
      command: editForm.command.trim().toLowerCase().replace(/^\//, '') || editForm.command,
      url: editForm.url.trim(),
      domain: editForm.domain.trim(),
      goal: editForm.goal.trim(),
      selector: editForm.selector.trim() || 'body',
    });
    if ('error' in result) {
      setError(result.error);
      return;
    }
    cancelEdit();
    showSaved();
    load();
  };

  const deleteSkill = async (command: string) => {
    const api = window.raybot;
    if (!api?.deleteQuickSkill) return;
    if (!window.confirm(`Remove /${command}?`)) return;
    const result = await api.deleteQuickSkill(command);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    showSaved();
    load();
  };

  return (
    <div className="p-6 max-w-2xl space-y-8">
      <h1 className="text-heading-lg text-neutral-text">Quick skills</h1>
      <p className="text-body text-neutral-muted">
        Slash commands that open a URL and extract content (no LLM). Use in chat or Telegram as <code className="rounded bg-elevated px-1">/command</code>.
      </p>
      {saved && (
        <p className="text-body text-success font-medium" role="status">
          Saved.
        </p>
      )}
      {error && (
        <p className="text-body text-danger" role="alert">
          {error}
        </p>
      )}

      <Card title="Built-in">
        <div className="p-4">
          <ul className="list-none space-y-2 text-body text-neutral-muted">
            {BUILT_IN.map((b) => (
              <li key={b.command}>
                <code className="text-neutral-text">/{b.command}</code> — {b.description}
              </li>
            ))}
          </ul>
          <p className="text-caption text-neutral-caption mt-2">These cannot be edited here.</p>
        </div>
      </Card>

      <section>
        <h2 className="text-heading text-neutral-text mb-1">Add quick skill</h2>
        <p className="text-caption text-neutral-caption mb-3">Command name (no slash), full URL, and domain (must be in Settings → Domains).</p>
        <div className="space-y-3">
          <div className="grid grid-cols-[1fr_2fr] gap-2 items-center">
            <label className="text-body text-neutral-muted">Command</label>
            <Input
              placeholder="mycommand"
              value={form.command}
              onChange={(e) => setForm((f) => ({ ...f, command: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-[1fr_2fr] gap-2 items-center">
            <label className="text-body text-neutral-muted">URL</label>
            <Input
              placeholder="https://example.com"
              value={form.url}
              onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-[1fr_2fr] gap-2 items-center">
            <label className="text-body text-neutral-muted">Domain</label>
            <Input
              placeholder="example.com"
              value={form.domain}
              onChange={(e) => setForm((f) => ({ ...f, domain: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-[1fr_2fr] gap-2 items-center">
            <label className="text-body text-neutral-muted">Goal (optional)</label>
            <Input
              placeholder="Short description"
              value={form.goal}
              onChange={(e) => setForm((f) => ({ ...f, goal: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-[1fr_2fr] gap-2 items-center">
            <label className="text-body text-neutral-muted">Selector (optional)</label>
            <Input
              placeholder="body"
              value={form.selector}
              onChange={(e) => setForm((f) => ({ ...f, selector: e.target.value }))}
            />
          </div>
          <Button variant="primary" onClick={addSkill}>
            Add quick skill
          </Button>
        </div>
      </section>

      <section>
        <h2 className="text-heading text-neutral-text mb-1">Your quick skills</h2>
        {loading ? (
          <p className="text-body text-neutral-muted">Loading…</p>
        ) : skills.length === 0 ? (
          <p className="text-body text-neutral-muted">No custom quick skills yet. Add one above.</p>
        ) : (
          <ul className="list-none space-y-3">
            {skills.map((s) => (
              <li key={s.command} className="border border-default rounded-input p-4 bg-elevated/50">
                {editing === s.command && editForm ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                      <span className="text-caption text-neutral-muted">Command</span>
                      <Input
                        value={editForm.command}
                        onChange={(e) => setEditForm((f) => f && { ...f, command: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                      <span className="text-caption text-neutral-muted">URL</span>
                      <Input
                        value={editForm.url}
                        onChange={(e) => setEditForm((f) => f && { ...f, url: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                      <span className="text-caption text-neutral-muted">Domain</span>
                      <Input
                        value={editForm.domain}
                        onChange={(e) => setEditForm((f) => f && { ...f, domain: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                      <span className="text-caption text-neutral-muted">Goal</span>
                      <Input
                        value={editForm.goal}
                        onChange={(e) => setEditForm((f) => f && { ...f, goal: e.target.value })}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="primary" onClick={saveEdit}>
                        Save
                      </Button>
                      <Button variant="secondary" onClick={cancelEdit}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <code className="text-body font-medium text-neutral-text">/{s.command}</code>
                      <div className="flex gap-1">
                        <Button variant="ghost" className="text-body" onClick={() => startEdit(s)}>
                          Edit
                        </Button>
                        <Button variant="ghost" className="text-danger hover:text-danger" onClick={() => deleteSkill(s.command)}>
                          Delete
                        </Button>
                      </div>
                    </div>
                    <p className="text-caption text-neutral-muted mt-1">{s.goal || s.url}</p>
                    <p className="text-caption text-neutral-caption mt-0.5 truncate">{s.url}</p>
                    <p className="text-caption text-neutral-caption">Domain: {s.domain} · Selector: {s.selector}</p>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
