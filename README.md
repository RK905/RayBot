# RAYBot

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

**Linux-first local AI agent with per-step approval.** Uses [Ollama](https://ollama.com) locally, proposes structured actions (RAP v1), and executes only after you approve each step.

## Features

- **Local-first** — Ollama runs on your machine; no cloud required
- **Per-step approval** — Review and approve every action before it runs
- **Structured output (RAP v1)** — All LLM output validated as JSON; no raw bash, no markdown
- **File system** — Read, write, search within user-approved folders
- **Safe shell** — Allowlisted commands only (git, node, npm, etc.); no pipes, `sudo`, or `bash -c`
- **Browser automation** — Playwright with domain allowlist
- **Integrations** — GitHub (PRs, issues), Telegram bot
- **Quick skills** — Slash commands to open URLs and extract content (no LLM)

## Prerequisites

- **Node.js** 18+
- **Ollama** — RAYBot can install it automatically on first launch (Linux)

## Install

### From source

```bash
git clone https://github.com/YOUR_USERNAME/RayBot.git
cd RayBot
npm install
npm run build
npm run dev
```

For development with hot reload, run in separate terminals:

```bash
npm run dev:renderer
npm run dev:main
```

### Linux packages

| Package | Command | Output |
|---------|---------|--------|
| .deb | `npm run dist:deb` | `release/*.deb` |
| AppImage | `npm run dist:appimage` | `release/*.AppImage` |

## Architecture

- **Electron main** — Node.js, SQLite (`~/.raybot`), Ollama HTTP client, Playwright (Chromium), safe shell executor, GitHub/Telegram integrations
- **Renderer** — React + TypeScript + Zustand + Tailwind. Chat, plan viewer, step preview, approve/reject, activity log, settings
- **RAP v1** — All LLM output validated as JSON (plan with typed steps and actions)

```mermaid
flowchart LR
  User --> Chat
  Chat --> Planner
  Planner --> Ollama
  Planner --> Validator
  Validator --> StepPreview
  StepPreview --> Approve
  Approve --> Executor
  Executor --> FS
  Executor --> Shell
  Executor --> Browser
  Executor --> GitHub
  Executor --> Telegram
```

## Security model

| Area | Control |
|------|---------|
| **Paths** | User picks allowed folders; all paths canonicalized and checked. No `/etc`, `/usr`, `/root` |
| **Shell** | Commands on allowlist only; args validated by policy. No pipes, redirection, `&&`, `;`, `sudo` |
| **Browser** | Domain allowlist; navigation blocked to unapproved domains. Profile under `~/.raybot/browser-profile` |
| **Secrets** | Tokens stored under `~/.raybot`; never sent to the model; redacted in logs |
| **Execution** | One approval per step; timeouts and output limits; full action log; cancel anytime |

## Extending

- **New action types** — Add the type in `src/main/rap/types.ts` and `schemas.ts` (KNOWN_ACTION_TYPES), then implement in `src/main/executor/dispatcher.ts` and a new runner (e.g. `executor/myFeature.ts`).
- **New integrations** — Add under `src/main/integrations/`, use SecretRef for tokens, wire in the dispatcher.

## License

MIT
