import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, TextInput } from "@/components/ui";
import { useClients, useUpdateClient } from "@/hooks";
import { APP_CONFIG } from "@/config/app";
import type { Client } from "@/types";

export function LoyaltyScreen() {
  const { theme } = useTheme();
  const { data: clients, isLoading, refetch } = useClients({ pageSize: 100 });
  const updateClient = useUpdateClient();
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [pointsInput, setPointsInput] = useState("");
  const [error, setError] = useState("");

  const topClients = [...(clients || [])]
    .sort((a, b) => b.loyaltyPoints - a.loyaltyPoints)
    .slice(0, 12);

  const totalPoints = useMemo(
    () => (clients || []).reduce((sum, client) => sum + client.loyaltyPoints, 0),
    [clients]
  );

  const openEditor = (client: Client) => {
    setSelectedClient(client);
    setPointsInput(String(client.loyaltyPoints));
    setError("");
  };

  const handleSave = async () => {
    if (!selectedClient) {
      return;
    }

    const loyaltyPoints = Number.parseInt(pointsInput, 10);
    if (!Number.isFinite(loyaltyPoints) || loyaltyPoints < 0) {
      setError("Points must be zero or greater.");
      return;
    }

    await updateClient.mutateAsync({
      id: selectedClient.id,
      data: { loyaltyPoints },
    });
    setSelectedClient(null);
  };

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Loyalty & Rewards" />

      <View style={styles.summaryRow}>
        <Card style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.colors.textDim }]}>ENROLLED CLIENTS</Text>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>{clients?.length ?? 0}</Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.colors.textDim }]}>TOTAL POINTS</Text>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>{totalPoints.toLocaleString()}</Text>
        </Card>
      </View>

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>TIER RULES</Text>
        {APP_CONFIG.loyalty.tiers.map((tier) => (
          <View key={tier.tier} style={styles.row}>
            <Text style={{ color: theme.colors.text, fontWeight: "600" }}>{tier.tier}</Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              {tier.minPoints} - {tier.maxPoints ?? "∞"} pts · {tier.discountPercent}% off
            </Text>
          </View>
        ))}
      </Card>

      {!topClients.length && !isLoading ? (
        <EmptyState
          title="No loyalty activity yet"
          description="Client rewards will appear here as soon as you have active customers."
        />
      ) : null}

      {topClients.length ? (
        <Card>
          <Text style={[styles.label, { color: theme.colors.textDim }]}>TOP CLIENTS</Text>
          {topClients.map((client) => (
            <View key={client.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.colors.text }}>
                  {client.firstName} {client.lastName}
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  {client.visitCount} visits · ${(client.totalSpent / 100).toFixed(0)} spent
                </Text>
              </View>
              <Text style={{ color: theme.colors.accent, fontWeight: "600" }}>
                {client.loyaltyPoints.toLocaleString()} pts
              </Text>
              <Button label="Adjust" size="sm" variant="outline" onPress={() => openEditor(client)} />
            </View>
          ))}
        </Card>
      ) : null}

      <Modal
        visible={Boolean(selectedClient)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedClient(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[theme.typography.h3, { color: theme.colors.text, marginBottom: 12 }]}>
                Adjust Loyalty Points
              </Text>
              <Text style={{ color: theme.colors.textMuted, marginBottom: 12 }}>
                {selectedClient
                  ? `${selectedClient.firstName} ${selectedClient.lastName}`
                  : ""}
              </Text>

              <TextInput
                label="Points"
                value={pointsInput}
                onChangeText={setPointsInput}
                keyboardType="number-pad"
              />

              <View style={styles.quickActions}>
                {[-100, 100, 250, 500].map((amount) => (
                  <Pressable
                    key={amount}
                    onPress={() =>
                      setPointsInput((current) => {
                        const next = Math.max(0, (Number.parseInt(current || "0", 10) || 0) + amount);
                        return String(next);
                      })
                    }
                    style={[
                      styles.quickChip,
                      { borderColor: theme.colors.border, backgroundColor: theme.colors.card },
                    ]}
                  >
                    <Text style={{ color: theme.colors.text }}>
                      {amount > 0 ? `+${amount}` : amount}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {error ? <Text style={[styles.errorText, { color: theme.colors.danger }]}>{error}</Text> : null}

              <Button
                label="Save Points"
                onPress={handleSave}
                loading={updateClient.isPending}
                fullWidth
              />
              <Button
                label="Close"
                variant="ghost"
                onPress={() => setSelectedClient(null)}
                fullWidth
                style={{ marginTop: 8 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  label: {
    fontSize: 10,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    gap: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  modalSheet: {
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "80%",
  },
  quickActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  quickChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  errorText: {
    fontSize: 12,
    textAlign: "center",
    marginBottom: 10,
  },
});
