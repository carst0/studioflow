import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, TextInput } from "@/components/ui";
import { useAppSelector } from "@/store";
import { useBusinessSecurity, useUpdateBusinessSecurity } from "@/hooks";
import type { BusinessProfile } from "@/types";

const BACKUP_OPTIONS: BusinessProfile["backupCadence"][] = ["daily", "twice_daily", "hourly"];

export function SecuritySettingsScreen() {
  const { theme } = useTheme();
  const role = useAppSelector((state) => state.auth.user?.role);
  const canManage = role === "owner" || role === "admin";
  const { data: security, isLoading, refetch } = useBusinessSecurity(canManage);
  const updateSecurity = useUpdateBusinessSecurity();
  const [securityContactEmail, setSecurityContactEmail] = useState("");
  const [ssoProvider, setSsoProvider] = useState("");
  const [ssoEntryPoint, setSsoEntryPoint] = useState("");
  const [ssoIssuer, setSsoIssuer] = useState("");
  const [ssoAudience, setSsoAudience] = useState("");
  const [allowedEmailDomains, setAllowedEmailDomains] = useState("");
  const [dataRetentionDays, setDataRetentionDays] = useState("365");
  const [backupCadence, setBackupCadence] = useState<BusinessProfile["backupCadence"]>("daily");
  const [backupRegion, setBackupRegion] = useState("us-east-1");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!security) {
      return;
    }

    setSecurityContactEmail(security.securityContactEmail || "");
    setSsoProvider(security.ssoProvider || "");
    setSsoEntryPoint(security.ssoEntryPoint || "");
    setSsoIssuer(security.ssoIssuer || "");
    setSsoAudience(security.ssoAudience || "");
    setAllowedEmailDomains((security.allowedEmailDomains || []).join(", "));
    setDataRetentionDays(String(security.dataRetentionDays || 365));
    setBackupCadence(security.backupCadence || "daily");
    setBackupRegion(security.backupRegion || "us-east-1");
  }, [security]);

  const handleSave = async () => {
    const retentionValue = Number.parseInt(dataRetentionDays, 10);
    if (!Number.isFinite(retentionValue) || retentionValue < 30) {
      setError("Retention must be a number of at least 30 days.");
      return;
    }

    setError("");
    await updateSecurity.mutateAsync({
      securityContactEmail: securityContactEmail.trim() || undefined,
      ssoProvider: ssoProvider.trim() || null,
      ssoEntryPoint: ssoEntryPoint.trim() || null,
      ssoIssuer: ssoIssuer.trim() || null,
      ssoAudience: ssoAudience.trim() || null,
      allowedEmailDomains: allowedEmailDomains
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      dataRetentionDays: retentionValue,
      backupCadence,
      backupRegion: backupRegion.trim(),
    });
    refetch();
  };

  if (!canManage) {
    return (
      <Screen>
        <EmptyState
          title="Security settings are restricted"
          description="Only owners and admins can manage SSO, retention, and compliance settings."
        />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Security Settings" />

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>SECURITY CONTACT</Text>
        <TextInput
          label="Security Contact Email"
          value={securityContactEmail}
          onChangeText={setSecurityContactEmail}
          autoCapitalize="none"
        />
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>SSO CONFIGURATION</Text>
        <TextInput label="Provider" value={ssoProvider} onChangeText={setSsoProvider} />
        <TextInput
          label="Entry Point"
          value={ssoEntryPoint}
          onChangeText={setSsoEntryPoint}
          autoCapitalize="none"
        />
        <TextInput label="Issuer" value={ssoIssuer} onChangeText={setSsoIssuer} autoCapitalize="none" />
        <TextInput
          label="Audience"
          value={ssoAudience}
          onChangeText={setSsoAudience}
          autoCapitalize="none"
        />
        <TextInput
          label="Allowed Email Domains"
          value={allowedEmailDomains}
          onChangeText={setAllowedEmailDomains}
          autoCapitalize="none"
          hint="Comma-separated domains, for example salon.com, studioflow.co"
        />
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>RETENTION AND BACKUPS</Text>
        <TextInput
          label="Retention Days"
          value={dataRetentionDays}
          onChangeText={setDataRetentionDays}
          keyboardType="number-pad"
        />
        <TextInput label="Backup Region" value={backupRegion} onChangeText={setBackupRegion} />
        <Text style={[styles.subLabel, { color: theme.colors.textDim }]}>BACKUP CADENCE</Text>
        <View style={styles.optionRow}>
          {BACKUP_OPTIONS.map((option) => (
            <Pressable
              key={option}
              onPress={() => setBackupCadence(option)}
              style={[
                styles.optionChip,
                {
                  borderColor: backupCadence === option ? theme.colors.primary : theme.colors.border,
                  backgroundColor: backupCadence === option ? `${theme.colors.primary}16` : "transparent",
                },
              ]}
            >
              <Text style={{ color: backupCadence === option ? theme.colors.primary : theme.colors.textMuted }}>
                {option.replace("_", " ")}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {error ? <Text style={[styles.errorText, { color: theme.colors.danger }]}>{error}</Text> : null}

      <Button
        label="Save Security Settings"
        onPress={handleSave}
        loading={updateSecurity.isPending}
        fullWidth
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 10,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  subLabel: {
    fontSize: 10,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  optionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  optionChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
  },
  errorText: {
    fontSize: 12,
    marginBottom: 10,
    textAlign: "center",
  },
});
