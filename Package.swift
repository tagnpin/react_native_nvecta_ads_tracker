// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "RNNvectaAdsTracker",
    platforms: [.iOS(.v14)],
    products: [
        .library(name: "RNNvectaAdsTracker", targets: ["RNNvectaAdsTracker", "RNNvectaAdsTrackerBridge"]),
    ],
    dependencies: [
        // Relative to the library symlink in React Native's generated autolinking package.
        .package(name: "ReactNative", path: "../../../../xcframeworks"),
        .package(url: "https://github.com/tagnpin/nvecta-ios-sdk.git", exact: "1.0.9"),
    ],
    targets: [
        .target(
            name: "RNNvectaAdsTrackerBridge",
            dependencies: [
                "RNNvectaAdsTracker",
                .product(name: "ReactHeaders", package: "ReactNative"),
                .product(name: "ReactNativeHeaders", package: "ReactNative"),
            ],
            path: "ios/Bridge",
            publicHeadersPath: "."
        ),
        .target(
            name: "RNNvectaAdsTracker",
            dependencies: [.product(name: "NVECTAAdTrackingSDK", package: "nvecta-ios-sdk")],
            path: "ios/Tracker"
        ),
    ]
)
