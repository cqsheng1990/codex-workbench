# New project creation rule

## Choose a stable project root

Choose one host-local root and keep each long-running project in a folder beneath it, such as `D:\Projects\<project-name>` on Windows or `~/Projects/<project-name>` on macOS/Linux. Configure it with `CODEX_PROJECTS_ROOT` or pass `--projects-root DIR` to `integrate install`. Use one stable folder for one continuing body of work. A task, release, or new conversation belongs in that project record and does not need another project folder.

The folder root is a personal convention, not a technical requirement. If the project is an existing repository or must live elsewhere, keep its current location and register that absolute path. Do not move existing projects just to match the convention.

## Before creating a folder

1. Run `codex-workbench overview` and check the project name, path, and goal for an existing match.
2. Continue the matching project when the new request shares its ongoing goal and source of truth.
3. Create a separate project only when the work has its own durable inputs, outputs, or access boundary.

## Create and register

Create the folder, copy `templates/project/README.md` into it, and fill in the goal, sources, expected outputs, acceptance checks, current state, and next step. Create `inputs/`, `work/`, `outputs/`, `docs/`, and `logs/` only when useful. Add a project-local `AGENTS.md` only for rules that apply to that project.

Then register the absolute path once:

```powershell
codex-workbench project add --id agent-cluster --name "Agent cluster" --path "D:\Projects\Agent cluster"
```

Confirm that the new project appears in `codex-workbench overview`. If Codex creates the project directory itself, the global workbench rule should follow the same check, create, and register steps during that first file-producing task.

## Folder rules

- Keep the folder name stable and readable. Do not add dates or versions to the project root.
- Keep original inputs under `inputs/`, working files under `work/`, and accepted deliverables under `outputs/` when these folders fit the work.
- Put project facts and the current handoff in `README.md`; put reusable cross-project methods in the private workbench knowledge cards.
- Keep project-specific paths and private records out of the public workbench repository.
