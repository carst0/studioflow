import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "@/theme";

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  accentColor?: string;
}

export function StatCard({ label, value, subtitle, accentColor }: StatCardProps) {
  const { theme } = useTheme();
  const accent = accentColor || theme.colors.primary;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md }]}>
      <Text style={[styles.label, theme.typography.caption, { color: theme.colors.textMuted }]}>
        {label}
      </Text>
      <Text style={[styles.value, theme.typography.stat, { color: accent }]}>
        {value}
      </Text>
      {subtitle && (
        <Text style={[styles.subtitle, { color: theme.colors.textDim }]}>
          {subtitle}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  label: {
    marginBottom: 5,
  },
  value: {
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 11,
  },
});
