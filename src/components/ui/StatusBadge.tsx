import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "@/theme";

type BadgeVariant =
  | "confirmed"
  | "pending"
  | "completed"
  | "paid"
  | "refunded"
  | "failed"
  | "cancelled"
  | "active"
  | "paused"
  | "no_show"
  | "in_progress";

interface StatusBadgeProps {
  status: BadgeVariant;
  label?: string;
}

const STATUS_MAP: Record<BadgeVariant, { label: string; colorKey: string }> = {
  confirmed: { label: "Confirmed", colorKey: "success" },
  pending: { label: "Pending", colorKey: "warning" },
  completed: { label: "Done", colorKey: "textMuted" },
  paid: { label: "Paid", colorKey: "success" },
  refunded: { label: "Refunded", colorKey: "textMuted" },
  failed: { label: "Failed", colorKey: "danger" },
  cancelled: { label: "Cancelled", colorKey: "danger" },
  active: { label: "Active", colorKey: "success" },
  paused: { label: "Paused", colorKey: "warning" },
  no_show: { label: "No Show", colorKey: "danger" },
  in_progress: { label: "In Progress", colorKey: "info" },
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const { theme } = useTheme();
  const config = STATUS_MAP[status] || STATUS_MAP.pending;
  const color = (theme.colors as any)[config.colorKey] || theme.colors.textMuted;

  return (
    <View style={[styles.badge, { backgroundColor: `${color}18` }]}>
      <Text style={[styles.text, { color }]}>
        {label || config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 20,
  },
  text: {
    fontSize: 10,
    fontWeight: "500",
  },
});
