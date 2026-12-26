import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { buildInput } from "../bin/sa-tenders.mjs";
import { parseArgs } from "../lib/apify-client.mjs";
import { startMock } from "./mock.mjs";

const run = promisify(execFile);
const CLI = fileURLToPath(new URL("../bin/sa-tenders.mjs", import.meta.url));
const BOOLS = ["include-closed", "raw", "dry-run", "help", "h"];

test("buildInput maps filters", () => {
  const args = parseArgs(["--days", "30", "--keyword", "security,cleaning", "--province", "Gauteng", "--category", "services", "--include-closed", "--max", "50"], BOOLS);
  assert.deepEqual(buildInput(args), {
    daysBack: 30,
    keywords: ["security", "cleaning"],
    provinces: ["Gauteng"],
    categories: ["services"],
    onlyOpen: false,
    maxItems: 50,
  });
});

test("buildInput validates dates and stray args", () => {
  assert.throws(() => buildInput(parseArgs(["--from", "12/01/2026"], BOOLS)), /YYYY-MM-DD/);
  assert.throws(() => buildInput(parseArgs(["oops"], BOOLS)), /Unexpected argument/);
});

test("CLI calls the Actor endpoint with a bearer token", async () => {
  const mock = await startMock([{ tenderNumber: "T1", title: "Security services", buyer: "Eskom", province: "Gauteng" }]);
  try {
    const { stdout, stderr } = await run(process.execPath, [CLI, "--days", "1", "--format", "csv"], {
      env: { ...process.env, APIFY_TOKEN: "test-token", APIFY_API_BASE: mock.base },
    });
    assert.match(mock.seen.url, /^\/v2\/acts\/juno-ventures~sa-etenders-feed\/run-sync-get-dataset-items\?/);
    assert.equal(mock.seen.auth, "Bearer test-token");
    assert.deepEqual(mock.seen.body, { daysBack: 1 });
    assert.match(stdout, /T1,Security services,Eskom,Gauteng/);
    assert.match(stderr, /1 tenders/);
  } finally {
    mock.server.close();
  }
});
