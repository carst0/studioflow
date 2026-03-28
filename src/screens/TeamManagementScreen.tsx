import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, TextInput, Toggle } from "@/components/ui";
import { useAppSelector } from "@/store";
import { useBusinessTeam, useCreateTeamMember, useUpdateTeamMember } from "@/hooks";
import type { BusinessTeamMember } from "@/types";

const ROLES: BusinessTeamMember["role"][] = ["owner", "admin", "stylist", "receptionist"];

type TeamFormState = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: BusinessTeamMember["role"];
  isActive: boolean;
};

const emptyForm: TeamFormState = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  role: "stylist",
  isActive: true,
};

export function TeamManagementScreen() {
  const { theme } = useTheme();
  const role = useAppSelector((state) => state.auth.user?.role);
  const canManage = role === "owner" || role === "admin";
  const { data: teamMembers, isLoading, refetch } = useBusinessTeam(canManage);
  const createTeamMember = useCreateTeamMember();
  const updateTeamMember = useUpdateTeamMember();
  const [showComposer, setShowComposer] = useState(false);
  const [selectedMember, setSelectedMember] = useState<BusinessTeamMember | null>(null);
  const [form, setForm] = useState<TeamFormState>(emptyForm);
  const [error, setError] = useState("");

  const activeCount = useMemo(
    () => (teamMembers || []).filter((member) => member.isActive).length,
    [teamMembers]
  );

  const openCreate = () => {
    setSelectedMember(null);
    setForm(emptyForm);
    setError("");
    setShowComposer(true);
  };

  const openEdit = (member: BusinessTeamMember) => {
    setSelectedMember(member);
    setForm({
      firstName: member.profile.firstName,
      lastName: member.profile.lastName,
      email: member.email,
      password: "",
      role: member.role,
      isActive: member.isActive,
    });
    setError("");
    setShowComposer(true);
  };

  const handleSave = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First and last name are required.");
      return;
    }

    if (!selectedMember && (!form.email.trim() || form.password.length < 10)) {
      setError("Email and a password of at least 10 characters are required.");
      return;
    }

    setError("");

    if (selectedMember) {
      await updateTeamMember.mutateAsync({
        userId: selectedMember.id,
        data: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          role: form.role,
          isActive: form.isActive,
        },
      });
    } else {
      await createTeamMember.mutateAsync({
        email: form.email.trim(),
        password: form.password,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        role: form.role,
      });
    }

    setShowComposer(false);
  };

  if (!canManage) {
    return (
      <Screen>
        <EmptyState
          title="Team management is restricted"
          description="Only owners and admins can manage business access."
        />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Team Management" action="+ Add Staff" onAction={openCreate} />

      <View style={styles.statsRow}>
        <Card style={{ flex: 1 }}>
          <Text style={[styles.smallLabel, { color: theme.colors.textDim }]}>ACTIVE STAFF</Text>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>{activeCount}</Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={[styles.smallLabel, { color: theme.colors.textDim }]}>TOTAL ACCOUNTS</Text>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>{teamMembers?.length ?? 0}</Text>
        </Card>
      </View>

      {!isLoading && !teamMembers?.length ? (
        <EmptyState
          title="No team members yet"
          description="Create staff accounts so your team can work inside Studioflow."
          actionLabel="Add Staff"
          onAction={openCreate}
        />
      ) : null}

      {(teamMembers || []).map((member) => (
        <Card key={member.id} style={{ marginBottom: 10 }}>
          <View style={styles.memberHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.memberName, { color: theme.colors.text }]}>
                {member.profile.firstName} {member.profile.lastName}
              </Text>
              <Text style={[styles.memberMeta, { color: theme.colors.textMuted }]}>
                {member.email} · {member.role}
              </Text>
            </View>
            <Text style={{ color: member.isActive ? theme.colors.success : theme.colors.textDim, fontSize: 12 }}>
              {member.isActive ? "Active" : "Inactive"}
            </Text>
          </View>
          <Button label="Edit Access" variant="outline" size="sm" onPress={() => openEdit(member)} style={{ marginTop: 12 }} />
        </Card>
      ))}

      <Modal visible={showComposer} transparent animationType="slide" onRequestClose={() => setShowComposer(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[theme.typography.h3, { color: theme.colors.text, marginBottom: 12 }]}>
                {selectedMember ? "Edit Team Member" : "Add Team Member"}
              </Text>

              <TextInput
                label="First Name"
                value={form.firstName}
                onChangeText={(value) => setForm((current) => ({ ...current, firstName: value }))}
              />
              <TextInput
                label="Last Name"
                value={form.lastName}
                onChangeText={(value) => setForm((current) => ({ ...current, lastName: value }))}
              />
              <TextInput
                label="Email"
                value={form.email}
                onChangeText={(value) => setForm((current) => ({ ...current, email: value }))}
                editable={!selectedMember}
                autoCapitalize="none"
              />
              {!selectedMember ? (
                <TextInput
                  label="Temporary Password"
                  value={form.password}
                  onChangeText={(value) => setForm((current) => ({ ...current, password: value }))}
                  secureTextEntry
                />
              ) : null}

              <Text style={[styles.smallLabel, { color: theme.colors.textDim }]}>ROLE</Text>
              <Card padded={false} style={{ marginBottom: 12 }}>
                {ROLES.map((item, index) => (
                  <Pressable
                    key={item}
                    onPress={() => setForm((current) => ({ ...current, role: item }))}
                    style={[
                      styles.roleRow,
                      {
                        borderBottomColor: index < ROLES.length - 1 ? theme.colors.border : "transparent",
                        backgroundColor: form.role === item ? `${theme.colors.primary}14` : "transparent",
                      },
                    ]}
                  >
                    <Text style={{ color: form.role === item ? theme.colors.primary : theme.colors.text }}>
                      {item}
                    </Text>
                  </Pressable>
                ))}
              </Card>

              {selectedMember ? (
                <View style={styles.toggleRow}>
                  <Text style={{ color: theme.colors.text }}>Active account</Text>
                  <Toggle
                    value={form.isActive}
                    onValueChange={(value) => setForm((current) => ({ ...current, isActive: value }))}
                  />
                </View>
              ) : null}

              {error ? <Text style={[styles.errorText, { color: theme.colors.danger }]}>{error}</Text> : null}

              <Button
                label={selectedMember ? "Save Changes" : "Create Account"}
                onPress={handleSave}
                loading={createTeamMember.isPending || updateTeamMember.isPending}
                fullWidth
              />
              <Button
                label="Close"
                variant="ghost"
                onPress={() => setShowComposer(false)}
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
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  smallLabel: {
    fontSize: 10,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  memberHeader: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  memberName: {
    fontSize: 14,
    fontWeight: "600",
  },
  memberMeta: {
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
  roleRow: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  errorText: {
    fontSize: 12,
    marginBottom: 10,
    textAlign: "center",
  },
});
