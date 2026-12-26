import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const entry = fileURLToPath(new URL("../bin/workbench.mjs", import.meta.url));

function run(args) {
  return spawnSync(process.execPath, [entry, ...args], { encoding: "utf8", windowsHide: true });
}

test("CLI imports a project manifest from a path with spaces and previews without registering", async () => {
  const base = await mkdtemp(path.join(os.tmpdir(), "workbench cli "));
  const root = path.join(base, "private data");
  const projectPath = path.join(base, "project folder");
  const manifestPath = path.join(base, "Codex projects.json");
  try {
    await mkdir(projectPath);
    assert.equal(run(["--root", root, "init", "--json"]).status, 0);
    await writeFile(manifestPath, JSON.stringify({ projects: [{ projectId: "codex-1", label: "Imported project", path: projectPath, rootPaths: [projectPath] }] }));
    const preview = run(["--root", root, "--json", "project", "import", "--file", manifestPath, "--dry-run"]);
    assert.equal(preview.status, 0, preview.stderr);
    assert.equal(JSON.parse(preview.stdout).imported.length, 1);
    const before = JSON.parse(run(["--root", root, "--json", "project", "list"]).stdout);
    assert.equal(before.projects.length, 0);
    const imported = run(["--root", root, "--json", "project", "import", "--file", manifestPath]);
    assert.equal(imported.status, 0, imported.stderr);
    const overview = JSON.parse(run(["--root", root, "--json", "overview"]).stdout);
    assert.equal(overview.totals.projects, 1);
    assert.equal(overview.projects[0].portfolioStatus, "untriaged");
  } finally { await rm(base, { recursive: true, force: true }); }
});
