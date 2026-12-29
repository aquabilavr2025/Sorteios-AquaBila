import test from "node:test";
import assert from "node:assert/strict";
import { countdownParts, fromLisbonInput, toLisbonInput, portugueseDateInput, fromPortugueseInput } from "../src/lib/draw-time.ts";

test("Portuguese date fields preserve Lisbon wall time", () => {
  assert.equal(portugueseDateInput("2026-07-15T12:30"), "15/07/2026 12:30");
  assert.equal(portugueseDateInput(""), "");
  assert.equal(fromPortugueseInput("15/07/2026", "12:30"), "2026-07-15T11:30:00.000Z");
  assert.throws(() => fromPortugueseInput("07/15/2026", "12:30"));
  assert.throws(() => fromPortugueseInput("31/02/2026", "12:30"));
  assert.throws(() => fromPortugueseInput("29/03/2026", "01:30"));
});

test("Lisbon input works in winter and summer regardless of browser timezone", () => {
  assert.equal(fromLisbonInput("2026-01-15T12:30"), "2026-01-15T12:30:00.000Z");
  assert.equal(fromLisbonInput("2026-07-15T12:30"), "2026-07-15T11:30:00.000Z");
  assert.equal(toLisbonInput(Date.parse("2026-07-15T11:30:00Z")), "2026-07-15T12:30");
});

test("rejects nonexistent DST times and resolves repeated hours consistently", () => {
  assert.throws(() => fromLisbonInput("2026-03-29T01:30"));
  assert.equal(fromLisbonInput("2026-10-25T01:30"), "2026-10-25T00:30:00.000Z");
  assert.throws(() => fromLisbonInput("2026-02-31T12:00"));
  assert.throws(() => fromLisbonInput(""));
});

test("countdown rounds up and never goes negative", () => {
  const now = Date.parse("2026-01-01T00:00:00Z");
  assert.deepEqual(countdownParts(new Date(now + 90061001).toISOString(), now), ["1", "01", "01", "02"]);
  assert.deepEqual(countdownParts(new Date(now - 1).toISOString(), now), ["0", "00", "00", "00"]);
});
