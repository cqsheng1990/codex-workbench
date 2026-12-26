import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  acceptTask,
  addKnowledge,
  addProject,
  brief,
  checkpointTask,
  doctor,
  finishTask,
  getProject,
  initialize,
  importProjects,
  integrate,
  integrationStatus,
  listTasks,
  listProjects,
  overview,
  reopenTask,
  resumeTask,
  searchKnowledge,
  setKnowledgeStatus,
  setProjectStatus,
  setTaskStatus,
  startTask,
} from "../src/workbench.mjs";

async function fixture() {
  const base = await mkdtemp(path.join(os.tmpdir(), "codex-workbench-test-"));
  const root = path.join(base, "data");
  const projectPath = path.join(base, "project");
  await mkdir(projectPath);
  await initialize(root);
  await addProject(root, { id: "sample", name: "Sample project", projectPath });
  return { base, root, projectPath, close: () => rm(base, { recursive: true, force: true }) };
}

test("init preserves an existing workbench and refuses unrelated non-empty directories", async () => {
  const fx = await fixture();
  try {
    const again = await initialize(fx.root);
    assert.equal(again.created, false);
    const unrelated = path.join(fx.base, "unrelated");
    await mkdir(unrelated);
    await writeFile(path.join(unrelated, "keep.txt"), "keep");
    await assert.rejects(initialize(unrelated), { code: "ROOT_NOT_EMPTY" });
  } finally { await fx.close(); }
});

test("task start detects active and completed matches, with evidence required on completion", async () => {
  const fx = await fixture();
  try {
    const started = await startTask(fx.root, "sample", { title: "Create report", key: "monthly-report", baseline: "commit-a" });
    assert.equal(started.disposition, "started");
    const duplicate = await startTask(fx.root, "sample", { title: "Make monthly report", key: "monthly-report", baseline: "commit-a" });
    assert.equal(duplicate.disposition, "resume_existing");
    await assert.rejects(finishTask(fx.root, "sample", started.task.id, { ownerToken: started.task.owner.token, checks: [] }), { code: "CHECKS_REQUIRED" });
    await assert.rejects(finishTask(fx.root, "sample", started.task.id, { ownerToken: started.task.owner.token, files: ["missing.md"], checks: ["Checked output"] }), { code: "OUTPUT_MISSING" });
    await writeFile(path.join(fx.projectPath, "report.md"), "report");
    await finishTask(fx.root, "sample", started.task.id, { ownerToken: started.task.owner.token, files: ["report.md"], checks: ["Report opens and figures match source"] });
    const same = await startTask(fx.root, "sample", { title: "Create report", key: "monthly-report", baseline: "commit-a" });
    assert.equal(same.disposition, "completed_match");
    const changed = await startTask(fx.root, "sample", { title: "Create report", key: "monthly-report", baseline: "commit-b" });
    assert.equal(changed.disposition, "baseline_changed");
    assert.equal((await listTasks(fx.root, "sample")).length, 1);
  } finally { await fx.close(); }
});

test("checkpoints survive an explicit takeover and reject the former owner", async () => {
  const fx = await fixture();
  try {
    const started = await startTask(fx.root, "sample", { title: "Improve system", key: "improve-system", baseline: "v1" });
    await checkpointTask(fx.root, "sample", started.task.id, { ownerToken: started.task.owner.token, note: "CLI and project registration work" });
    const resumed = await resumeTask(fx.root, "sample", started.task.id, { takeover: true, reason: "Continuing after the prior session ended" });
    assert.notEqual(resumed.owner.token, started.task.owner.token);
    assert.equal(resumed.checkpoints.length, 2);
    await assert.rejects(checkpointTask(fx.root, "sample", resumed.id, { ownerToken: started.task.owner.token, note: "stale writer" }), { code: "OWNER_MISMATCH" });
    assert.equal((await listTasks(fx.root, "sample"))[0].owner.token, undefined);
    const summary = await readFile(path.join(fx.root, "projects", "sample", "README.md"), "utf8");
    assert.match(summary, /Ownership explicitly taken over/);
  } finally { await fx.close(); }
});

test("changed baselines reopen work as a separate task and retain the completed record", async () => {
  const fx = await fixture();
  try {
    const started = await startTask(fx.root, "sample", { title: "Verify project output", key: "verify-output", baseline: "commit-a" });
    await finishTask(fx.root, "sample", started.task.id, { ownerToken: started.task.owner.token, checks: ["Output exists"] });
    const reopened = await reopenTask(fx.root, "sample", started.task.id, { baseline: "commit-b" });
    assert.equal(reopened.reopenedFrom, started.task.id);
    assert.equal(reopened.status, "in_progress");
    assert.equal((await listTasks(fx.root, "sample")).length, 2);
  } finally { await fx.close(); }
});

test("different tasks can be open in the same project and their statuses appear in overview", async () => {
  const fx = await fixture();
  try {
    const first = await startTask(fx.root, "sample", { title: "Update API", key: "update-api", baseline: "commit-a" });
    const second = await startTask(fx.root, "sample", { title: "Refresh docs", key: "refresh-docs", baseline: "commit-a", sourceThreadId: "thread-123", sourceThreadTitle: "Refresh the README" });
    assert.equal(first.disposition, "started");
    assert.equal(second.disposition, "started");
    await setTaskStatus(fx.root, "sample", first.task.id, { ownerToken: first.task.owner.token, status: "blocked", note: "Waiting for the API contract" });
    await setProjectStatus(fx.root, "sample", { status: "active", note: "Current quarter work" });
    const result = await overview(fx.root);
    assert.equal(result.totals.projects, 1);
    assert.equal(result.totals.taskCounts.blocked, 1);
    assert.equal(result.totals.taskCounts.in_progress, 1);
    assert.equal(result.projects[0].portfolioStatus, "active");
    assert.equal(result.openTasks.find((task) => task.id === second.task.id).sourceThread.id, "thread-123");
  } finally { await fx.close(); }
});

