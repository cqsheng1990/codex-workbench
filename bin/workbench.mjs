#!/usr/bin/env node
import { runCli } from "../src/cli.mjs";

runCli(process.argv.slice(2)).catch((error) => {
  const json = process.argv.includes("--json");
  const result = {
    ok: false,
    code: error.code ?? "UNEXPECTED_ERROR",
    message: error.message ?? String(error),
    details: error.details ?? null,
  };
  if (json) console.error(JSON.stringify(result));
  else console.error(`${result.code}: ${result.message}`);
  process.exitCode = 1;
});
