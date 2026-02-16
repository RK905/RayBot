Below is a **production-ready structured action protocol** for **RAYBot** (Linux-first, local Ollama, Electron, per-step approval, allowlisted shell, folder picker, Playwright sandbox, GitHub + Telegram integrations).

It’s designed so the model **never executes arbitrary text**, only **typed actions** that your runtime validates, previews, and runs.

---

# RAYBot Structured Action Protocol (RAP) v1

## Goals

* **Deterministic execution**: LLM proposes actions; runtime executes.
* **Safety by construction**: No raw shell strings or unbounded file/browser access.
* **Per-step approval**: every action is previewable & approvable.
* **Auditability**: complete, replayable log of intent → proposal → approval → result.
* **Extensible**: new actions can be added without breaking compatibility.

---

## 1) Message Contract Between LLM and Runtime

LLM outputs **only** a single JSON object:

```json
{
  "protocol": "RAP",
  "version": "1.0",
  "session_id": "uuid",
  "proposed_by": "planner",
  "plan": {
    "goal": "string",
    "steps": [
      {
        "step_id": "uuid",
        "title": "string",
        "rationale": "string",
        "action": { /* typed action */ }
      }
    ]
  }
}
```

### Hard rules

* Output must be **strict JSON** (no markdown, no prose outside JSON).
* Exactly **one action per step**.
* No shell scripts, no pipes, no redirection, no `&&`, no `;`.
* Any secrets must be referenced by **secret handles**, never literal tokens.

If validation fails: runtime rejects and re-prompts with a strict “repair” prompt.

---

## 2) Action Envelope (All Actions)

Every action shares this envelope:

```json
{
  "type": "action.type",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 120000,
  "risk": {
    "level": "low|medium|high",
    "reasons": ["string"]
  },
  "preview": {
    "summary": "string",
    "effects": ["string"],
    "artifacts": []
  },
  "payload": {}
}
```

### Runtime-owned fields

The LLM may propose `risk` + `preview`, but **runtime recomputes** them and overwrites if needed.

---

## 3) Core Data Types

### PathRef (safe path references)

```json
{ "path": "/home/user/Projects/foo", "scope_id": "fs-scope-uuid" }
```

* `scope_id` must correspond to a user-approved folder scope.
* Runtime resolves canonical path and verifies it is inside the scope.

### RepoRef

```json
{ "root": { "path": "/home/user/Projects/foo", "scope_id": "..." } }
```

Runtime verifies `.git` exists.

### DomainRef

```json
{ "domain": "github.com" }
```

Must exist in approved domain list.

### SecretRef

```json
{ "secret_id": "sec_12345", "label": "GitHub OAuth token" }
```

Secrets stored in OS keyring / encrypted store. LLM never sees raw secret.

---

## 4) Action Types (v1)

## 4.1 Filesystem Actions

### `fs.read_file`

Read a text file (with max bytes).

```json
{
  "type": "fs.read_file",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 15000,
  "payload": {
    "file": { "path": "/home/user/Notes/todo.md", "scope_id": "..." },
    "max_bytes": 200000
  }
}
```

### `fs.write_file`

Write entire file with safe diff preview.

```json
{
  "type": "fs.write_file",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 15000,
  "payload": {
    "file": { "path": "/home/user/Notes/todo.md", "scope_id": "..." },
    "mode": "patch|replace",
    "patch": {
      "format": "unified_diff",
      "diff": "string"
    }
  }
}
```

**Rules**

* Prefer `patch` mode.
* Runtime computes diff and shows preview.
* Runtime blocks if patch touches outside allowed file or too large.

### `fs.list_dir`

```json
{
  "type": "fs.list_dir",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 15000,
  "payload": {
    "dir": { "path": "/home/user/Projects", "scope_id": "..." },
    "recursive": false,
    "max_entries": 500
  }
}
```

### `fs.search_text`

Search for text in a directory (ripgrep-like but safe).

```json
{
  "type": "fs.search_text",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 30000,
  "payload": {
    "dir": { "path": "/home/user/Projects/foo", "scope_id": "..." },
    "query": "TODO",
    "file_glob": "**/*.{ts,js,md}",
    "max_matches": 200
  }
}
```

---

## 4.2 Shell Actions (Allowlist Only)

### `shell.run`

Structured command only.

```json
{
  "type": "shell.run",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 120000,
  "payload": {
    "cwd": { "path": "/home/user/Projects/foo", "scope_id": "..." },
    "command": "git",
    "args": ["status", "--porcelain"],
    "env": {},
    "stdin": null,
    "stream_output": true
  }
}
```

**Runtime enforcement**

* `command` must be in allowlist.
* args must match allowlist patterns (regex per command).
* Block dangerous tokens: `|`, `>`, `<`, `;`, `&&`, `$(`, backticks, newlines.
* No `sudo`. No `bash -c`. No `sh -c`.

**Optional**: sandbox execution (future) with bubblewrap.

---

## 4.3 Browser Actions (Playwright Controlled Chromium)

All browser actions require:

* domain allowlist approval
* visible preview of next target
* persistent profile is allowed but stored under RAYBot directory

### `browser.open`

```json
{
  "type": "browser.open",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 60000,
  "payload": {
    "profile": "persistent",
    "headless": false,
    "viewport": { "width": 1280, "height": 720 }
  }
}
```

### `browser.navigate`

