# NVECTA Ads Tracker example

The example runs on React Native 0.88.2. CocoaPods installs React Native, its native plugins, and the `RNNvectaAdsTracker` bridge. SwiftPM supplies the bridge's `NVECTAAdTrackingSDK` dependency from `nvecta-ios-sdk` 1.0.9. The main app target also references that Swift package product so Xcode embeds the framework.

From the plugin root, install the JavaScript dependencies. For iOS, install the example's CocoaPods dependencies as well.

```sh
yarn install --immutable
(cd example && bundle install && bundle exec pod install --project-directory=ios)
```

From the plugin root, run `yarn example start` and leave Metro running. Reuse it if Metro is already serving this example on port 8081. Run the platform command in a second terminal at the plugin root.

| Platform | Run |
| --- | --- |
| Android | Boot an Android emulator and run `yarn example android --no-packager --active-arch-only`. |
| iOS | Boot an iOS simulator and run `yarn example ios --no-packager`. You can also run from `example/ios/ReactNativeNvectaAdsTrackerExample.xcworkspace` in Xcode. |

If Xcode reports a missing file under `ios/build/generated`, rerun the iOS command with `--force-pods` to regenerate it. If Xcode reports that a React Native header changed since its module was built, use **Product → Clean Build Folder** in the workspace, then build again.

On iOS, `AppDelegate.swift` starts the tracker at launch. Tap **Request tracking authorization** to call the React Native API. On Android, tapping the same button displays `unsupported`. To verify IDFA attribution, use a physical iOS device and an app with the core NVECTA SDK configured for your account. For the other iOS installation paths, see the [plugin README](../README.md#installation).
