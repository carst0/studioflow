import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNetworkState } from "expo-network";
import { useTheme } from "@/theme";

export function NetworkBanner() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const networkState = useNetworkState();

  const isOffline =
    networkState.isConnected === false || networkState.isInternetReachable === false;

  if (!isOffline) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          top: insets.top + 8,
          backgroundColor: theme.colors.warning,
        },
      ]}
    >
      <Text style={styles.text}>No internet connection. Some actions may fail until you reconnect.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 9998,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  text: {
    color: "#1f1f1f",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
});
