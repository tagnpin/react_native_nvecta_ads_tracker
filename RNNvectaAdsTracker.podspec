require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "RNNvectaAdsTracker"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = package["license"]
  s.authors      = package["author"]

  s.platform     = :ios, "14.0"
  s.source       = { :git => "https://github.com/tagnpin/react_native_nvecta_ads_tracker.git", :tag => "v#{s.version}" }

  s.swift_version = "5.0"
  s.source_files = "ios/Bridge/*.m", "ios/Tracker/*.swift"
  s.dependency "React-Core"

  if ENV["NVECTA_ADS_TRACKER_USE_SPM"] == "1"
    unless respond_to?(:spm_dependency, true)
      raise Pod::Informative,
        "NVECTA_ADS_TRACKER_USE_SPM=1 requires React Native's spm_dependency helper. " \
        "Load react_native_pods.rb from React Native 0.76 or newer in your Podfile, " \
        "or unset NVECTA_ADS_TRACKER_USE_SPM to use the CocoaPods SDK."
    end

    spm_dependency(s,
      url: "https://github.com/tagnpin/nvecta-ios-sdk.git",
      requirement: { :kind => "exactVersion", :version => "1.0.9" },
      products: ["NVECTAAdTrackingSDK"])
  else
    s.dependency "NVECTAAdTrackingSDK", "1.0.7"
  end
end
