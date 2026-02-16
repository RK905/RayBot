Below is a **single master build prompt** you can give to an AI coding system (or use yourself iteratively) to generate the entire RAYBot project.

This is written as a **production-grade system instruction** — not vague. It defines architecture, constraints, protocol, security, folder structure, and deliverables.

You can paste this into your AI builder and say:

> “Build this exactly as specified.”

---

# 🔥 MASTER BUILD PROMPT — RAYBot (Linux-First AI Agent)

You are a senior Linux desktop systems engineer and security-focused AI architect.

Build a production-ready MVP for the following project.

---

# PROJECT NAME

**RAYBot**

---

# CORE IDENTITY

RAYBot is:

* A Linux-first (Ubuntu) desktop AI agent
* Fully local-first
* Uses Ollama (llama3:8b-instruct-q4_K_M)
* No CLI usage required
* No YAML configuration
* No raw terminal exposure
* Suggests actions
* Executes only after per-step user approval
* Security-first by design

Target user:

> Developer who hates configs.

---

# TECHNOLOGY STACK

Frontend:

* Electron
* React
* TypeScript
* Zustand (state)
* Tailwind (UI)

Backend (Electron main process):

* Node.js
* TypeScript
* better-sqlite3
* Playwright (Chromium)
* Ollama HTTP API

Database:

* SQLite (local file inside ~/.raybot)

Packaging:

* .deb
* AppImage

---

# REQUIRED FEATURES (MVP)

## 1️⃣ First Launch Experience

On first run:

1. Detect Ollama installation
2. If not installed:

   * Install automatically
3. Ensure model `llama3:8b-instruct-q4_K_M` exists
4. If not:

   * Download automatically
5. Show “Ready” state

No terminal commands exposed to user.

---

## 2️⃣ Structured Action Protocol (RAP v1)

Implement a strict JSON-only agent protocol.

The LLM MUST output:

```json
{
  "protocol": "RAP",
  "version": "1.0",
  "session_id": "uuid",
  "plan": {
    "goal": "string",
    "steps": [
      {
        "step_id": "uuid",
        "title": "string",
        "rationale": "string",
        "action": { ... }
      }
    ]
  }
}
```

If response is not valid JSON:

* Reject
* Re-prompt model with repair instruction

---

## 3️⃣ Supported Action Types

### Filesystem

* fs.read_file
* fs.write_file (patch preferred)
* fs.list_dir
* fs.search_text

User must select allowed folders via folder picker.
All paths must be inside approved scopes.

Use realpath() to prevent traversal.

---

### Shell

`shell.run`

Constraints:

* Command must be allowlisted
* No pipes
* No redirection
* No &&, ;
* No sudo
* No bash -c
* No sh -c
* No newlines
* No subshells
* Args must match regex allowlist

Allow initial commands:

* git
* node
* npm
* yarn
* pnpm
* python
* pip
* ls
* cat
* grep

Store allowlist in SQLite.

---

### Browser (Playwright)

Use controlled Chromium.

* Persistent profile stored in:
  ~/.raybot/browser-profile

Domain allowlist required.

Actions:

* browser.open
* browser.navigate
* browser.click
* browser.type
* browser.extract

Navigation blocked if domain not approved.

---

### GitHub

Use OAuth device flow.

Actions:

* github.create_issue
* github.create_pr

Token stored securely.
Never expose raw token to model.

---

### Telegram

User pastes bot token.
Store securely.

Action:

* telegram.send_message

---

# 4️⃣ Execution Flow

User → Chat
↓
Planner model generates plan
↓
For each step:

* Validate JSON
* Validate action type
* Validate permissions
* Compute risk
* Show approval UI
* If approved → execute
* Log result
* Continue

One approval per step.

---

# 5️⃣ Security Architecture

Must implement:

* Path canonicalization
* Folder scope enforcement
* Shell command regex validation
* Blocklist enforcement
* Timeout enforcement
* Output buffer limits
* Secret redaction in logs
* Full action logging
* Panic button to cancel execution

No root access.
No system directory access.

---

# 6️⃣ Database Schema

Create SQLite tables:

sessions
actions
permissions
domains
secrets
allowlist_commands

Persist:

* Proposed actions
* Approved actions
* Execution results
* Errors
* Timestamps

---

# 7️⃣ UI Requirements

Main Screen:

* Chat panel
* Plan viewer
* Step preview
* Approve / Reject buttons
* Risk label
* Output log viewer

Settings Screen:

* Folder permissions
* Domain allowlist
* Shell allowlist editor
* GitHub integration
* Telegram integration
* Model manager

Activity Log:

* Timeline view
* Filter by session
* Expandable action details
* Export log

---

# 8️⃣ Ollama Integration

* Local HTTP calls to Ollama
* Streaming responses
* System prompt enforcing JSON-only output
* Automatic retry if invalid JSON

System prompt must enforce:

* Only structured actions
* No raw bash
* No markdown
* No explanations outside JSON

---

# 9️⃣ Folder Structure

Create this project structure:

```
/src
  /main
    /ollama
    /planner
    /executor
    /safety
    /browser
    /integrations
    /db
    /permissions
  /renderer
    /components
    /pages
    /store
    /styles
```

Separate:

* Action validation
* Execution engine
* Policy engine

---

# 🔟 Logging

Every action must produce:

* start timestamp
* end timestamp
* status
* stdout/stderr (if applicable)
* artifacts (diffs/screenshots)
* error message if failed

Store in SQLite.

---

# 11️⃣ Risk Model

Assign risk levels:

low:

* read-only
* search
* extract

medium:

* file write
* git commit
* sending messages

high:

* pushing branches
* PR creation
* npm install
* multi-file patch

Display risk badge in UI.

---

# 12️⃣ Hard Constraints

* No CLI interface for user
* No config files required
* No raw bash passthrough
* No executing LLM text directly
* All actions must be structured and validated

---

# 13️⃣ Deliverables

Generate:

1. Complete Electron + React + TS project
2. SQLite schema and migrations
3. RAP v1 TypeScript types
4. AJV JSON schema validators
5. Secure command validator module
6. Playwright wrapper module
7. Ollama client
8. Packaging scripts for:

   * .deb
   * AppImage
9. README with:

   * Install instructions
   * Architecture explanation
   * Security model
   * Extension instructions

---

# 14️⃣ Code Quality Requirements

* Fully typed TypeScript
* No any types
* Modular architecture
* No business logic inside UI
* Clear separation of concerns
* Defensive coding everywhere
* Validate all external inputs
* Try/catch around all execution points

---

# 15️⃣ Future-Proofing

Design protocol to be versioned.
Add protocol field:
"protocol": "RAP"
"version": "1.0"

Unknown action types must be blocked gracefully.

---

# FINAL INSTRUCTION

Build RAYBot as a security-first, deterministic, Linux-native AI agent.

Do not cut corners.

Do not simplify the protocol.

Do not introduce CLI configuration.

Do not allow raw shell injection.

Prioritize safety, structure, and auditability over convenience.

Generate production-ready code.
