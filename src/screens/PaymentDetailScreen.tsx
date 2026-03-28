import React from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, StatusBadge } from "@/components/ui";
import { useClients, usePayment, useRefundPayment, useServices } from "@/hooks";
import type { PaymentsStackParamList } from "@/types";

type Route = RouteProp<PaymentsStackParamList, "PaymentDetail">;
type Nav = NativeStackNavigationProp<PaymentsStackParamList, "PaymentDetail">;

export function PaymentDetailScreen() {
  const { theme } = useTheme();
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const { data: payment, isLoading, refetch } = usePayment(route.params.paymentId);
  const { data: clients } = useClients();
  const { data: services } = useServices();
  const refundPayment = useRefundPayment();

  if (!isLoading && !payment) {
    return (
      <Screen>
        <EmptyState
          title="Payment not found"
          description="We couldn't load that payment record."
          actionLabel="Back"
          onAction={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  const client = (clients || []).find((item) => item.id === payment?.clientId);
  const service = (services || []).find((item) => item.id === payment?.serviceId);

  const handleRefund = () => {
    if (!payment) {
      return;
    }

    Alert.alert("Refund payment", "This will mark the payment as refunded.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Refund",
        style: "destructive",
        onPress: async () => {
          await refundPayment.mutateAsync(payment.id);
          refetch();
        },
      },
    ]);
  };

  return (
    <Screen>
      <SectionHeader title="Payment Detail" />

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>INVOICE</Text>
        <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
          {payment?.invoiceNumber || "Loading..."}
        </Text>
        <View style={styles.row}>
          <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>Client</Text>
          <Text style={[styles.metaValue, { color: theme.colors.text }]}>
            {client ? `${client.firstName} ${client.lastName}` : "Unknown client"}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>Service</Text>
          <Text style={[styles.metaValue, { color: theme.colors.text }]}>
            {service?.name || "Unknown service"}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>Method</Text>
          <Text style={[styles.metaValue, { color: theme.colors.text }]}>
            {payment?.method?.replace("_", " ") || "—"}
          </Text>
        </View>
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>TOTALS</Text>
        <View style={styles.row}>
          <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>Amount</Text>
          <Text style={[styles.money, { color: theme.colors.accent }]}>
            ${(((payment?.amount ?? 0) + (payment?.tip ?? 0)) / 100).toFixed(2)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>Service total</Text>
          <Text style={[styles.metaValue, { color: theme.colors.text }]}>
            ${((payment?.amount ?? 0) / 100).toFixed(2)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>Tip</Text>
          <Text style={[styles.metaValue, { color: theme.colors.text }]}>
            ${((payment?.tip ?? 0) / 100).toFixed(2)}
          </Text>
        </View>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>STATUS</Text>
        <View style={{ marginTop: 8, alignSelf: "flex-start" }}>
          <StatusBadge status={payment?.status || "pending"} />
        </View>
      </Card>

      {payment?.status !== "refunded" ? (
        <Button
          label="Refund Payment"
          variant="danger"
          onPress={handleRefund}
          loading={refundPayment.isPending}
          fullWidth
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 10,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  metaLabel: {
    fontSize: 12,
  },
  metaValue: {
    fontSize: 12,
    maxWidth: "60%",
    textAlign: "right",
  },
  money: {
    fontSize: 20,
    fontWeight: "700",
  },
});
