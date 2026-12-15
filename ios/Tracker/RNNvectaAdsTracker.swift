import Foundation
import NVECTAAdTrackingSDK

@objc(RNNvectaAdsTracker)
public final class RNNvectaAdsTracker: NSObject {
    private static let kNVLogTag = "[RNNvectaAdsTracker]"
    // Keep this aligned with the version in package.json.
    private static let kNVAdsTrackerPluginVersion = "0.1.0"
    private static let missingUsageDescriptionCode = "E_TRACKING_USAGE_DESCRIPTION"

    private static let tracker: NVECTAAdTrackingManager = {
        let tracker = NVECTAAdTrackingManager.shared
        RNNvectaAdsTracker.logInfo("Native tracker initialized.")
        RNNvectaAdsTracker.logInfo("PLUGIN_VERSION : \(RNNvectaAdsTracker.kNVAdsTrackerPluginVersion) !!")
        return tracker
    }()

    @objc static func requiresMainQueueSetup() -> Bool {
        false
    }

    @objc public static func start() {
        start(completion: nil)
    }

    @objc public static func syncTrackingStatus() {
        syncTrackingStatus(completion: nil)
    }

    @objc(requestTrackingAuthorizationWithCompletion:)
    public static func requestTrackingAuthorization(
        completion: @escaping (String?, NSError?) -> Void
    ) {
        onMain {
            let description = Bundle.main.object(forInfoDictionaryKey: "NSUserTrackingUsageDescription") as? String
            guard let description, !description.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                let error = NSError(
                    domain: "RNNvectaAdsTracker",
                    code: 1,
                    userInfo: [NSLocalizedDescriptionKey: "Add NSUserTrackingUsageDescription to the app's Info.plist."]
                )
                completion(nil, error)
                return
            }

            let tracker = Self.tracker
            Self.logInfo("Tracking authorization requested.")
            tracker.requestTrackingAuthorization { status in
                let result: String
                switch status {
                case .notDetermined: result = "notDetermined"
                case .restricted: result = "restricted"
                case .denied: result = "denied"
                case .authorized: result = "authorized"
                case .unsupported: result = "unsupported"
                @unknown default: result = "unknown"
                }
                Self.onMain { completion(result, nil) }
            }
        }
    }

    @objc(start:rejecter:)
    func start(_ resolve: @escaping (Any?) -> Void, rejecter _: (String?, String?, NSError?) -> Void) {
        Self.start { resolve(nil) }
    }

    @objc(syncTrackingStatus:rejecter:)
    func syncTrackingStatus(_ resolve: @escaping (Any?) -> Void, rejecter _: (String?, String?, NSError?) -> Void) {
        Self.syncTrackingStatus { resolve(nil) }
    }

    @objc(requestTrackingAuthorization:rejecter:)
    func requestTrackingAuthorization(
        _ resolve: @escaping (Any?) -> Void,
        rejecter reject: @escaping (String?, String?, NSError?) -> Void
    ) {
        Self.requestTrackingAuthorization { status, error in
            if let error {
                reject(Self.missingUsageDescriptionCode, error.localizedDescription, error)
            } else {
                resolve(status)
            }
        }
    }

    private static func start(completion: (() -> Void)?) {
        onMain {
            Self.tracker.start()
            Self.logInfo("Tracker started.")
            completion?()
        }
    }

    private static func syncTrackingStatus(completion: (() -> Void)?) {
        onMain {
            Self.tracker.syncTrackingStatus()
            Self.logInfo("Tracking status synced.")
            completion?()
        }
    }

    private static func onMain(_ work: @escaping () -> Void) {
        if Thread.isMainThread {
            work()
        } else {
            DispatchQueue.main.async(execute: work)
        }
    }

    private static func logInfo(_ message: String) {
        print("\(kNVLogTag)-[INFO]: \(message)")
    }
}
