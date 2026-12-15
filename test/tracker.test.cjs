const assert = require('node:assert/strict');
const { test } = require('node:test');
const loadWithStubs = require('./load-with-stubs.cjs');

function loadTracker(os, nativeModules = {}) {
  return loadWithStubs(require.resolve('../index.js'), {
    'react-native': { NativeModules: nativeModules, Platform: { OS: os } },
  });
}

test('forwards iOS calls to the native tracker', async (t) => {
  const nativeTracker = {
    start: t.mock.fn(async () => {}),
    syncTrackingStatus: t.mock.fn(async () => {}),
    requestTrackingAuthorization: t.mock.fn(async () => 'authorized'),
  };
  const { default: tracker } = loadTracker('ios', { RNNvectaAdsTracker: nativeTracker });

  await tracker.start();
  await tracker.syncTrackingStatus();
  assert.equal(await tracker.requestTrackingAuthorization(), 'authorized');
  for (const method of Object.values(nativeTracker)) {
    assert.equal(method.mock.callCount(), 1);
  }
});

test('exports the same methods through both import styles', () => {
  const tracker = loadTracker('ios');
  assert.equal(tracker.default, tracker.RNNvectaAdsTracker);
  for (const [name, method] of Object.entries(tracker.default)) {
    assert.equal(tracker[name], method);
  }
});

test('handles Android without looking up the iOS native module', async () => {
  const tracker = loadTracker('android', {
    get RNNvectaAdsTracker() {
      assert.fail('Android must never look up the iOS module');
    },
  });

  assert.equal(await tracker.start(), undefined);
  assert.equal(await tracker.syncTrackingStatus(), undefined);
  assert.equal(await tracker.requestTrackingAuthorization(), 'unsupported');
});

test('reports a missing iOS installation', async () => {
  await assert.rejects(loadTracker('ios').start(), /missing from the iOS build/);
});
