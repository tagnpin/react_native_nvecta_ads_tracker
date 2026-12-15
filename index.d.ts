export type TrackingAuthorizationStatus =
  | 'notDetermined'
  | 'restricted'
  | 'denied'
  | 'authorized'
  | 'unsupported'
  | 'unknown';

export declare function start(): Promise<void>;
export declare function syncTrackingStatus(): Promise<void>;
export declare function requestTrackingAuthorization(): Promise<TrackingAuthorizationStatus>;
export declare const RNNvectaAdsTracker: {
  start: typeof start;
  requestTrackingAuthorization: typeof requestTrackingAuthorization;
  syncTrackingStatus: typeof syncTrackingStatus;
};
export default RNNvectaAdsTracker;
