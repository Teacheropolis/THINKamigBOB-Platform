import assert from "node:assert/strict";
import test from "node:test";
import { previewTimer, readMinutes, saveMinutes, validMinutes } from "../../platform/scripts/student-preview-timer.mjs";

test("reset time is a positive whole number of minutes, scoped to teacher and class", t => {
  for (const invalid of [0, -1, 1.1, NaN, Infinity, 1441]) assert.equal(validMinutes(invalid), false);
  assert.equal(validMinutes(1440), true);
  const values = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  assert.equal(saveMinutes("teacher", "a", 42), true);
  assert.equal(saveMinutes("teacher", "a", 0), false);
  assert.equal(readMinutes("teacher", "a"), 42);
  assert.equal(readMinutes("teacher", "b"), 15);
  assert.equal(readMinutes("other", "a"), 15);
});

test("changing the time restarts the countdown and closing cancels it", t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
  let label, expired = 0;
  const timer = previewTimer(value => { label = value; }, () => { expired++; });
  timer.start(1);
  assert.equal(label, "1:00");
  t.mock.timers.tick(55000);
  assert.equal(label, "0:05");
  timer.start(2);
  t.mock.timers.tick(119000);
  assert.equal(expired, 0);
  t.mock.timers.tick(1000);
  assert.equal(expired, 1);
  timer.start(1);
  timer.stop();
  t.mock.timers.tick(61000);
  assert.equal(expired, 1);
});

test("a sleeping tab expires once even if the scheduled callback was delayed", t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
  let expired = 0;
  const timer = previewTimer(() => {}, () => { expired++; });
  timer.start(1);
  t.mock.timers.setTime(90000);
  assert.equal(timer.check(), false);
  t.mock.timers.tick(2000);
  assert.equal(expired, 1);
});
