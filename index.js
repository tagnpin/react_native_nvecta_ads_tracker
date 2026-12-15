const { NativeModules, Platform } = require('react-native');

function getNativeTracker() {
  const tracker = NativeModules.RNNvectaAdsTracker;
  if (!tracker) {
    throw new Error(
      'RNNvectaAdsTracker is missing from the iOS build. Install the native dependencies and rebuild the app.'
    );
  }
  return tracker;
}

async function start() {
  if (Platform.OS === 'ios') {
    await getNativeTracker().start();
  }
}

async function syncTrackingStatus() {
  if (Platform.OS === 'ios') {
    await getNativeTracker().syncTrackingStatus();
  }
}

async function requestTrackingAuthorization() {
  if (Platform.OS !== 'ios') {
    return 'unsupported';
  }
  return getNativeTracker().requestTrackingAuthorization();
}

const RNNvectaAdsTracker = {
  start,
  requestTrackingAuthorization,
  syncTrackingStatus,
};

Object.defineProperty(exports, '__esModule', { value: true });
exports.start = start;
exports.syncTrackingStatus = syncTrackingStatus;
exports.requestTrackingAuthorization = requestTrackingAuthorization;
exports.RNNvectaAdsTracker = RNNvectaAdsTracker;
exports.default = RNNvectaAdsTracker;
