import { useState } from "react";
import { Button, Platform, StyleSheet, Text, View } from "react-native";
import RNNvectaAdsTracker from "react_native_nvecta_ads_tracker";

export default function App() {
  const [status, setStatus] = useState(
    Platform.OS === "ios"
      ? "Ready to request authorization"
      : "Tracking authorization is available on iOS only.",
  );
  const [requesting, setRequesting] = useState(false);

  async function requestAuthorization() {
    setRequesting(true);
    try {
      setStatus(await RNNvectaAdsTracker.requestTrackingAuthorization());
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setRequesting(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text accessibilityLiveRegion="polite">{status}</Text>
      <Button
        title="Request tracking authorization"
        onPress={requestAuthorization}
        disabled={requesting}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
});
