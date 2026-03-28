import React from "react";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useTheme } from "@/theme";
import { useAppSelector } from "@/store";
import { Screen } from "@/components/layout/Screen";
import { SectionHeader } from "@/components/ui";
import { useBusinessAuditLogs, useBusinessProfile, useBusinessSecurity, useBusinessTeam } from "@/hooks";
import type { MoreStackParamList } from "@/types";

type Section = {
  id: string;
  label: string;
  group: string;
};

const SECTIONS: Section[] = [
  { id: "Services", label: "Services & Pricing", group: "Business" },
  { id: "Loyalty", label: "Loyalty & Rewards", group: "Business" },
  { id: "Memberships", label: "Memberships", group: "Business" },
  { id: "Marketing", label: "Marketing", group: "Growth" },
  { id: "Reviews", label: "Reviews", group: "Growth" },
  { id: "Workflows", label: "Workflows", group: "Growth" },
  { id: "Billing", label: "Billing", group: "Finance" },
  { id: "Settings", label: "Settings", group: "" },
];

const ADMIN_SECTIONS: Section[] = [
  { id: "TeamManagement", label: "Team Management", group: "Enterprise" },
  { id: "SecuritySettings", label: "Security Settings", group: "Enterprise" },
  { id: "AuditLogs", label: "Audit Logs", group: "Enterprise" },
  { id: "ComplianceTools", label: "Compliance Tools", group: "Enterprise" },
];

export function MoreScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MoreStackParamList, "MoreHome">>();
  const role = useAppSelector((state) => state.auth.user?.role);
  const isAdmin = role === "owner" || role === "admin";
  const { data: businessProfile } = useBusinessProfile();
  const { data: securitySettings } = useBusinessSecurity(isAdmin);
  const { data: teamMembers } = useBusinessTeam(isAdmin);
  const { data: auditLogs } = useBusinessAuditLogs(isAdmin);

  const groups = SECTIONS.reduce<Record<string, Section[]>>((acc, s) => {
    const key = s.group || "Other";
    if (!acc[key]) acc[key] = [];
    acc[key].push(s);
    return acc;
  }, {});

  return (
    <Screen>
      <SectionHeader title="More" />

      {isAdmin ? (
        <View style={styles.adminSection}>
          <Text style={[styles.groupLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
            ENTERPRISE READINESS
          </Text>
          <View style={styles.summaryGrid}>
            <Pressable
              onPress={() => navigation.navigate("TeamManagement")}
              style={[styles.summaryCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
            >
              <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>Team access</Text>
              <Text style={[styles.summaryValue, { color: theme.colors.text }]}>
                {teamMembers?.filter((member) => member.isActive).length ?? 0} active
              </Text>
              <Text style={[styles.summaryMeta, { color: theme.colors.textDim }]}>
                {teamMembers?.length ?? 0} total staff
              </Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate("SecuritySettings")}
              style={[styles.summaryCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
            >
              <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>SSO</Text>
              <Text style={[styles.summaryValue, { color: theme.colors.text }]}>
                {securitySettings?.ssoProvider ?? "Not configured"}
              </Text>
              <Text style={[styles.summaryMeta, { color: theme.colors.textDim }]}>
                {securitySettings?.allowedEmailDomains.length ?? 0} allowlisted domains
              </Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate("SecuritySettings")}
              style={[styles.summaryCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
            >
              <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>Retention</Text>
              <Text style={[styles.summaryValue, { color: theme.colors.text }]}>
                {securitySettings?.dataRetentionDays ?? businessProfile?.dataRetentionDays ?? 0} days
              </Text>
              <Text style={[styles.summaryMeta, { color: theme.colors.textDim }]}>
                Backup {securitySettings?.backupCadence ?? businessProfile?.backupCadence ?? "daily"}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate("AuditLogs")}
              style={[styles.summaryCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
            >
              <Text style={[styles.summaryLabel, { color: theme.colors.textMuted }]}>Audit logs</Text>
              <Text style={[styles.summaryValue, { color: theme.colors.text }]}>
                {auditLogs?.length ?? 0} recent
              </Text>
              <Text style={[styles.summaryMeta, { color: theme.colors.textDim }]}>
                Latest: {auditLogs?.[0]?.action ?? "No events yet"}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {isAdmin ? (
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.groupLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
            ENTERPRISE
          </Text>
          <View style={[styles.groupCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
            {ADMIN_SECTIONS.map((item, index) => (
              <Pressable
                key={item.id}
                onPress={() => navigation.navigate(item.id as keyof MoreStackParamList)}
                style={({ pressed }) => [
                  styles.menuItem,
                  {
                    backgroundColor: pressed ? theme.colors.cardHover : "transparent",
                    borderBottomColor: index < ADMIN_SECTIONS.length - 1 ? theme.colors.border : "transparent",
                    borderBottomWidth: index < ADMIN_SECTIONS.length - 1 ? StyleSheet.hairlineWidth : 0,
                  },
                ]}
              >
                <Text style={[styles.menuLabel, { color: theme.colors.text }]}>{item.label}</Text>
                <Text style={{ fontSize: 16, color: theme.colors.textDim }}>›</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {Object.entries(groups).map(([group, items]) => (
        <View key={group} style={{ marginBottom: 16 }}>
          <Text style={[styles.groupLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
            {group.toUpperCase()}
          </Text>
          <View style={[styles.groupCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
            {items.map((item, i) => (
              <Pressable
                key={item.id}
                onPress={() => navigation.navigate(item.id as keyof MoreStackParamList)}
                style={({ pressed }) => [
                  styles.menuItem,
                  {
                    backgroundColor: pressed ? theme.colors.cardHover : "transparent",
                    borderBottomColor: i < items.length - 1 ? theme.colors.border : "transparent",
                    borderBottomWidth: i < items.length - 1 ? StyleSheet.hairlineWidth : 0,
                  },
                ]}
              >
                <Text style={[styles.menuLabel, { color: theme.colors.text }]}>{item.label}</Text>
                <Text style={{ fontSize: 16, color: theme.colors.textDim }}>›</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  groupLabel: {
    marginBottom: 8,
    paddingLeft: 4,
  },
  adminSection: {
    marginBottom: 20,
  },
  summaryGrid: {
    gap: 10,
  },
  summaryCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 14,
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryValue: {
    marginTop: 6,
    fontSize: 18,
    fontWeight: "600",
  },
  summaryMeta: {
    marginTop: 4,
    fontSize: 12,
  },
  groupCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 11,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  menuLabel: {
    fontSize: 14,
  },
});
