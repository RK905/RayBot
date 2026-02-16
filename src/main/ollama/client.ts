const OLLAMA_BASE = 'http://127.0.0.1:11434';

export interface OllamaStreamChunk {
  model?: string;
  response?: string;
  done?: boolean;
  error?: string;
}

/**
 * Check if Ollama is reachable.
 */
export async function ollamaAvailable(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, { signal: controller.signal });
    clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * List models (to check if a specific model exists).
 */
export async function listModels(): Promise<{ name: string }[]> {
  const res = await fetch(`${OLLAMA_BASE}/api/tags`);
  if (!res.ok) throw new Error('Failed to list models');
  const body = (await res.json()) as { models?: { name: string }[] };
  return body.models ?? [];
}

/**
 * Pull a model by name. Resolves when pull is complete (or model already exists).
 */
export async function pullModel(model: string): Promise<void> {
  const res = await fetch(`${OLLAMA_BASE}/api/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: model }),
  });
  if (!res.ok) throw new Error(`Pull failed: ${res.status}`);
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
  }
}

/**
 * Generate with streaming. Yields text chunks; caller must assemble and parse JSON.
 */
export async function* generateStream(
  model: string,
  prompt: string,
  system: string
): AsyncGenerator<string, void, undefined> {
  const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, system, stream: true }),
  });
  if (!res.ok) throw new Error(`Generate failed: ${res.status}`);
  const body = res.body;
  if (!body) return;
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed) as OllamaStreamChunk;
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.response) yield parsed.response;
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }
  if (buffer.trim()) {
    try {
      const parsed = JSON.parse(buffer.trim()) as OllamaStreamChunk;
      if (parsed.response) yield parsed.response;
    } catch {
      // ignore final partial line
    }
  }
}
