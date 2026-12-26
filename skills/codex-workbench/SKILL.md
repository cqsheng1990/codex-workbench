---
name: codex-workbench
description: Use for file-producing tasks that should continue across Codex sessions, when checking whether a task is already complete, or when recording reusable experience in the local Codex Workbench.
---

# Codex Workbench

Use this workflow only for substantive work that creates or changes files. Pure questions and short replies do not need a task record.

1. Run `codex-workbench --json project list`. If no installed command is available, use the `node <repository>/bin/workbench.mjs` entry point.
2. Run `brief <project-id> --query "task keywords"` and read only the matching project state and knowledge cards.
3. Start with a stable task key and the current baseline. A completed match means inspect its exact files and checks before repeating work. A changed baseline requires checking only the affected portions.
4. Record meaningful checkpoints. Different tasks may run in one project; use stable task keys to avoid duplicates and coordinate overlapping file edits. Take over an interrupted task only when continuation is intended.
5. Finish with the exact output paths, actual checks, uncovered work, and next step. Keep user acceptance separate.
6. Search existing knowledge before creating a draft card. Record the source, when it applies, the method, evidence, exceptions, and review condition.

The lock coordinates CLI writes to the workbench. It does not lock direct edits in a registered project.

When a request truly needs a new long-running project, use the configured project root and create one stable subfolder. Check `overview` first for an existing match, keep existing repositories in place, create the project README from `templates/project/README.md`, then register the absolute folder path once. See `docs/creating-projects.md` for the full rule.
