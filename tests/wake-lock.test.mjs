import test from "node:test";
import assert from "node:assert/strict";

const mod = await import("../lib/wakeLockUtils.ts");
const { isWakeLockSupported, deriveStatus } = mod;

test("isWakeLockSupported detects capability", () => {
  assert.equal(isWakeLockSupported({ wakeLock: { request: async () => ({}) } }), true);
  assert.equal(isWakeLockSupported({ wakeLock: {} }), false);
  assert.equal(isWakeLockSupported({}), false);
  assert.equal(isWakeLockSupported(null), false);
  assert.equal(isWakeLockSupported(undefined), false);
});

test("deriveStatus returns unsupported regardless of enabled/error", () => {
  assert.equal(deriveStatus({ supported: false, enabled: false, error: false }), "unsupported");
  assert.equal(deriveStatus({ supported: false, enabled: true, error: true }), "unsupported");
});

test("deriveStatus returns error before active/off", () => {
  assert.equal(deriveStatus({ supported: true, enabled: false, error: true }), "error");
  assert.equal(deriveStatus({ supported: true, enabled: true, error: true }), "error");
});

test("deriveStatus returns active or off when supported", () => {
  assert.equal(deriveStatus({ supported: true, enabled: true, error: false }), "active");
  assert.equal(deriveStatus({ supported: true, enabled: false, error: false }), "off");
});
