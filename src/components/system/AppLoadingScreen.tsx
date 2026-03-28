import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";

interface AppLoadingScreenProps {
  title?: string;
  subtitle?: string;
}

export function AppLoadingScreen({
  title = "Loading Studioflow",
  subtitle = "Preparing your session...",
}: AppLoadingScreenProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={[theme.typography.h3, styles.title, { color: theme.colors.text }]}>
        {title}
      </Text>
      <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    marginTop: 16,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 13,
    textAlign: "center",
  },
});
