# Codex Workbench

A local-first way for Codex to resume project work, reuse verified methods, and leave useful handoff notes.

The Node.js CLI stores project and task state in private JSON records and keeps reusable knowledge in Markdown cards. It does not train or change a model; it makes durable, sourced files easy for a later session to find.

## Requirements

- Node.js 20 or later
- Windows, macOS, or Linux
- No database, network, API key, or third-party runtime dependency

## Quick start

```sh
git clone https://github.com/cqsheng1990/codex-workbench.git
cd codex-workbench
node ./bin/workbench.mjs --root "$HOME/AI-Workbench" init
node ./bin/workbench.mjs --root "$HOME/AI-Workbench" project add --id my-project --name "My project" --path "$HOME/projects/my-project"
node ./bin/workbench.mjs --root "$HOME/AI-Workbench" integrate install
```

The private data directory defaults to `~/.ai-workbench`. Set `CODEX_WORKBENCH_HOME` or use `--root DIR` to choose another location. Project paths, task history, and personal knowledge stay in that data directory and are not part of this repository.

`integrate install` adds an idempotent marked block to the Codex user's `AGENTS.md` and preserves other content. Pass `--codex-home DIR` when Codex uses a non-default home and `--projects-root DIR` to choose a local default parent folder for new projects. Run `integrate remove` to remove only the marked block.

## Workflow

1. Use `overview` to see registered projects, open task states, and recent completions.
2. Import project metadata with `project import --file projects.json --dry-run`, review the report, then run the import without `--dry-run`. This registers folder references only; it does not import chat contents or invent tasks.
3. Triage project records with `project status`, then create task records only for work whose current state has been verified.
4. Read a project brief and relevant knowledge, start tasks with stable keys and baselines, and record checks and handoffs.
5. Use explicit task statuses for work that is in progress, waiting, blocked, paused, or complete. Different tasks may be open in the same project.
6. Add a knowledge card only when a method is reusable; record its source, applicability, evidence, exceptions, and review condition.

Run `node ./bin/workbench.mjs --help` for all commands and append `--json` for machine-readable output. `doctor` checks the local records and evidence paths.

See [the CLI reference](docs/cli.md) for command details and the JSON contract. See [privacy notes](docs/privacy.md) before recording personal data.
See [the project creation rule](docs/creating-projects.md) for choosing a stable project root and registering new work.
Set `CODEX_PROJECTS_ROOT` or pass `--projects-root DIR` to `integrate install` to choose the local default parent directory. The personal path stays in local Codex instructions rather than this public repository.

The CLI serializes workbench record writes for one project. It cannot lock direct edits in the registered project, and similar natural-language requests still require Codex to compare intent and baselines.

## Inspiration and license

The workflow was inspired by [AIPanda0222/ai-workbench](https://github.com/AIPanda0222/ai-workbench). This repository uses an independent implementation and original documentation and is not affiliated with or endorsed by that project. Licensed under MIT.
