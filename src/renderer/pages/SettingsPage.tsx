import { useEffect, useState } from 'react';
import { Button, Input, Card, Badge } from '../components/ui';

declare const window: Window & { raybot?: import('../../global').RaybotApi };

type TelegramStatus = { hasToken: boolean; status: string; message?: string };

export function SettingsPage() {
  const [folderScopes, setFolderScopes] = useState<{ id: string; path: string }[]>([]);
  const [domains, setDomains] = useState<string[]>([]);
  const [newDomain, setNewDomain] = useState('');
  const [allowlist, setAllowlist] = useState<{ command: string; enabled: boolean }[]>([]);
  const [ollamaModel, setOllamaModel] = useState('');
  const [telegramToken, setTelegramToken] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [saved, setSaved] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [dependencyStatus, setDependencyStatus] = useState<string | null>(null);
  const [telegramStatus, setTelegramStatus] = useState<TelegramStatus | null>(null);

  useEffect(() => {
    const api = window.raybot;
    if (!api) return;
    api.getTelegramStatus?.().then((s: TelegramStatus) => setTelegramStatus(s));
    api.onTelegramStatus?.(setTelegramStatus);
  }, []);

  useEffect(() => {
    const api = window.raybot;
    if (!api) return;
    api.getSettings().then((s: unknown) => {
      const settings = s as {
        folderScopes: { id: string; path: string }[];
        domains: string[];
        allowlistCommands: { command: string; enabled: boolean }[];
        ollamaModel: string;
      };
      setFolderScopes(settings.folderScopes ?? []);
      setDomains(settings.domains ?? []);
      setAllowlist(
        (settings.allowlistCommands ?? []).map((c) => ({ command: c.command, enabled: c.enabled }))
      );
      setOllamaModel(settings.ollamaModel ?? 'llama3:8b-instruct-q4_K_M');
    });
  }, []);

  const showSaved = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addFolder = async () => {
    const api = window.raybot;
    if (!api) return;
    const result = await api.pickFolder();
    if ('path' in result) {
      const added = await api.addFolderScope(result.path);
      if ('id' in added) {
        setFolderScopes((prev) => [...prev, { id: added.id, path: result.path }]);
      }
    }
  };

  const removeFolder = (id: string) => {
    setFolderScopes((prev) => prev.filter((s) => s.id !== id));
  };

  const saveFolders = async () => {
    const api = window.raybot;
    if (api) await api.setFolderScopes(folderScopes);
    showSaved();
  };

  const addDomain = async () => {
    if (!newDomain.trim()) return;
    const api = window.raybot;
    if (api) {
      await api.addDomain(newDomain.trim());
      setDomains((prev) => [...prev, newDomain.trim()]);
      setNewDomain('');
    }
  };

  const removeDomain = async (d: string) => {
    const api = window.raybot;
    if (api) {
      await api.removeDomain(d);
      setDomains((prev) => prev.filter((x) => x !== d));
    }
  };

  const saveModel = async () => {
    const api = window.raybot;
    if (api) await api.setOllamaModel(ollamaModel);
    showSaved();
  };

  const saveTelegram = async () => {
    const api = window.raybot;
    if (api && telegramToken.trim()) {
      await api.setSecret('sec_telegram_bot_token', 'Telegram bot token', telegramToken.trim());
      setTelegramToken('');
      showSaved();
      const status = await api.getTelegramStatus?.();
      if (status) setTelegramStatus(status);
    }
  };

  const saveGithub = async () => {
    const api = window.raybot;
    if (api && githubToken.trim()) await api.setSecret('sec_github_token', 'GitHub OAuth token', githubToken.trim());
    setGithubToken('');
    showSaved();
  };

  const handleRecheckDependencies = async () => {
    const api = window.raybot;
    if (!api) return;
    setRechecking(true);
    setDependencyStatus(null);
    try {
      await api.recheckDependencies();
      const steps = await api.getOnboardingSteps();
      const ready = (steps as { ready: boolean }).ready;
      setDependencyStatus(ready ? 'All dependencies ready.' : 'Some dependencies are still missing. See onboarding or run Recheck again.');
    } catch (e) {
      setDependencyStatus(String(e));
    } finally {
      setRechecking(false);
    }
  };

  const saveAllowlist = async () => {
    const api = window.raybot;
    if (api) await api.setAllowlistCommands(allowlist);
    showSaved();
  };

  return (
    <div className="p-6 max-w-2xl space-y-8">
      <h1 className="text-heading-lg text-neutral-text">Settings</h1>
      {saved && (
        <p className="text-body text-success font-medium" role="status">
          Saved.
        </p>
      )}

      <Card title="Dependencies">
        <div className="p-4">
          <p className="text-caption text-neutral-caption mb-3">Ollama and the default model are required. Recheck to install or fix.</p>
          <Button variant="secondary" onClick={handleRecheckDependencies} loading={rechecking} disabled={rechecking}>
            {rechecking ? 'Checking…' : 'Recheck dependencies'}
          </Button>
          {dependencyStatus && (
            <p className={`text-body mt-3 ${dependencyStatus.startsWith('All') ? 'text-success' : 'text-neutral-muted'}`}>
              {dependencyStatus}
            </p>
          )}
        </div>
      </Card>

      <section className="border-b border-default pb-6">
        <h2 className="text-heading text-neutral-text mb-1">Folder permissions</h2>
        <p className="text-caption text-neutral-caption mb-3">Allowed folders for file and shell actions.</p>
        <ul className="list-none space-y-2 mb-3">
          {folderScopes.map((s) => (
            <li key={s.id} className="flex items-center gap-2 text-body text-neutral-text">
              <span className="truncate flex-1 min-w-0">{s.path}</span>
              <Button variant="ghost" className="text-danger hover:text-danger shrink-0" onClick={() => removeFolder(s.id)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={addFolder}>Add folder</Button>
          <Button variant="secondary" onClick={saveFolders}>Save</Button>
        </div>
      </section>

      <section className="border-b border-default pb-6">
        <h2 className="text-heading text-neutral-text mb-1">Domain allowlist (browser)</h2>
        <p className="text-caption text-neutral-caption mb-3">Domains the browser can navigate to.</p>
        <div className="flex gap-2 mb-3">
          <Input placeholder="example.com" value={newDomain} onChange={(e) => setNewDomain(e.target.value)} />
          <Button variant="secondary" onClick={addDomain}>Add</Button>
        </div>
        <ul className="list-none space-y-2">
          {domains.map((d) => (
            <li key={d} className="flex items-center gap-2 text-body text-neutral-text">
              <span className="flex-1">{d}</span>
              <Button variant="ghost" className="text-danger hover:text-danger shrink-0" onClick={() => removeDomain(d)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-b border-default pb-6">
        <h2 className="text-heading text-neutral-text mb-1">Shell allowlist</h2>
        <p className="text-caption text-neutral-caption mb-3">Allowed commands for shell.run.</p>
        <ul className="space-y-2 mb-3">
          {allowlist.map((c) => (
            <li key={c.command}>
              <label className="flex items-center gap-2 text-body text-neutral-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={c.enabled}
                  onChange={() => setAllowlist((prev) => prev.map((x) => x.command === c.command ? { ...x, enabled: !x.enabled } : x))}
                  className="rounded border-default bg-elevated focus-visible:ring-2 focus-visible:ring-primary/40"
                />
                {c.command}
              </label>
            </li>
          ))}
        </ul>
        <Button variant="secondary" onClick={saveAllowlist}>Save allowlist</Button>
      </section>

      <section className="border-b border-default pb-6">
        <h2 className="text-heading text-neutral-text mb-1">Ollama model</h2>
        <div className="flex gap-2 mt-2">
          <Input value={ollamaModel} onChange={(e) => setOllamaModel(e.target.value)} className="flex-1" />
          <Button variant="secondary" onClick={saveModel}>Save</Button>
        </div>
      </section>

      <section className="border-b border-default pb-6">
        <h2 className="text-heading text-neutral-text mb-1">GitHub token</h2>
        <p className="text-caption text-neutral-caption mb-2">Paste token (stored securely).</p>
        <div className="flex gap-2">
          <Input type="password" placeholder="ghp_..." value={githubToken} onChange={(e) => setGithubToken(e.target.value)} className="flex-1" />
          <Button variant="secondary" onClick={saveGithub}>Save</Button>
        </div>
      </section>

      <section>
        <h2 className="text-heading text-neutral-text mb-1">Telegram bot token</h2>
        <p className="text-caption text-neutral-caption mb-2">Paste bot token (stored securely). Only new messages after you save are handled.</p>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {telegramStatus && (
            <>
              <span className="text-body text-neutral-muted">
                Token: {telegramStatus.hasToken ? 'Saved' : 'Not set'}
              </span>
              <span className="text-body text-neutral-muted">·</span>
              <span className="text-body text-neutral-muted">Connection:</span>
              <Badge
                variant={
                  telegramStatus.status === 'polling' ? 'success' :
                  telegramStatus.status === 'error' ? 'danger' : 'neutral'
                }
              >
                {telegramStatus.status === 'polling'
                  ? 'Connected'
                  : telegramStatus.status === 'error'
                    ? (telegramStatus.message ? `Error: ${telegramStatus.message.slice(0, 50)}${telegramStatus.message.length > 50 ? '…' : ''}` : 'Error')
                    : 'Disconnected'}
              </Badge>
            </>
          )}
        </div>
        <div className="flex gap-2">
          <Input type="password" placeholder="Bot token" value={telegramToken} onChange={(e) => setTelegramToken(e.target.value)} className="flex-1" />
          <Button variant="secondary" onClick={saveTelegram}>Save</Button>
        </div>
      </section>
    </div>
  );
}
