import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { format, parseISO } from "date-fns";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import {
  Card,
  Avatar,
  Tag,
  Toggle,
  Button,
  Skeleton,
  EmptyState,
} from "@/components/ui";
import { useClient, useAddClientTag, useRemoveClientTag, useUpdateClient, useAppointments } from "@/hooks";
import type { ClientStackParamList, ClientTag } from "@/types";

const ALL_TAGS: ClientTag[] = [
  "VIP", "New Client", "Color Client", "Beard",
  "Referral", "Win-back", "Birthday", "Lapsed",
];

type Route = RouteProp<ClientStackParamList, "ClientDetail">;

export function ClientDetailScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<Route>();
  const { data: client, isLoading, refetch } = useClient(route.params.clientId);
  const { data: clientAppointments, isLoading: appointmentsLoading } = useAppointments({
    clientId: route.params.clientId,
  });
  const addTag = useAddClientTag();
  const removeTag = useRemoveClientTag();
  const updateClient = useUpdateClient();
  const [showTagPicker, setShowTagPicker] = React.useState(false);

  if (isLoading) {
    return (
      <Screen>
        <View style={{ gap: 12, paddingTop: 20 }}>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <Skeleton width={48} height={48} borderRadius={24} />
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton width="60%" height={18} />
              <Skeleton width="40%" height={12} />
            </View>
          </View>
          <Skeleton height={80} borderRadius={11} />
          <Skeleton height={120} borderRadius={11} />
        </View>
      </Screen>
    );
  }

  if (!client) {
    return (
      <Screen>
        <EmptyState
          title="Couldn't load client"
          description="The client may have been removed or your connection may be down."
          actionLabel="Retry"
          onAction={refetch}
        />
      </Screen>
    );
  }

  const initials = `${client.firstName[0]}${client.lastName[0]}`;
  const availableTags = ALL_TAGS.filter((t) => !client.tags.includes(t));
  const visitHistory = (clientAppointments || [])
    .filter((appointment) => appointment.status === "completed")
    .sort((a, b) => parseISO(b.startsAt).getTime() - parseISO(a.startsAt).getTime());

  return (
    <Screen>
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <Avatar initials={initials} color={theme.colors.accent} size={48} imageUrl={client.avatarUrl} />
        <View style={styles.profileInfo}>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
            {client.firstName} {client.lastName}
          </Text>
          <Text style={[styles.profileSub, { color: theme.colors.textMuted }]}>
            {client.visitCount} visits · ${(client.totalSpent / 100).toFixed(0)} lifetime
          </Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate("ClientEdit", { clientId: client.id })}
          style={[styles.editBtn, { borderColor: theme.colors.border }]}
        >
          <Text style={{ fontSize: 12, color: theme.colors.primary }}>Edit</Text>
        </Pressable>
      </View>

      {/* Tags */}
      <Card style={{ marginTop: 14 }}>
        <Text style={[styles.sectionLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
          TAGS
        </Text>
        <View style={styles.tagRow}>
          {client.tags.map((t) => (
            <Tag
              key={t}
              label={t}
              size="md"
              onRemove={() => removeTag.mutate({ clientId: client.id, tag: t })}
            />
          ))}
          <Pressable
            onPress={() => setShowTagPicker(!showTagPicker)}
            style={[styles.addTagBtn, { borderColor: theme.colors.border }]}
          >
            <Text style={{ fontSize: 10, color: theme.colors.textMuted }}>+ add</Text>
          </Pressable>
        </View>
        {showTagPicker && availableTags.length > 0 && (
          <View style={[styles.tagPicker, { backgroundColor: theme.colors.surface }]}>
            {availableTags.map((t) => (
              <Tag
                key={t}
                label={t}
                size="md"
                onPress={() => {
                  addTag.mutate({ clientId: client.id, tag: t });
                  setShowTagPicker(false);
                }}
              />
            ))}
          </View>
        )}
      </Card>

      {/* Contact Info */}
      <Card style={{ marginTop: 10 }}>
        {[
          { label: "Phone", value: client.phone },
          { label: "Email", value: client.email },
          { label: "Favorite", value: client.favoriteService || "—" },
        ].map((row) => (
          <View key={row.label} style={[styles.infoRow, { borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>{row.label}</Text>
            <Text style={[styles.infoValue, { color: theme.colors.text }]}>{row.value}</Text>
          </View>
        ))}
      </Card>

      {/* Contact Preferences */}
      <Card style={{ marginTop: 10 }}>
        <Text style={[styles.sectionLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
          CONTACT PREFERENCES
        </Text>
        {[
          { key: "doNotDisturb" as const, label: "Do Not Disturb", color: theme.colors.danger },
          { key: "noSms" as const, label: "No SMS", color: theme.colors.warning },
          { key: "noEmail" as const, label: "No Email", color: theme.colors.warning },
        ].map((pref, i) => (
          <View key={pref.key} style={[styles.prefRow, { borderBottomColor: i < 2 ? theme.colors.border : "transparent" }]}>
            <Text
              style={{
                fontSize: 12,
                color: client.contactPreferences[pref.key] ? pref.color : theme.colors.text,
              }}
            >
              {pref.label}
            </Text>
            <Toggle
              value={client.contactPreferences[pref.key]}
              onValueChange={(val) => {
                updateClient.mutate({
                  id: client.id,
                  data: {
                    contactPreferences: {
                      ...client.contactPreferences,
                      [pref.key]: val,
                    },
                  },
                });
              }}
              activeColor={pref.color}
            />
          </View>
        ))}
      </Card>

      {/* Notes */}
      {client.notes ? (
        <Card style={{ marginTop: 10 }}>
          <Text style={[styles.sectionLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
            NOTES
          </Text>
          <Text style={[styles.notesText, { color: theme.colors.text, backgroundColor: theme.colors.surface }]}>
            {client.notes}
          </Text>
        </Card>
      ) : null}

      {/* Loyalty */}
      <Card style={{ marginTop: 10 }}>
        <Text style={[styles.sectionLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
          LOYALTY
        </Text>
        <View style={styles.loyaltyRow}>
          <View style={[styles.loyaltyBar, { backgroundColor: theme.colors.surface }]}>
            <View
              style={{
                width: `${Math.min((client.loyaltyPoints / 3000) * 100, 100)}%`,
                height: "100%",
                backgroundColor: theme.colors.accent,
                borderRadius: 4,
              }}
            />
          </View>
          <Text style={[styles.loyaltyPts, { color: theme.colors.accent }]}>
            {client.loyaltyPoints.toLocaleString()} pts
          </Text>
        </View>
      </Card>

      {/* Visit History */}
      <Card style={{ marginTop: 10 }}>
        <Text style={[styles.sectionLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
          VISIT HISTORY
        </Text>
        {appointmentsLoading ? (
          <Text style={[styles.historyEmpty, { color: theme.colors.textDim }]}>
            Loading visit history...
          </Text>
        ) : visitHistory.length ? (
          visitHistory.map((appointment, index) => (
            <View
              key={appointment.id}
              style={[
                styles.historyRow,
                {
                  borderBottomColor: index < visitHistory.length - 1 ? theme.colors.border : "transparent",
                },
              ]}
            >
              <Text style={[styles.historyDate, { color: theme.colors.text }]}>
                {format(parseISO(appointment.startsAt), "MMM d, yyyy")}
              </Text>
              <Text style={[styles.historyService, { color: theme.colors.textMuted }]}>
                {appointment.service?.name ?? "Service"}
              </Text>
            </View>
          ))
        ) : (
          <Text style={[styles.historyEmpty, { color: theme.colors.textDim }]}>
            No completed visits yet.
          </Text>
        )}
      </Card>

      {/* CTA */}
      <Button
        label="Book appointment"
        onPress={() => {
          (navigation as any).navigate("Calendar", {
            screen: "AppointmentEdit",
            params: { clientId: client.id },
          });
        }}
        fullWidth
        size="lg"
        style={{ marginTop: 16 }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 8,
  },
  profileInfo: {
    flex: 1,
  },
  editBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  profileSub: {
    fontSize: 11,
    marginTop: 2,
  },
  sectionLabel: {
    marginBottom: 8,
  },
  tagRow: {
    flexDirection: "row",
    gap: 4,
    flexWrap: "wrap",
  },
  addTagBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: "dashed",
  },
  tagPicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 8,
    borderRadius: 7,
    padding: 8,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoLabel: {
    fontSize: 12,
  },
  infoValue: {
    fontSize: 12,
  },
  prefRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  notesText: {
    fontSize: 12,
    lineHeight: 20,
    borderRadius: 7,
    padding: 10,
  },
  loyaltyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loyaltyBar: {
    flex: 1,
    height: 5,
    borderRadius: 4,
    overflow: "hidden",
  },
  loyaltyPts: {
    fontSize: 12,
    fontWeight: "500",
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  historyDate: {
    fontSize: 12,
    fontWeight: "500",
  },
  historyService: {
    fontSize: 12,
    flexShrink: 1,
    textAlign: "right",
  },
  historyEmpty: {
    fontSize: 12,
    paddingVertical: 6,
  },
});
