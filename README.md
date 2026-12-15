# Mobile Measurement Partner (MMP) – IDFA Integration for React Native

`react_native_nvecta_ads_tracker` is an optional add-on to the core NVECTA SDK for IDFA-based attribution on iOS. The same package supports bare React Native and Expo apps.

## Requirements

| Component             | Requirement                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------- |
| Bare React Native     | 0.76.0 or later                                                                               |
| React | 18.2.0 or later, subject to the host app’s React Native or Expo version. |
| Expo                  | SDK 54 or later with a development or production build                                        |
| iOS                   | 15.1 or later, subject to the host app's requirements                                         |
| Core SDK              | `react-native-notifyvisitors` or an existing native NVECTA integration                        |
| Swift Package Manager | Xcode 26 or later. Full React Native SwiftPM autolinking requires React Native 0.87 or later. |

Complete your core SDK integration first. [NVECTA React Native iOS integration](https://www.nvecta.com/docs/react-native-ios-integration)

## Installation

Run the command for your app from its root directory.

| App               | Command                                            |
| ----------------- | -------------------------------------------------- |
| Bare React Native | `npm install react_native_nvecta_ads_tracker`      |
| Expo              | `npx expo install react_native_nvecta_ads_tracker` |

### Bare React Native

From the app's `ios` directory, run the command that matches your project. Both paths install the plugin and its native tracker dependency.
Use `spm update` when your app is already configured for React Native SwiftPM. SwiftPM is the default for new React Native 0.89 Community CLI apps created on macOS. Existing CocoaPods apps continue to use `pod install` until migrated. [React Native SwiftPM setup](https://reactnative.dev/blog/2026/12/09/react-native-0.89#swift-package-manager-default-for-new-projects)

| iOS dependency manager | Command                                                      |
| ---------------------- | ------------------------------------------------------------ |
| CocoaPods              | `bundle exec pod install` (or `pod install` without Bundler) |
| React Native SwiftPM   | `npx react-native spm update`                                |

<details>
<summary>Use SwiftPM for the tracker SDK in a CocoaPods app</summary>

1. Set `ENV['NVECTA_ADS_TRACKER_USE_SPM'] = '1'` in the Podfile before `use_native_modules!` and keep the standard `react_native_post_install` hook.
2. Use `use_frameworks! :linkage => :dynamic` in the Podfile, then run `bundle exec pod install` from `ios`.
3. Open the Xcode workspace. Add the NVECTA iOS Swift package at exact version `1.0.9` and assign the `NVECTAAdTrackingSDK` product to the main app target so Xcode embeds it. If the package is already present at that version, select the product from the existing dependency. [NVECTA iOS Swift package](https://github.com/tagnpin/nvecta-ios-sdk)

</details>

## Configure ATT and initialize the tracker

### Bare React Native

1. Add `NSUserTrackingUsageDescription` to the app's `Info.plist`. Use a message that explains why your app requests tracking.

```xml
<key>NSUserTrackingUsageDescription</key>
<string>We use your device identifier to measure which ads lead to app installs.</string>
```

2. In AppDelegate's `application(_:didFinishLaunchingWithOptions:)`, start the tracker immediately after initializing the core SDK. If the method has no core SDK initialization call, start the tracker just before its final return.

```swift
import RNNvectaAdsTracker

// Inside application(_:didFinishLaunchingWithOptions:), after core SDK initialization.
RNNvectaAdsTracker.start()
```

<details>
<summary>Objective-C AppDelegate</summary>

Choose the import that matches your project.

| iOS setup                  | Import                                                    |
| -------------------------- | --------------------------------------------------------- |
| CocoaPods static libraries | `@import RNNvectaAdsTracker.Swift;`                       |
| CocoaPods frameworks       | `#import <RNNvectaAdsTracker/RNNvectaAdsTracker-Swift.h>` |
| React Native SwiftPM       | `@import RNNvectaAdsTracker;`                             |

In `application:didFinishLaunchingWithOptions:`, call `[RNNvectaAdsTracker start];` after core SDK initialization, or just before the final return if the method has no initialization call. If `AppDelegate.mm` uses `@import` with C++ modules disabled, add `-fcxx-modules` to that file's compiler flags.

</details>

### Expo

Add the tracker to your Expo app config. Replace the example message with your app's reason for requesting tracking.

```json
{
  "expo": {
    "plugins": [
      [
        "react_native_nvecta_ads_tracker",
        {
          "trackingUsageDescription": "We use your device identifier to measure which ads lead to app installs."
        }
      ]
    ]
  }
}
```

- You can supply the tracking message through `expo.ios.infoPlist.NSUserTrackingUsageDescription` instead.
- Expo Prebuild adds the startup call inside the Swift or Objective-C AppDelegate launch method. It recognizes `nvInitialize`, `Initialize`, the brand ID initializer, and the configuration registration call. If it finds none of these calls, it starts the tracker just before the final return. This fallback still requires the core NVECTA SDK to be configured.
- Set `startAfter` to an exact standalone line in the launch method to choose a custom insertion point. Use `startAfter: false` if your native code already starts the tracker. For an Objective-C++ AppDelegate that uses the module import, enable C++ modules as described above.
- Use a development build for iOS testing because Expo Go cannot load the tracker's native module. Run `npx expo run:ios` to build locally using CocoaPods. If the `ios` project already exists, run `npx expo prebuild --platform ios` to apply the config before rebuilding. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/)

## Request ATT authorization

When the iOS app is active, call `requestTrackingAuthorization()` from the screen or action where tracking is introduced. Calling `start()` prepares the tracker. The authorization call controls when iOS is asked to show the prompt.

```ts
import RNNvectaAdsTracker from 'react_native_nvecta_ads_tracker';

// Call from an async handler while the app is active.
const status = await RNNvectaAdsTracker.requestTrackingAuthorization();
```

Call `await RNNvectaAdsTracker.syncTrackingStatus()` to refresh the SDK after a user changes tracking permission in Settings. The JavaScript API also exposes `start()`.

<details>
<summary>Request authorization from Swift or Objective-C</summary>

### Swift

```swift
RNNvectaAdsTracker.requestTrackingAuthorization { status, error in
    // Handle the status or error.
}
```

<details>
<summary>Objective-C</summary>

```objc
[RNNvectaAdsTracker requestTrackingAuthorizationWithCompletion:^(NSString * _Nullable status, NSError * _Nullable error) {
    // Handle the status or error.
}];
```

</details>

<br>

The completion runs on the main thread. To refresh the current status, call `RNNvectaAdsTracker.syncTrackingStatus()` in Swift or `[RNNvectaAdsTracker syncTrackingStatus];` in Objective-C.

</details>

## ATT and IDFA behavior

| Status                   | Behavior                                        |
| ------------------------ | ----------------------------------------------- |
| `authorized`             | NVECTA can use IDFA internally for attribution. |
| `notDetermined`          | The user has yet to make a choice.              |
| `denied`, `restricted`   | The app continues without IDFA.                 |
| `unsupported`, `unknown` | No usable tracking authorization is available.  |

On Android, the same JavaScript API works without native setup or permissions. `start()` and `syncTrackingStatus()` resolve immediately, and `requestTrackingAuthorization()` returns `unsupported`.

## Mobile Measurement Partner configuration

Connect your Google Ads or Meta account to NVECTA to complete campaign attribution setup. [Set up NVECTA as your MMP for Google Ads and Meta](https://www.nvecta.com/support/solutions/articles/84000399758-set-up-nvecta-as-your-mobile-measurement-partner-mmp-for-google-ads-and-meta)

## Troubleshooting

- **ATT prompt does not appear.** Test on a physical iOS device with the app active and ATT status still `notDetermined`. Check that the built app contains a nonempty `NSUserTrackingUsageDescription` if the request returns `E_TRACKING_USAGE_DESCRIPTION`.
- **Tracker does not start.** Look for `[RNNvectaAdsTracker]` and `Tracker started.` in the Xcode console. Verify the startup call follows core SDK initialization. If the native module is missing, install the iOS dependencies and rebuild the app.
