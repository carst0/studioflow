import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { SectionHeader, StatCard, Card, StatusBadge, EmptyState } from "@/components/ui";
import { useClients, usePayments } from "@/hooks";
import { endOfWeek, format, startOfWeek } from "date-fns";
import type { PaymentsStackParamList } from "@/types";

type Nav = NativeStackNavigationProp<PaymentsStackParamList, "PaymentsList">;

export function PaymentsScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<Nav>();
  const today = new Date();
  const { data: payments, isLoading, refetch, isError } = usePayments();
  const { data: clients } = useClients();
  const { data: weekPayments } = usePayments({
    from: format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd"),
    to: format(endOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd"),
  });

  const clientMap = useMemo(
    () => Object.fromEntries((clients || []).map((client) => [client.id, client])),
    [clients]
  );

  const stats = useMemo(() => {
    const records = weekPayments || [];
    const total = records.reduce((sum, payment) => sum + payment.amount + payment.tip, 0);
    const tips = records.reduce((sum, payment) => sum + payment.tip, 0);
    const avgTicket = records.length
      ? Math.round(total / records.length)
      : 0;
    return { total, tips, avgTicket, count: records.length };
  }, [weekPayments]);

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Payments" action="+ Invoice" onAction={() => navigation.navigate("PaymentCreate")} />

      <View style={styles.statsRow}>
        <View style={{ flex: 1 }}>
          <StatCard
            label="This Week"
            value={`$${(stats.total / 100).toLocaleString()}`}
            subtitle={`$${(stats.tips / 100).toLocaleString()} in tips`}
            accentColor={theme.colors.accent}
          />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard
            label="Avg Ticket"
            value={`$${(stats.avgTicket / 100).toFixed(0)}`}
            subtitle={`${stats.count} payments this week`}
          />
        </View>
      </View>

      {isError ? (
        <EmptyState
          title="Couldn't load payments"
          description="Check your connection and pull to refresh."
          actionLabel="Retry"
          onAction={refetch}
        />
      ) : null}

      {!isError && !isLoading && !(payments || []).length ? (
        <EmptyState
          title="No payments yet"
          description="Create your first invoice to start tracking revenue."
          actionLabel="+ Invoice"
          onAction={() => navigation.navigate("PaymentCreate")}
        />
      ) : null}

      {(payments || []).length ? (
      <Card padded={false} style={{ marginTop: 14 }}>
        {/* Table header */}
        <View style={[styles.tableHeader, { borderBottomColor: theme.colors.border }]}>
          <Text style={[styles.colLabel, { flex: 1 }]}>CLIENT</Text>
          <Text style={[styles.colLabel, { width: 60 }]}>AMT</Text>
          <Text style={[styles.colLabel, { width: 48 }]}>TIP</Text>
          <Text style={[styles.colLabel, { width: 60 }]}>STATUS</Text>
        </View>
        {(payments || []).map((p, i) => (
          <Pressable
            key={p.id}
            onPress={() => navigation.navigate("PaymentDetail", { paymentId: p.id })}
            style={[
              styles.tableRow,
              {
                borderBottomColor: theme.colors.border,
                borderBottomWidth: i < (payments?.length || 0) - 1 ? StyleSheet.hairlineWidth : 0,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.cellText, { color: theme.colors.text, fontWeight: "500" }]}>
                {clientMap[p.clientId]
                  ? `${clientMap[p.clientId].firstName} ${clientMap[p.clientId].lastName}`
                  : "Unknown client"}
              </Text>
              <Text style={{ fontSize: 10, color: theme.colors.textMuted }}>
                {p.invoiceNumber}
              </Text>
            </View>
            <Text style={[styles.cellText, { width: 60, color: theme.colors.accent, fontWeight: "500" }]}>
              ${(p.amount / 100).toFixed(0)}
            </Text>
            <Text style={[styles.cellText, { width: 48, color: theme.colors.success }]}>
              ${(p.tip / 100).toFixed(0)}
            </Text>
            <View style={{ width: 60 }}>
              <StatusBadge status={p.status} />
            </View>
          </Pressable>
        ))}
      </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 4,
  },
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  colLabel: {
    fontSize: 10,
    fontWeight: "500",
    color: "#9C8E80",
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  cellText: {
    fontSize: 12,
  },
});
