import test from "node:test";
import assert from "node:assert/strict";
import {
  DrawConflictError, advanceDraw, cancelDraw, effectiveStatus, filterHistory,
  scheduleDraw, rescheduleDraw, startDraw, toPublicDraw, validateScheduledAt, validateTicketRange,
} from "../src/lib/draw.ts";

const initial = () => ({ currentDraw: null, history: [] });
const id = "dd64ad19-1676-4675-92ae-87cb40d8414a";
const now = Date.parse("2026-11-07T15:30:00Z");
const scheduledAt = new Date(now + 60_000).toISOString();
const config = { id, name: "  Sorteio de Natal  ", minTicket: 1, maxTicket: 600, scheduledAt };
const scheduled = () => scheduleDraw(initial(), config, now);

test("validates inclusive ticket ranges and date boundaries", () => {
  assert.doesNotThrow(() => validateTicketRange(1, 10000));
  assert.doesNotThrow(() => validateTicketRange(100000, 109999));
  for (const range of [[0, 10], [9, 8], [1, 10001], [1.5, 10], [1, 2000000001]]) {
    assert.throws(() => validateTicketRange(...range));
  }
  assert.doesNotThrow(() => validateScheduledAt(new Date(now).toISOString(), now));
  assert.throws(() => validateScheduledAt(new Date(now - 1).toISOString(), now));
  assert.throws(() => validateScheduledAt("invalid", now));
});

test("activation schedules without selecting a winner and retries are idempotent", () => {
  const active = scheduled();
  assert.equal(active.currentDraw.name, "Sorteio de Natal");
  assert.equal(active.currentDraw.status, "SCHEDULED");
  assert.equal(active.history.length, 0);
  assert.deepEqual(scheduleDraw(active, config, now), active);
  assert.deepEqual(startDraw(active, id, now), active);
  assert.deepEqual(advanceDraw(active, now + 59_999), active);
  assert.throws(() => scheduleDraw(active, { ...config, name: "Outro" }, now), DrawConflictError);
  assert.throws(() => scheduleDraw(active, { ...config, id: "another" }, now), DrawConflictError);
});

test("draw starts at the scheduled instant, stores one winner and reveals it after five seconds", () => {
  const active = scheduled();
  const due = now + 60_000;
  const started = advanceDraw(active, due, (min, max) => {
    assert.equal(min, 1); assert.equal(max, 601); return 347;
  });
  assert.equal(started.currentDraw.status, "SPINNING");
  assert.equal(started.currentDraw.startedAt, scheduledAt);
  assert.equal(started.history.length, 1);
  assert.equal(toPublicDraw(started.currentDraw, due + 4999).winningNumber, null);
  assert.equal(effectiveStatus(started.currentDraw, due + 5000), "COMPLETED");
  assert.equal(toPublicDraw(started.currentDraw, due + 5000).winningNumber, 347);
  assert.equal(filterHistory(started.history, due + 4999).length, 0);
  assert.equal(filterHistory(started.history, due + 5000).length, 1);
  assert.deepEqual(advanceDraw(started, due + 10000, () => 1), started);
  assert.deepEqual(startDraw(started, id, due + 10000, () => 1), started);
});

test("scheduling for now starts immediately", () => {
  const started = scheduleDraw(initial(), { ...config, scheduledAt: new Date(now).toISOString() }, now);
  assert.equal(started.currentDraw.status, "SPINNING");
  assert.equal(started.history.length, 1);
});

test("a draft cannot be activated with a past date", () => {
  const draft = scheduled();
  draft.currentDraw.status = "WAITING";
  assert.throws(() => startDraw(draft, id, now + 60001));
});

test("late processing uses the scheduled timeline and rejects invalid winners", () => {
  const active = scheduled();
  assert.throws(() => advanceDraw(active, now + 60000, () => 601));
  assert.throws(() => advanceDraw(active, now + 60000, () => NaN));
  const late = advanceDraw(active, now + 120000, () => 1);
  assert.equal(effectiveStatus(late.currentDraw, now + 120000), "COMPLETED");
  assert.equal(late.currentDraw.startedAt, scheduledAt);
});

test("reschedule and cancel only before the scheduled start", () => {
  const active = scheduled();
  const changed = rescheduleDraw(active, id, new Date(now + 120000).toISOString(), now);
  assert.equal(changed.currentDraw.status, "SCHEDULED");
  assert.equal(changed.currentDraw.scheduledAt, new Date(now + 120000).toISOString());
  assert.equal(cancelDraw(changed, id, now).currentDraw, null);
  assert.throws(() => rescheduleDraw(active, id, scheduledAt, now + 60000), DrawConflictError);
  assert.throws(() => cancelDraw(active, id, now + 60000), DrawConflictError);
  const started = advanceDraw(active, now + 60000, () => 4);
  assert.throws(() => cancelDraw(started, id, now + 60000), DrawConflictError);
  assert.throws(() => rescheduleDraw(started, id, scheduledAt, now), DrawConflictError);
  assert.throws(() => cancelDraw(active, "wrong", now), DrawConflictError);
});

test("history returns the ten most recent completed results without deleting stored results", () => {
  const history = Array.from({ length: 15 }, (_, i) => ({
    id: String(i), completedAt: new Date(now - i * 86400000).toISOString(),
  }));
  history.push({ id: "future", completedAt: new Date(now + 1000).toISOString() });
  const result = filterHistory(history, now);
  assert.equal(result.length, 10);
  assert.equal(result[0].id, "0");
  assert.equal(result[9].id, "9");
  assert.equal(history.length, 16);
});

test("a completed draw can be replaced while its result remains in history", () => {
  const started = advanceDraw(scheduled(), now + 60000, () => 3);
  const next = scheduleDraw(started, {
    ...config, id: "afe659c2-7a1f-4e0e-a3c1-411642a6a841", scheduledAt: new Date(now + 120000).toISOString(),
  }, now + 65000);
  assert.equal(next.history.length, 1);
  assert.notEqual(next.currentDraw.id, id);
});
