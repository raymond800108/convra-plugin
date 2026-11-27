import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DOCTOR = fileURLToPath(new URL("./doctor.mjs", import.meta.url));

test("doctor --sfx prepares the kit's sound effects in the cache and reports them", () => {
  const cache = mkdtempSync(path.join(tmpdir(), "convra-sfx-cache-"));
  const r = spawnSync(process.execPath, [DOCTOR, "--sfx"], { encoding: "utf8", env: { ...process.env, CONVRA_SFX_CACHE: cache } });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout.trim().split("\n").pop());
  assert.equal(out.ok, true);
  assert.ok(out.checks.some((c) => c.name.includes("音效") && c.ok));
  for (const f of ["whoosh", "pop", "click", "flash"]) assert.ok(existsSync(path.join(cache, `${f}.wav`)), f);
});
