import path from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  acceptTask,
  addKnowledge,
  addProject,
  brief,
  checkpointTask,
  clearStaleLock,
  defaultRoot,
  doctor,
  finishTask,
  getProject,
  initialize,
  importProjects,
  integrate,
  integrationStatus,
  listProjects,
  listTasks,
  overview,
  reopenTask,
  resumeTask,
  searchKnowledge,
  setKnowledgeStatus,
  setProjectStatus,
  setTaskStatus,
  startTask,
} from "./workbench.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const version = JSON.parse(await (await import("node:fs/promises")).readFile(path.resolve(here, "../package.json"), "utf8")).version;

function parseArgs(args) {
  const positional = [];
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const item = args[index];
    if (!item.startsWith("--")) {
      positional.push(item);
      continue;
    }
    const name = item.slice(2);
    if (["json", "adopt", "takeover", "version", "help", "confirm", "dry-run"].includes(name)) {
      options[name] = true;
      continue;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`Missing value for --${name}`);
    if (name === "tag" || name === "file" || name === "check" || name === "uncovered") {
      options[name] ||= [];
      options[name].push(value);
    } else options[name] = value;
    index += 1;
  }
  return { positional, options };
}

export function helpText() {
  return `Codex Workbench ${version}

Usage: codex-workbench [--root DIR] [--json] <command> [subcommand] [options]

Commands:
  init [--adopt]                                                Initialize a private workbench
  project add --id ID --name NAME --path DIR                    Register an existing project
  project import --file JSON [--dry-run]                         Import a Codex project list
  project list | show ID                                        Find registered projects
  project status ID --value STATUS [--note TEXT]                Triage a project
  overview                                                       Show all project and task states
  brief ID [--query TEXT]                                       Load state and matching knowledge
  task start PROJECT --title TEXT --baseline TEXT [--key ID] [--status STATUS] [--source-thread ID]
  task list PROJECT [--status STATUS]                           List tasks
  task status PROJECT --id TASK --owner TOKEN --value STATUS --note TEXT
  task checkpoint PROJECT --id TASK --owner TOKEN --note TEXT   Save a handoff checkpoint
  task resume PROJECT --id TASK --takeover --reason TEXT        Explicitly take ownership
  task reopen PROJECT --id TASK --baseline TEXT                 Recheck a completed task on a changed baseline
  task finish PROJECT --id TASK --owner TOKEN --check TEXT      Finish with evidence
  task accept PROJECT --id TASK [--note TEXT]                  Record user acceptance
  knowledge add --title TEXT [--id ID] [--tag TAG]              Create a draft knowledge card
  knowledge search TEXT                                         Find matching knowledge
  knowledge status --id ID --value STATUS [--evidence TEXT]
  doctor [--clear-lock PROJECT --confirm]                       Check records or clear inspected lock
  integrate status | install [--projects-root DIR] | remove     Manage Codex's global project rule

The data directory defaults to CODEX_WORKBENCH_HOME or ~/.ai-workbench.
Use --root DIR to select a different private data directory.
`;
}

function success(message, data = {}) {
  return { ok: true, message, ...data };
}

