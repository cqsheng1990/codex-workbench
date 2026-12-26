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

`integrate install` adds an idempotent marked block to the Codex user's `AGENTS.md` and preserves other content. Pass `--codex-home DIR` when Codex uses a non-default home. Run `integrate remove` to remove only the marked block.

## Workflow

1. Register existing project directories without moving their contents.
2. Read the project brief and only the knowledge cards relevant to the task.
3. Start work with a stable task key and a baseline. Existing active or completed matches are returned for review instead of silently duplicated. Reopen a completed task only when its baseline changed.
4. Record checkpoints, then finish with actual checks, output paths, uncovered items, and a next step.
5. Add a knowledge card only when a method is reusable; record its source, applicability, evidence, exceptions, and review condition.

Run `node ./bin/workbench.mjs --help` for all commands and append `--json` for machine-readable output. `doctor` checks the local records and evidence paths.

See [the CLI reference](docs/cli.md) for command details and the JSON contract. See [privacy notes](docs/privacy.md) before recording personal data.

The CLI serializes workbench writes for one project. It cannot lock direct edits in the registered project, and similar natural-language requests still require Codex to compare intent and baselines.

## Inspiration and license

The workflow was inspired by [AIPanda0222/ai-workbench](https://github.com/AIPanda0222/ai-workbench). This repository uses an independent implementation and original documentation and is not affiliated with or endorsed by that project. Licensed under MIT.
