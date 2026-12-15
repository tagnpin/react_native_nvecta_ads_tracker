const assert = require('node:assert/strict');
const { test } = require('node:test');
const loadWithStubs = require('./load-with-stubs.cjs');

function loadPlugin(t, contents, language = 'swift', path = '/test-app/ios/AppDelegate.swift') {
  const writeFileSync = t.mock.fn((_path, updated) => {
    contents = updated;
  });
  const plugin = loadWithStubs(require.resolve('../app.plugin.js'), {
    'node:fs': { writeFileSync },
    'expo/config-plugins': {
      IOSConfig: { Paths: { getAppDelegate: () => ({ path, language, contents }) } },
      withInfoPlist: (config, applyInfoPlist) => ({ ...config, applyInfoPlist }),
      withFinalizedMod: (config, [platform, applyAppDelegate]) => ({
        ...config, platform, applyAppDelegate,
      }),
    },
  });
  return { plugin, path, writeFileSync };
}

const mod = { modRequest: { projectRoot: '/test-app' } };
const message = 'An app-specific tracking explanation.';
const swiftStart = 'RNNvectaAdsTracker.start()';
const objcStart = '[RNNvectaAdsTracker start];';

function swiftApp(body, extra = '') {
  return [
    '// AppDelegate',
    'import Expo',
    'class AppDelegate: ExpoAppDelegate {',
    '  override func application(',
    '    _ application: UIApplication,',
    '    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil',
    '  ) -> Bool {',
    body,
    '    return super.application(application, didFinishLaunchingWithOptions: launchOptions)',
    '  }',
    extra,
    '}',
    '',
  ].join('\n');
}

function objcApp(body) {
  return [
    '#import "AppDelegate.h"',
    '@implementation AppDelegate',
    '- (BOOL)application:(UIApplication *)application',
    '    didFinishLaunchingWithOptions:(NSDictionary *)launchOptions {',
    body,
    '    return [super application:application didFinishLaunchingWithOptions:launchOptions];',
    '}',
    '@end',
    '',
  ].join('\n');
}

test('inserts startup after each supported Swift call exactly once', (t) => {
  const calls = [
    'RNNotifyvisitors.nvInitialize()',
    'RNNotifyvisitors.Initialize()',
    'RNNotifyvisitors.initialize(\n      withBrandId: 1234,\n      secretKey: "test)secret",\n      launchingOptions: launchOptions\n    )',
    'RNNotifyvisitors.nvRegister(withConfiguration: makeConfig())',
  ];
  for (const call of calls) {
    const { plugin, path, writeFileSync } = loadPlugin(t, swiftApp('    ' + call + '\n    configureUI()'));
    const { applyInfoPlist, applyAppDelegate, platform } = plugin({}, { trackingUsageDescription: message });

    assert.equal(applyInfoPlist({ modResults: {} }).modResults.NSUserTrackingUsageDescription, message);
    assert.equal(platform, 'ios');
    applyAppDelegate(mod);
    applyAppDelegate(mod);
    assert.equal(writeFileSync.mock.callCount(), 1);
    const [updatedPath, output, encoding] = writeFileSync.mock.calls[0].arguments;
    assert.equal(updatedPath, path);
    assert.equal(encoding, 'utf8');
    assert.ok(output.includes('import RNNvectaAdsTracker\nimport Expo'));
    assert.ok(output.includes(call + '\n    ' + swiftStart + '\n    configureUI()'));
  }
});

test('inserts startup after each supported Objective-C call', (t) => {
  const calls = [
    '[RNNotifyvisitors nvInitialize];',
    '[RNNotifyvisitors Initialize];',
    '[RNNotifyvisitors initializeWithBrandId:1234\n                                 secretKey:@"test]secret"\n                          launchingOptions:launchOptions];',
    '[RNNotifyvisitors nvRegisterWithConfiguration:[self makeConfig]];',
  ];
  for (const language of ['objc', 'objcpp']) {
    for (const call of calls) {
      const { plugin, writeFileSync } = loadPlugin(
        t, objcApp('    ' + call + '\n    [self configureUI];'), language,
        '/test-app/ios/AppDelegate.' + (language === 'objc' ? 'm' : 'mm'),
      );
      const { applyAppDelegate } = plugin({}, { trackingUsageDescription: message });
      applyAppDelegate(mod);
      applyAppDelegate(mod);
      assert.equal(writeFileSync.mock.callCount(), 1);
      const [, output] = writeFileSync.mock.calls[0].arguments;
      assert.ok(output.includes('#import <RNNvectaAdsTracker/RNNvectaAdsTracker-Swift.h>'));
      assert.ok(output.includes('@import RNNvectaAdsTracker.Swift;'));
      assert.ok(output.includes(call + '\n    ' + objcStart + '\n    [self configureUI];'));
    }
  }
});

test('inserts startup before the final Swift return with no core call in the launch method', (t) => {
  const body = [
    '    // RNNotifyvisitors.nvInitialize()',
    '    let callback = { return true }',
    '    if failed { return false }',
    '    configureUI()',
  ].join('\n');
  const extra = '  func otherMethod() { RNNotifyvisitors.Initialize() }';
  const { plugin, writeFileSync } = loadPlugin(t, swiftApp(body, extra));
  plugin({}, { trackingUsageDescription: message }).applyAppDelegate(mod);

  const [, output] = writeFileSync.mock.calls[0].arguments;
  assert.ok(output.includes('configureUI()\n    ' + swiftStart + '\n    return super'));
  assert.ok(output.includes(extra));
});

test('inserts startup before the final Objective-C return', (t) => {
  const { plugin, writeFileSync } = loadPlugin(
    t, objcApp('    [self configureUI];'), 'objc', '/test-app/ios/AppDelegate.m',
  );
  plugin({}, { trackingUsageDescription: message }).applyAppDelegate(mod);

  assert.ok(writeFileSync.mock.calls[0].arguments[1].includes(
    '[self configureUI];\n    ' + objcStart + '\n    return [super',
  ));
});

test('honors a custom startup anchor inside the launch method', (t) => {
  const { plugin, writeFileSync } = loadPlugin(t, swiftApp('    configureCore()\n    configureUI()'));
  plugin({}, { startAfter: 'configureCore()' }).applyAppDelegate(mod);

  assert.ok(writeFileSync.mock.calls[0].arguments[1].includes(
    'configureCore()\n    ' + swiftStart + '\n    configureUI()',
  ));
});

test('rejects a custom startup anchor outside of the launch method', (t) => {
  const { plugin } = loadPlugin(t, swiftApp('', '  func otherMethod() {\n    configureCore()\n  }'));
  const { applyAppDelegate } = plugin({}, { startAfter: 'configureCore()' });
  assert.throws(() => applyAppDelegate(mod), /expected one "configureCore\(\)" line/);
});

test('preserves an existing tracking message when the app owns startup', (t) => {
  const { plugin } = loadPlugin(t, '');
  const { applyInfoPlist, applyAppDelegate } = plugin({}, { startAfter: false });
  const modResults = { NSUserTrackingUsageDescription: 'Existing app message.' };
  assert.equal(applyInfoPlist({ modResults }).modResults, modResults);
  assert.equal(applyAppDelegate, undefined);
});
