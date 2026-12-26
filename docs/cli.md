# Command reference

The CLI uses stable project IDs and task keys so later sessions can locate the same work without searching the whole data directory.

## Import and portfolio overview

`project import` accepts a Codex desktop project-list JSON file. It records project IDs, labels, primary paths, and extra roots. It does not import chat text or create tasks.

```json
{
  "projects": [
    {
      "projectId": "stable-codex-project-id",
      "label": "Example project",
      "path": "D:\\Projects\\example",
      "rootPaths": ["D:\\Projects\\example", "D:\\Shared"]
    }
  ]
}
```

Preview and then apply the import:

```powershell
codex-workbench project import --file "$HOME\AI-Workbench\work\codex-projects.json" --dry-run --json
codex-workbench project import --file "$HOME\AI-Workbench\work\codex-projects.json" --json
codex-workbench overview --json
codex-workbench project status example-project --value active --note "Current quarter work"
```

Imported projects start as `untriaged`. Mark them `active`, `paused`, `archived`, or leave them `untriaged`. Only create a task record after its current state has been checked. Missing project directories remain indexed and are reported for follow-up.

## Task lifecycle

```powershell
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" task start sample --title "Review export" --key review-export --baseline "commit 2bc1d8"
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" task checkpoint sample --id 20261225103000-ab12cd34 --owner <token> --note "Source reviewed; checking output"
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" task finish sample --id 20261225103000-ab12cd34 --owner <token> --check "Output opens and values match source" --file exports/report.csv --next "Review the open issue"
```

`task start` returns one of `started`, `resume_existing`, `completed_match`, or `baseline_changed`. Existing records are not silently replaced. Different task keys may be active in the same project. Use `task status PROJECT --id TASK --owner TOKEN --value blocked --note "..."` to record a waiting, blocked, or paused task; return it to `in_progress` when work resumes. Use `--source-thread ID` to retain a link to a verified active Codex thread. On a changed baseline, `task reopen PROJECT --id TASK --baseline NEW` creates a linked follow-up record. An interrupted task requires explicit `task resume ... --takeover`; that rotates its owner token and retains its checkpoints. `task finish` requires at least one check and verifies each recorded output path exists before it marks the task complete.

The owner token is returned only when a task starts or is explicitly resumed. Read-only project and task listings omit it. Keep it in the private data directory and pass it only to checkpoint or finish commands for that task.

## Knowledge

```powershell
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" knowledge search "spreadsheet totals"
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" knowledge add --title "Recheck derived totals" --tag spreadsheet --source "project task ID"
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" knowledge status --id recheck-derived-totals --value verified --scope "template v1" --evidence "Compared every displayed total to source rows"
```

## JSON contract

Successful commands with `--json` write one JSON object to stdout:

```json
{"ok":true,"message":"Registered projects.","projects":[]}
```

Failures write `{ "ok": false, "code": "...", "message": "...", "details": null }` to stderr and exit nonzero. The CLI does not include authentication data or tokens in diagnostics. Task owner tokens appear in successful `task start` and explicit `task resume` results because the caller needs the token to update that task; store those outputs privately.

## Locks and recovery

CLI writes for a project use an atomic directory lock. If a command is interrupted, `doctor` reports the lock. Inspect whether a writer is active, then clear a stale project lock with `doctor --clear-lock PROJECT --confirm`. The confirmation is deliberate; age alone does not prove a writer is gone. Direct edits to project files are outside the lock.
