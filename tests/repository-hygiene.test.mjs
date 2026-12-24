import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("local secrets and Next.js output are ignored", () => {
  const rules = readFileSync(new URL("../.gitignore", import.meta.url), "utf8").split(/\r?\n/);
  assert.ok(rules.includes(".env*"));
  assert.ok(rules.includes("!.env.example"));
  assert.ok(rules.includes("/.next/"));
  assert.ok(rules.includes("next-env.d.ts"));
  assert.ok(!rules.includes("!.env.local"));
});
