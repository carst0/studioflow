import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Card, EmptyState, SectionHeader } from "@/components/ui";
import { useAppSelector } from "@/store";
import { useBusinessAuditLogs } from "@/hooks";

export function AuditLogsScreen() {
  const { theme } = useTheme();
  const role = useAppSelector((state) => state.auth.user?.role);
  const canView = role === "owner" || role === "admin";
  const { data: auditLogs, isLoading, refetch } = useBusinessAuditLogs(canView);

  if (!canView) {
    return (
      <Screen>
        <EmptyState
          title="Audit logs are restricted"
          description="Only owners and admins can review sensitive business events."
        />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Audit Logs" />

      {!auditLogs?.length && !isLoading ? (
        <EmptyState
          title="No audit activity yet"
          description="Security-sensitive changes and tracked business actions will appear here."
          actionLabel="Refresh"
          onAction={refetch}
        />
      ) : null}

      {(auditLogs || []).map((entry) => (
        <Card key={entry.id} style={{ marginBottom: 10 }}>
          <View style={styles.headerRow}>
            <Text style={[styles.scope, { color: theme.colors.primary }]}>
              {entry.scope.toUpperCase()}
            </Text>
            <Text style={[styles.timestamp, { color: theme.colors.textMuted }]}>
              {new Date(entry.createdAt).toLocaleString()}
            </Text>
          </View>
          <Text style={[styles.summary, { color: theme.colors.text }]}>{entry.summary}</Text>
          <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
            {entry.action} · {entry.targetType}
            {entry.targetId ? ` · ${entry.targetId}` : ""}
          </Text>
          <Text style={[styles.actor, { color: theme.colors.textDim }]}>
            {entry.actorUser
              ? `${entry.actorUser.firstName} ${entry.actorUser.lastName} (${entry.actorUser.email})`
              : "System event"}
          </Text>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  scope: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  timestamp: {
    fontSize: 11,
  },
  summary: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 10,
  },
  meta: {
    fontSize: 12,
    marginTop: 6,
  },
  actor: {
    fontSize: 11,
    marginTop: 6,
  },
});
