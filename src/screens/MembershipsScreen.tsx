import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, StatusBadge, TextInput, Toggle } from "@/components/ui";
import {
  useCancelMembership,
  useClients,
  useCreateMembershipPlan,
  useMembershipPlans,
  useMemberships,
  usePauseMembership,
  useResumeMembership,
  useSubscribeMembership,
  useUpdateMembershipPlan,
} from "@/hooks";
import type { MembershipPlan } from "@/types";

export function MembershipsScreen() {
  const { theme } = useTheme();
  const { data: memberships, isLoading, refetch } = useMemberships();
  const { data: plans } = useMembershipPlans();
  const { data: clients } = useClients({ pageSize: 100 });
  const subscribe = useSubscribeMembership();
  const createPlan = useCreateMembershipPlan();
  const updatePlan = useUpdateMembershipPlan();
  const pauseMembership = usePauseMembership();
  const resumeMembership = useResumeMembership();
  const cancelMembership = useCancelMembership();
  const [showComposer, setShowComposer] = useState(false);
  const [showPlanEditor, setShowPlanEditor] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);
  const [planName, setPlanName] = useState("");
  const [planPrice, setPlanPrice] = useState("");
  const [planPerks, setPlanPerks] = useState("");
  const [planActive, setPlanActive] = useState(true);
  const [planError, setPlanError] = useState("");

  const selectedClient = useMemo(
    () => (clients || []).find((item) => item.id === selectedClientId),
    [clients, selectedClientId]
  );
  const selectedPlan = useMemo(
    () => (plans || []).find((item) => item.id === selectedPlanId),
    [plans, selectedPlanId]
  );

  const handleSubscribe = async () => {
    if (!selectedClientId || !selectedPlanId) {
      return;
    }

    await subscribe.mutateAsync({ clientId: selectedClientId, planId: selectedPlanId });
    setShowComposer(false);
    setSelectedClientId("");
    setSelectedPlanId("");
  };

  const openPlanEditor = (plan?: MembershipPlan) => {
    setEditingPlan(plan ?? null);
    setPlanName(plan?.name ?? "");
    setPlanPrice(plan ? (plan.price / 100).toFixed(2) : "");
    setPlanPerks(plan?.perks.join(", ") ?? "");
    setPlanActive(plan?.isActive ?? true);
    setPlanError("");
    setShowPlanEditor(true);
  };

  const handleSavePlan = async () => {
    const price = Math.round(Number.parseFloat(planPrice) * 100);
    if (!planName.trim() || !Number.isFinite(price) || price < 0) {
      setPlanError("Enter a plan name and a valid non-negative price.");
      return;
    }

    const payload = {
      name: planName.trim(),
      price,
      perks: planPerks
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      isActive: planActive,
    };

    if (editingPlan) {
      await updatePlan.mutateAsync({ id: editingPlan.id, data: payload });
    } else {
      await createPlan.mutateAsync(payload);
    }

    setShowPlanEditor(false);
  };

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Memberships" action="+ Subscribe" onAction={() => setShowComposer(true)} />

      <Card style={{ marginBottom: 12 }}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.colors.text }]}>Membership Plans</Text>
            <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
              Create and maintain the plans available to your clients.
            </Text>
          </View>
          <Button label="+ Plan" size="sm" variant="outline" onPress={() => openPlanEditor()} />
        </View>

        {(plans || []).map((plan) => (
          <View key={plan.id} style={[styles.planRow, { borderTopColor: theme.colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.colors.text, fontWeight: "600" }}>{plan.name}</Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                ${(plan.price / 100).toFixed(2)} · {plan.perks.length} perks · {plan.isActive ? "active" : "inactive"}
              </Text>
            </View>
            <Button label="Edit" size="sm" variant="ghost" onPress={() => openPlanEditor(plan)} />
          </View>
        ))}
      </Card>

      {!memberships?.length && !isLoading ? (
        <EmptyState
          title="No memberships yet"
          description="Create memberships to reward repeat clients and add recurring revenue."
          actionLabel="Subscribe Client"
          onAction={() => setShowComposer(true)}
        />
      ) : null}

      {(memberships || []).map((membership: any) => (
        <Card key={membership.id} style={{ marginBottom: 10 }}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                {membership.client?.firstName} {membership.client?.lastName}
              </Text>
              <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
                {membership.plan?.name} · ${((membership.plan?.price ?? 0) / 100).toFixed(2)}
              </Text>
            </View>
            <StatusBadge status={membership.status} />
          </View>
          <View style={styles.buttonRow}>
            {membership.status === "active" ? (
              <Button label="Pause" size="sm" variant="outline" onPress={() => pauseMembership.mutate(membership.id)} />
            ) : null}
            {membership.status === "paused" ? (
              <Button label="Resume" size="sm" variant="outline" onPress={() => resumeMembership.mutate(membership.id)} />
            ) : null}
            {membership.status !== "cancelled" ? (
              <Button label="Cancel" size="sm" variant="ghost" onPress={() => cancelMembership.mutate(membership.id)} />
            ) : null}
          </View>
        </Card>
      ))}

      <Modal visible={showPlanEditor} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <Text style={[theme.typography.h3, { color: theme.colors.text, marginBottom: 12 }]}>
              {editingPlan ? "Edit Membership Plan" : "Create Membership Plan"}
            </Text>
            <TextInput label="Plan Name" value={planName} onChangeText={setPlanName} />
            <TextInput
              label="Price"
              value={planPrice}
              onChangeText={setPlanPrice}
              keyboardType="decimal-pad"
            />
            <TextInput
              label="Perks"
              value={planPerks}
              onChangeText={setPlanPerks}
              hint="Comma-separated, for example Priority booking, Free touch-up"
            />
            <View style={styles.toggleRow}>
              <Text style={{ color: theme.colors.text }}>Plan active</Text>
              <Toggle value={planActive} onValueChange={setPlanActive} />
            </View>
            {planError ? <Text style={[styles.summary, { color: theme.colors.danger }]}>{planError}</Text> : null}
            <Button
              label={editingPlan ? "Save Plan" : "Create Plan"}
              onPress={handleSavePlan}
              loading={createPlan.isPending || updatePlan.isPending}
              fullWidth
            />
            <Button label="Close" onPress={() => setShowPlanEditor(false)} variant="ghost" fullWidth style={{ marginTop: 8 }} />
          </View>
        </View>
      </Modal>

      <Modal visible={showComposer} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <Text style={[theme.typography.h3, { color: theme.colors.text, marginBottom: 12 }]}>Subscribe Client</Text>
            <Text style={[styles.smallLabel, { color: theme.colors.textDim }]}>CLIENT</Text>
            <ScrollView style={styles.picker}>
              {(clients || []).map((client) => (
                <Pressable
                  key={client.id}
                  onPress={() => setSelectedClientId(client.id)}
                  style={[
                    styles.pickRow,
                    {
                      backgroundColor: selectedClientId === client.id ? `${theme.colors.primary}18` : "transparent",
                      borderBottomColor: theme.colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: theme.colors.text }}>{client.firstName} {client.lastName}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={[styles.smallLabel, { color: theme.colors.textDim, marginTop: 12 }]}>PLAN</Text>
            <ScrollView style={styles.picker}>
              {(plans || []).map((plan) => (
                <Pressable
                  key={plan.id}
                  onPress={() => setSelectedPlanId(plan.id)}
                  style={[
                    styles.pickRow,
                    {
                      backgroundColor: selectedPlanId === plan.id ? `${theme.colors.primary}18` : "transparent",
                      borderBottomColor: theme.colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: theme.colors.text }}>{plan.name}</Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    ${(plan.price / 100).toFixed(2)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={[styles.summary, { color: theme.colors.textMuted }]}>
              {selectedClient && selectedPlan
                ? `${selectedClient.firstName} ${selectedClient.lastName} will be added to ${selectedPlan.name}.`
                : "Choose a client and a plan to continue."}
            </Text>

            <Button
              label="Create Membership"
              onPress={handleSubscribe}
              loading={subscribe.isPending}
              disabled={!selectedClientId || !selectedPlanId}
              fullWidth
            />
            <Button label="Close" onPress={() => setShowComposer(false)} variant="ghost" fullWidth style={{ marginTop: 8 }} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
  },
  subtitle: {
    fontSize: 12,
    marginTop: 4,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    flexWrap: "wrap",
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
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
    maxHeight: "85%",
  },
  picker: {
    maxHeight: 140,
  },
  pickRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  smallLabel: {
    fontSize: 10,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  summary: {
    fontSize: 12,
    marginVertical: 12,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
});
