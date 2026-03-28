import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, SectionHeader } from "@/components/ui";
import { usePayments } from "@/hooks";
import { endOfMonth, format, startOfMonth, startOfWeek } from "date-fns";

export function BillingScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<any>();
  const today = new Date();
  const { data: weekPayments, refetch, isLoading } = usePayments({
    from: format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd"),
    to: format(today, "yyyy-MM-dd"),
  });
  const { data: monthPayments } = usePayments({
    from: format(startOfMonth(today), "yyyy-MM-dd"),
    to: format(endOfMonth(today), "yyyy-MM-dd"),
  });

  const weekRevenue = useMemo(
    () => (weekPayments || []).reduce((sum, item) => sum + item.amount + item.tip, 0),
    [weekPayments]
  );
  const monthRevenue = useMemo(
    () => (monthPayments || []).reduce((sum, item) => sum + item.amount + item.tip, 0),
    [monthPayments]
  );
  const recentPayments = useMemo(() => (weekPayments || []).slice(0, 8), [weekPayments]);
  const paidCount = useMemo(
    () => (weekPayments || []).filter((item) => item.status === "paid").length,
    [weekPayments]
  );

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Billing" />

      <View style={styles.grid}>
        <Card style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.colors.textDim }]}>THIS WEEK</Text>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
            ${(weekRevenue / 100).toLocaleString()}
          </Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.colors.textDim }]}>THIS MONTH</Text>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
            ${(monthRevenue / 100).toLocaleString()}
          </Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.colors.textDim }]}>PAID THIS WEEK</Text>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>{paidCount}</Text>
        </Card>
      </View>

      <Card>
        <Text style={[styles.body, { color: theme.colors.textMuted }]}>
          Use the payments area to create invoices, inspect individual transactions, and process refunds.
        </Text>
        <Button
          label="Create Invoice"
          onPress={() => navigation.navigate("Payments", { screen: "PaymentCreate" })}
          style={{ marginTop: 12 }}
        />
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>RECENT TRANSACTIONS</Text>
        {!recentPayments.length ? (
          <Text style={[styles.body, { color: theme.colors.textMuted }]}>
            No recent payments have been recorded yet.
          </Text>
        ) : (
          recentPayments.map((payment, index) => (
            <Pressable
              key={payment.id}
              onPress={() => navigation.navigate("Payments", { screen: "PaymentDetail", params: { paymentId: payment.id } })}
              style={[
                styles.paymentRow,
                {
                  borderTopColor: index > 0 ? theme.colors.border : "transparent",
                  borderTopWidth: index > 0 ? StyleSheet.hairlineWidth : 0,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.colors.text, fontWeight: "600" }}>{payment.invoiceNumber}</Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  {payment.status} · {payment.method.replace("_", " ")}
                </Text>
              </View>
              <Text style={{ color: theme.colors.accent, fontWeight: "600" }}>
                ${((payment.amount + payment.tip) / 100).toFixed(2)}
              </Text>
            </Pressable>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  label: {
    fontSize: 10,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
});
