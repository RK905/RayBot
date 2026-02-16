import { getDb } from './index.js';

export function getOllamaModel(): string {
  const db = getDb();
  const row = db.prepare("SELECT value_text FROM app_settings WHERE key = 'ollama_model'").get() as { value_text: string } | undefined;
  return row?.value_text ?? 'llama3:8b-instruct-q4_K_M';
}
