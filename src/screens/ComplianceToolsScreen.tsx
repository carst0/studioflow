import React, { useMemo, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, TextInput } from "@/components/ui";
import { useAppSelector } from "@/store";
import { useClients, useDeleteClientData, useExportComplianceBundle } from "@/hooks";
import type { Client, ComplianceExportBundle } from "@/types";

export function ComplianceToolsScreen() {
  const { theme } = useTheme();
  const role = useAppSelector((state) => state.auth.user?.role);
  const canManage = role === "owner" || role === "admin";
  const { data: clients, refetch, isLoading } = useClients({ pageSize: 100 });
  const exportBundle = useExportComplianceBundle();
  const deleteClientData = useDeleteClientData();
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [search, setSearch] = useState("");
  const [latestExport, setLatestExport] = useState<ComplianceExportBundle | null>(null);

  const filteredClients = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return clients || [];
    }

    return (clients || []).filter((client) =>
      `${client.firstName} ${client.lastName}`.toLowerCase().includes(term)
    );
  }, [clients, search]);

  const handleExport = async () => {
    const response = await exportBundle.mutateAsync();
    setLatestExport(response.data);
  };

  const handleShareExport = async () => {
    if (!latestExport) {
      return;
    }

    await Share.share({
      title: "Studioflow compliance export",
      message: JSON.stringify(latestExport, null, 2),
    });
  };

  const confirmDelete = (client: Client) => {
    Alert.alert(
      "Delete client data",
      `This permanently deletes ${client.firstName} ${client.lastName} and related appointments, memberships, reviews, and payments.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteClientData.mutateAsync(client.id);
            setShowClientPicker(false);
            setSearch("");
          },
        },
      ]
    );
  };

  if (!canManage) {
    return (
      <Screen>
        <EmptyState
          title="Compliance tools are restricted"
          description="Only owners and admins can export or delete regulated business data."
        />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Compliance Tools" />

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>DATA EXPORT</Text>
        <Text style={[styles.body, { color: theme.colors.textMuted }]}>
          Export a business-scoped JSON bundle covering staff, clients, appointments, payments,
          memberships, workflows, and recent audit logs.
        </Text>
        <Button
          label="Generate Export Bundle"
          onPress={handleExport}
          loading={exportBundle.isPending}
          style={{ marginTop: 12 }}
        />
        {latestExport ? (
          <>
            <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>Latest export</Text>
            <Text style={[styles.summaryText, { color: theme.colors.textMuted }]}>
              {latestExport.clients.length} clients · {latestExport.appointments.length} appointments ·{" "}
              {latestExport.payments.length} payments
            </Text>
            <Button
              label="Share Latest Export"
              variant="outline"
              onPress={handleShareExport}
              style={{ marginTop: 10 }}
            />
          </>
        ) : null}
      </Card>

      <Card>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>PERMANENT DELETE</Text>
        <Text style={[styles.body, { color: theme.colors.textMuted }]}>
          Permanently remove a client record and all related business data when a retention or
          deletion request must be honored.
        </Text>
        <Button
          label="Delete Client Data"
          variant="danger"
          onPress={() => setShowClientPicker(true)}
          loading={deleteClientData.isPending}
          style={{ marginTop: 12 }}
        />
      </Card>

      <Modal visible={showClientPicker} transparent animationType="slide" onRequestClose={() => setShowClientPicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <Text style={[theme.typography.h3, { color: theme.colors.text, marginBottom: 12 }]}>
              Select Client For Deletion
            </Text>
            <TextInput
              label="Search"
              value={search}
              onChangeText={setSearch}
              placeholder="Search clients"
            />
            <ScrollView style={styles.clientList}>
              {filteredClients.map((client) => (
                <Pressable
                  key={client.id}
                  onPress={() => confirmDelete(client)}
                  style={[
                    styles.clientRow,
                    { borderBottomColor: theme.colors.border },
                  ]}
                >
                  <Text style={{ color: theme.colors.text }}>
                    {client.firstName} {client.lastName}
                  </Text>
                  <Text style={{ color: theme.colors.danger, fontSize: 12 }}>Delete</Text>
                </Pressable>
              ))}
              {!filteredClients.length ? (
                <Text style={[styles.summaryText, { color: theme.colors.textMuted }]}>
                  No clients match that search.
                </Text>
              ) : null}
            </ScrollView>
            <Button
              label="Close"
              variant="ghost"
              onPress={() => setShowClientPicker(false)}
              fullWidth
              style={{ marginTop: 12 }}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 10,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 14,
  },
  summaryText: {
    fontSize: 12,
    marginTop: 4,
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
    maxHeight: "88%",
  },
  clientList: {
    maxHeight: 300,
  },
  clientRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