async function dispatch(positional, options) {
  const [command, subcommand, ...rest] = positional;
  const root = path.resolve(options.root || defaultRoot());
  if (options.version || command === "version") return success(version, { version });
  if (!command || command === "help" || command === "--help" || options.help) return success(helpText());
  if (command === "init") return success("Workbench initialized.", await initialize(root, { adopt: options.adopt }));
  if (command === "project") {
    if (subcommand === "add") return success("Project registered.", await addProject(root, { id: options.id, name: options.name, projectPath: options.path, rootPaths: options["root-path"] || [], description: options.description }));
    if (subcommand === "import") {
      const importFile = Array.isArray(options.file) ? options.file.at(-1) : options.file;
      if (!importFile) throw new Error("project import requires --file PATH");
      const imported = JSON.parse(await readFile(path.resolve(importFile), "utf8"));
      return success(options["dry-run"] ? "Project import preview." : "Projects imported.", await importProjects(root, imported, { dryRun: options["dry-run"] }));
    }
    if (subcommand === "list") return success("Registered projects.", { projects: await listProjects(root) });
    if (subcommand === "show") return success("Project details.", await getProject(root, rest[0] || options.id));
    if (subcommand === "status") return success("Project status updated.", await setProjectStatus(root, rest[0], { status: options.value, note: options.note }));
  }
  if (command === "overview") return success("Portfolio overview.", await overview(root));
  if (command === "brief") return success("Project brief.", await brief(root, subcommand, options.query || ""));
  if (command === "task") {
    if (subcommand === "start") return success("Task start checked.", await startTask(root, rest[0], { title: options.title, key: options.key, baseline: options.baseline, status: options.status, ownerLabel: options.owner, nextStep: options.next, sourceThreadId: options["source-thread"], sourceThreadTitle: options["source-thread-title"] }));
    if (subcommand === "list") return success("Project tasks.", { tasks: await listTasks(root, rest[0], { status: options.status }) });
    if (subcommand === "status") return success("Task status updated.", { task: await setTaskStatus(root, rest[0], options.id, { ownerToken: options.owner, status: options.value, note: options.note }) });
    if (subcommand === "checkpoint") return success("Checkpoint recorded.", { task: await checkpointTask(root, rest[0], options.id, { ownerToken: options.owner, note: options.note }) });
    if (subcommand === "resume") return success("Task ownership taken over.", { task: await resumeTask(root, rest[0], options.id, { takeover: options.takeover, reason: options.reason, ownerLabel: options.owner }) });
    if (subcommand === "reopen") return success("Task reopened for a changed baseline.", { task: await reopenTask(root, rest[0], options.id, { baseline: options.baseline, ownerLabel: options.owner }) });
    if (subcommand === "finish") return success("Task completed with recorded checks.", { task: await finishTask(root, rest[0], options.id, { ownerToken: options.owner, files: options.file || [], checks: options.check || [], uncovered: options.uncovered || [], nextStep: options.next || "" }) });
    if (subcommand === "accept") return success("User acceptance recorded.", { task: await acceptTask(root, rest[0], options.id, options.note || "") });
  }
  if (command === "knowledge") {
    if (subcommand === "add") return success("Draft knowledge card created.", await addKnowledge(root, { id: options.id, title: options.title, tags: options.tag || [], source: options.source, appliesWhen: options.applies, method: options.method, evidence: options.evidence, exception: options.exception, reviewWhen: options.review }));
    if (subcommand === "search") return success("Matching knowledge cards.", { cards: await searchKnowledge(root, rest.join(" "), { limit: options.limit }) });
    if (subcommand === "status") return success("Knowledge status updated.", await setKnowledgeStatus(root, options.id || rest[0], { status: options.value, evidence: options.evidence, checkedScope: options.scope }));
  }
  if (command === "doctor") {
    if (options.clearLock) return success("Stale lock check complete.", await clearStaleLock(root, options.clearLock, { confirm: options.confirm }));
    return success("Workbench check complete.", await doctor(root));
  }
  if (command === "integrate") {
    if (subcommand === "status") return success("Integration status.", await integrationStatus({ codexHome: options.codexHome }));
    if (subcommand === "install") return success("Codex global instructions installed.", await integrate(root, { codexHome: options.codexHome, projectsRoot: options["projects-root"] }));
    if (subcommand === "remove") return success("Codex global instructions removed.", await integrate(root, { codexHome: options.codexHome, remove: true }));
  }
  throw new Error(`Unknown command.\n\n${helpText()}`);
}

export async function runCli(args) {
  const { positional, options } = parseArgs(args);
  const result = await dispatch(positional, options);
  if (options.json) console.log(JSON.stringify(result));
  else {
    console.log(result.message || "Done.");
    const details = Object.fromEntries(Object.entries(result).filter(([key]) => key !== "ok" && key !== "message"));
    if (Object.keys(details).length) console.log(JSON.stringify(details, null, 2));
  }
  if (result.ok === true && result.issueCount > 0) process.exitCode = 2;
  return result;
}