test("project import is idempotent, keeps extra roots, and dry-run does not register", async () => {
  const fx = await fixture();
  try {
    const secondary = path.join(fx.base, "secondary");
    await mkdir(secondary);
    const source = { projects: [{ projectId: "codex-project-1", label: "Imported project", path: fx.projectPath, rootPaths: [fx.projectPath, secondary] }] };
    const preview = await importProjects(fx.root, source, { dryRun: true });
    assert.equal(preview.imported.length, 1);
    assert.equal((await listProjects(fx.root)).length, 1);
    await importProjects(fx.root, source);
    await importProjects(fx.root, source);
    const project = await getProject(fx.root, "codex-project-1");
    assert.deepEqual(project.rootPaths, [fx.projectPath, secondary]);
    assert.equal((await listProjects(fx.root)).length, 2);
  } finally { await fx.close(); }
});

test("a project lock blocks another CLI writer until explicitly cleared", async () => {
  const fx = await fixture();
  try {
    await mkdir(path.join(fx.root, "projects", "sample", ".write-lock"));
    await assert.rejects(startTask(fx.root, "sample", { title: "Blocked task", baseline: "v1" }), { code: "LOCKED" });
  } finally { await fx.close(); }
});

test("doctor flags missing output evidence", async () => {
  const fx = await fixture();
  try {
    const started = await startTask(fx.root, "sample", { title: "Create an output", baseline: "v1" });
    const outputPath = path.join(fx.projectPath, "output.md");
    await writeFile(outputPath, "verified output");
    await finishTask(fx.root, "sample", started.task.id, { ownerToken: started.task.owner.token, files: ["output.md"], checks: ["Checked output"] });
    await rm(outputPath);
    const result = await doctor(fx.root);
    assert.equal(result.ok, false);
    assert.ok(result.issues.some((issue) => issue.code === "RESULT_FILE_MISSING"));
  } finally { await fx.close(); }
});

test("knowledge cards are searchable, deduplicated, and record verification scope", async () => {
  const fx = await fixture();
  try {
    const card = await addKnowledge(fx.root, { title: "Verify derived totals", tags: ["spreadsheets", "quality"], source: "sample task", appliesWhen: "When a source line changes.", method: "Recompute the summary.", evidence: "Compare the shown total to source values.", exception: "Cosmetic edits do not require recomputation.", reviewWhen: "When the workbook layout changes." });
    await assert.rejects(addKnowledge(fx.root, { title: "Verify derived totals" }), { code: "KNOWLEDGE_EXISTS" });
    assert.equal((await searchKnowledge(fx.root, "spreadsheet totals"))[0].id, card.id);
    await assert.rejects(setKnowledgeStatus(fx.root, card.id, { status: "verified" }), { code: "MISSING_ARGUMENT" });
    await setKnowledgeStatus(fx.root, card.id, { status: "verified", evidence: "checked README table", checkedScope: "template v1" });
    assert.match(await readFile(card.path, "utf8"), /scope: template v1/);
    const result = await doctor(fx.root);
    assert.equal(result.ok, true);
  } finally { await fx.close(); }
});

test("global integration preserves existing instructions and is idempotent", async () => {
  const fx = await fixture();
  const home = path.join(fx.base, "codex-home");
  const projectsRoot = path.join(fx.base, "Projects");
  const ruleFile = path.join(home, "AGENTS.md");
  try {
    await mkdir(home);
    await writeFile(ruleFile, "# Existing rules\nKeep this line.\n");
    await integrate(fx.root, { codexHome: home, projectsRoot });
    await integrate(fx.root, { codexHome: home, projectsRoot });
    const content = await readFile(ruleFile, "utf8");
    assert.match(content, /Keep this line\./);
    assert.equal((content.match(/codex-workbench:begin/g) || []).length, 1);
    assert.ok(content.includes(projectsRoot));
    assert.equal((await integrationStatus({ codexHome: home })).installed, true);
    assert.equal((await integrationStatus({ codexHome: home })).skillInstalled, true);
    await integrate(fx.root, { codexHome: home, remove: true });
    const removed = await readFile(ruleFile, "utf8");
    assert.match(removed, /Keep this line\./);
    assert.doesNotMatch(removed, /codex-workbench:begin/);
    assert.equal((await integrationStatus({ codexHome: home })).skillInstalled, false);
  } finally { await fx.close(); }
});

test("brief exposes the project record and matching knowledge", async () => {
  const fx = await fixture();
  try {
    await addKnowledge(fx.root, { title: "Review document evidence", tags: ["documents"], appliesWhen: "For document delivery.", method: "Open and inspect it.", evidence: "File opens.", exception: "None." });
    const result = await brief(fx.root, "sample", "document evidence");
    assert.equal(result.project.id, "sample");
    assert.equal(result.relatedKnowledge.length, 1);
  } finally { await fx.close(); }
});