```json
{
  "type": "browser.navigate",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 60000,
  "payload": {
    "url": "https://github.com/openclaw/openclaw",
    "domain": { "domain": "github.com" }
  }
}
```

### `browser.click`

```json
{
  "type": "browser.click",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 60000,
  "payload": {
    "selector": "text=Issues",
    "frame": "main",
    "wait_for": "networkidle"
  }
}
```

### `browser.type`

```json
{
  "type": "browser.type",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 60000,
  "payload": {
    "selector": "textarea[name='issue[title]']",
    "text": "Bug: login loop",
    "mask_in_logs": false
  }
}
```

### `browser.extract`

Extract visible text / specific fields.

```json
{
  "type": "browser.extract",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 60000,
  "payload": {
    "selector": "main",
    "format": "text",
    "max_chars": 20000
  }
}
```

---

## 4.4 GitHub Actions (OAuth Token via SecretRef)

### `github.create_issue`

```json
{
  "type": "github.create_issue",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 60000,
  "payload": {
    "auth": { "secret_id": "sec_github_token", "label": "GitHub OAuth token" },
    "repo": "owner/name",
    "title": "Bug: X",
    "body": "Details…",
    "labels": ["bug"]
  }
}
```

### `github.create_pr`

```json
{
  "type": "github.create_pr",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 90000,
  "payload": {
    "auth": { "secret_id": "sec_github_token", "label": "GitHub OAuth token" },
    "repo": "owner/name",
    "head": "feature/update-readme",
    "base": "main",
    "title": "Update README",
    "body": "What changed…"
  }
}
```

---

## 4.5 Telegram Actions

### `telegram.send_message`

```json
{
  "type": "telegram.send_message",
  "id": "uuid",
  "requires_approval": true,
  "timeout_ms": 30000,
  "payload": {
    "auth": { "secret_id": "sec_telegram_bot_token", "label": "Telegram bot token" },
    "chat_id": "123456789",
    "text": "Build finished ✅",
    "parse_mode": "Markdown"
  }
}
```

---

# 5) Runtime Result Contract (Execution Outputs)

Every executed action produces:

```json
{
  "action_id": "uuid",
  "status": "succeeded|failed|blocked|cancelled",
  "started_at": "iso",
  "ended_at": "iso",
  "logs": [
    { "level": "info|warn|error", "message": "string", "ts": "iso" }
  ],
  "artifacts": [
    { "type": "file_diff|stdout|screenshot|json", "ref": "artifact_id", "summary": "string" }
  ],
  "data": {}
}
```

### Examples

* `shell.run` returns `stdout`, `stderr`, exit code.
* `fs.write_file` returns final diff and bytes written.
* `browser.extract` returns extracted text.
* `github.create_pr` returns PR URL (as data).

---

# 6) Policy Engine (Block/Approve Rules)

## 6.1 Deterministic Policies (No ML needed)

* Files: must be within user-picked folders.
* Browser: domain must be approved.
* Shell: command must be allowlisted; args must match patterns; no metacharacters.
* Secrets: cannot be returned to model; masked in logs.

## 6.2 Risk Levels

* **low**: read-only operations, listing, grep, browser extract
* **medium**: writing files, git commits, posting messages
* **high**: pushing branches, opening PRs, installing packages, modifying many files

Even low requires approval in your MVP, but risk level drives UI warnings.

---

# 7) Allowlist Design for `shell.run`

Store allowlist in SQLite (editable via UI, not config file):

### Commands table

* command: `git`
* enabled: true
* arg_policy: JSON

Example arg policy (regex whitelist):

```json
{
  "max_args": 8,
  "allowed": [
    { "pattern": "^status(\\s+--porcelain)?$" },
    { "pattern": "^diff(\\s+--name-only)?$" },
    { "pattern": "^checkout\\s+-b\\s+[A-Za-z0-9._/-]+$" }
  ],
  "blocked": [
    { "pattern": ".*--exec-path.*" }
  ]
}
```

Runtime builds a normalized command string `command + args.join(" ")` and matches.

---

# 8) Approval UX Spec (Per Step)

For each step, show:

1. **What RAYBot wants to do** (title)
2. **Why** (rationale)
3. **Preview**

   * file diff / command / URL + domain / GitHub mutation summary
4. **Risk** label
5. Buttons:

   * Approve
   * Reject
   * Edit (optional later)
   * “Always allow” (not in MVP; keep simple)

---

# 9) Versioning & Extensibility

* `protocol` + `version` required.
* Additive changes only in `1.x`.
* Breaking changes bump to `2.0`.
* Unknown `type` ⇒ blocked with a clear UI message.

---

# 10) Production Hardening Checklist

Minimum to ship safely:

* Canonicalize paths (`realpath`) before checking scope.
* Output streaming for shell with max buffer.
* Timeouts enforced.
* Rate limit LLM → action proposals (avoid loops).
* Redact secrets from logs + screenshots.
* Persist everything: proposals, approvals, results.
* A “panic button”: stop all current operations.

---

## Next: I’ll tailor RAP v1 to your exact MVP UI

Tell me:

1. Do you want “**plan first**” (show all steps then approve step-by-step), or “**step generator**” (only propose next step)?
2. For GitHub: do you want OAuth device flow (best for desktop) or token paste for MVP?

And I’ll produce:

* the exact JSON Schemas (AJV-ready),
* TypeScript types,
* and the runtime validation pipeline (Electron main process).
