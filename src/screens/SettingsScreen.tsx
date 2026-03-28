import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, TextInput, Toggle } from "@/components/ui";
import { useBusinessProfile, useLogout, useUpdateBusinessProfile } from "@/hooks";
import { useAppDispatch, useAppSelector } from "@/store";
import { logout as logoutAction } from "@/store/slices/authSlice";
import type { BusinessHours, MoreStackParamList } from "@/types";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SettingsScreen() {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NativeStackNavigationProp<MoreStackParamList>>();
  const role = useAppSelector((state) => state.auth.user?.role);
  const isAdmin = role === "owner" || role === "admin";
  const { data: profile, isLoading, refetch } = useBusinessProfile();
  const updateBusiness = useUpdateBusinessProfile();
  const logout = useLogout();
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [bookingUrl, setBookingUrl] = useState("");
  const [stylistType, setStylistType] = useState("");
  const [timezone, setTimezone] = useState("");
  const [hours, setHours] = useState<BusinessHours[]>([]);

  useEffect(() => {
    if (!profile) {
      return;
    }

    setName(profile.name);
    setOwnerName(profile.ownerName);
    setPhone(profile.phone);
    setEmail(profile.email);
    setAddress(profile.address);
    setBookingUrl(profile.bookingUrl);
    setStylistType(profile.stylistType);
    setTimezone(profile.timezone);
    setHours(profile.hours);
  }, [profile]);

  const updateHour = (dayOfWeek: number, patch: Partial<BusinessHours>) => {
    setHours((current) =>
      current.map((item) => (item.dayOfWeek === dayOfWeek ? { ...item, ...patch } : item))
    );
  };

  const handleSave = async () => {
    await updateBusiness.mutateAsync({
      name,
      ownerName,
      phone,
      email,
      address,
      bookingUrl,
      stylistType,
      timezone,
      hours,
    });
    refetch();
  };

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
    } catch {
      // Local logout still proceeds if the API call fails.
    } finally {
      dispatch(logoutAction());
    }
  };

  if (!profile && !isLoading) {
    return (
      <Screen>
        <EmptyState
          title="Couldn't load settings"
          description="Try again once your network connection is back."
          actionLabel="Retry"
          onAction={refetch}
        />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Settings" />

      <Card style={{ marginBottom: 12 }}>
        <TextInput label="Business Name" value={name} onChangeText={setName} />
        <TextInput label="Owner Name" value={ownerName} onChangeText={setOwnerName} />
        <TextInput label="Phone" value={phone} onChangeText={setPhone} />
        <TextInput label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" />
        <TextInput label="Address" value={address} onChangeText={setAddress} />
        <TextInput label="Booking URL" value={bookingUrl} onChangeText={setBookingUrl} autoCapitalize="none" />
        <TextInput label="Stylist Type" value={stylistType} onChangeText={setStylistType} />
        <TextInput label="Timezone" value={timezone} onChangeText={setTimezone} autoCapitalize="none" />
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.smallLabel, { color: theme.colors.textDim }]}>BUSINESS HOURS</Text>
        {hours.map((item, index) => (
          <View
            key={item.dayOfWeek}
            style={[
              styles.hourRow,
              {
                borderBottomColor: index < hours.length - 1 ? theme.colors.border : "transparent",
                borderBottomWidth: index < hours.length - 1 ? StyleSheet.hairlineWidth : 0,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.dayLabel, { color: theme.colors.text }]}>{DAY_LABELS[item.dayOfWeek]}</Text>
              <View style={styles.timeRow}>
                <TextInput
                  label="Open"
                  value={item.openTime}
                  onChangeText={(value) => updateHour(item.dayOfWeek, { openTime: value })}
                />
                <TextInput
                  label="Close"
                  value={item.closeTime}
                  onChangeText={(value) => updateHour(item.dayOfWeek, { closeTime: value })}
                />
              </View>
            </View>
            <Toggle
              value={item.isOpen}
              onValueChange={(value) => updateHour(item.dayOfWeek, { isOpen: value })}
            />
          </View>
        ))}
      </Card>

      <Button
        label="Save Settings"
        onPress={handleSave}
        loading={updateBusiness.isPending}
        fullWidth
      />

      {isAdmin ? (
        <Card style={{ marginTop: 12 }}>
          <Text style={[styles.smallLabel, { color: theme.colors.textDim }]}>ADMIN SHORTCUTS</Text>
          <View style={styles.shortcutGrid}>
            <Button label="Team" variant="outline" onPress={() => navigation.navigate("TeamManagement")} />
            <Button label="Security" variant="outline" onPress={() => navigation.navigate("SecuritySettings")} />
            <Button label="Audit Logs" variant="outline" onPress={() => navigation.navigate("AuditLogs")} />
            <Button label="Compliance" variant="outline" onPress={() => navigation.navigate("ComplianceTools")} />
          </View>
        </Card>
      ) : null}

      <Button
        label="Sign Out"
        variant="ghost"
        onPress={() =>
          Alert.alert("Sign out", "You'll need to log back in to continue.", [
            { text: "Cancel", style: "cancel" },
            { text: "Sign Out", style: "destructive", onPress: () => void handleLogout() },
          ])
        }
        fullWidth
        style={{ marginTop: 8 }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  smallLabel: {
    fontSize: 10,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  hourRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  dayLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  timeRow: {
    flexDirection: "row",
    gap: 8,
  },
  shortcutGrid: {
    gap: 8,
  },
});
