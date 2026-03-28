import React from "react";
import { View, Text, StyleSheet, Alert } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Card, Button, StatusBadge, Skeleton, EmptyState } from "@/components/ui";
import {
  useAppointment,
  useConfirmAppointment,
  useCancelAppointment,
  useCompleteAppointment,
} from "@/hooks";
import { format, parseISO } from "date-fns";
import type { CalendarStackParamList } from "@/types";

type DetailRoute = RouteProp<CalendarStackParamList, "AppointmentDetail">;

export function AppointmentDetailScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { params } = useRoute<DetailRoute>();
  const { data: appointment, isLoading, refetch } = useAppointment(params.appointmentId);
  const confirmMutation = useConfirmAppointment();
  const cancelMutation = useCancelAppointment();
  const completeMutation = useCompleteAppointment();

  const isMutating =
    confirmMutation.isPending || cancelMutation.isPending || completeMutation.isPending;

  const handleConfirm = async () => {
    try {
      await confirmMutation.mutateAsync(params.appointmentId);
      navigation.goBack();
    } catch {
      Alert.alert("Error", "Could not confirm appointment.");
    }
  };

  const handleCancel = async () => {
    Alert.alert("Cancel Appointment", "Are you sure you want to cancel?", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, Cancel",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelMutation.mutateAsync(params.appointmentId);
            navigation.goBack();
          } catch {
            Alert.alert("Error", "Could not cancel appointment.");
          }
        },
      },
    ]);
  };

  const handleComplete = async () => {
    try {
      await completeMutation.mutateAsync(params.appointmentId);
      navigation.goBack();
    } catch {
      Alert.alert("Error", "Could not complete appointment.");
    }
  };

  if (isLoading) {
    return (
      <Screen>
        <View style={{ gap: 16 }}>
          <Skeleton height={28} width="60%" />
          <Skeleton height={16} width="40%" />
          <Skeleton height={120} />
          <Skeleton height={80} />
        </View>
      </Screen>
    );
  }

  if (!appointment) {
    return (
      <Screen>
        <EmptyState
          title="Couldn't load appointment"
          description="The appointment may have been deleted or your connection may be down."
          actionLabel="Retry"
          onAction={refetch}
        />
      </Screen>
    );
  }

  const appt = appointment as any;
  const start = parseISO(appt.startsAt);
  const end = new Date(start.getTime() + appt.durationMinutes * 60_000);
  const dateFormatted = format(start, "EEEE, MMMM d, yyyy");
  const timeRange = `${format(start, "h:mm a")} – ${format(end, "h:mm a")}`;
  const clientName = `${appt.client?.firstName ?? ""} ${appt.client?.lastName ?? ""}`.trim();
  const serviceName = appt.service?.name ?? "Service";
  const status: string = appt.status;

  const renderActions = () => {
    if (status === "pending") {
      return (
        <View style={styles.actions}>
          <Button
            label="Confirm"
            onPress={handleConfirm}
            loading={confirmMutation.isPending}
            disabled={isMutating}
            fullWidth
          />
          <Button
            label="Cancel"
            variant="danger"
            onPress={handleCancel}
            loading={cancelMutation.isPending}
            disabled={isMutating}
            fullWidth
          />
        </View>
      );
    }
    if (status === "confirmed") {
      return (
        <View style={styles.actions}>
          <Button
            label="Complete"
            onPress={handleComplete}
            loading={completeMutation.isPending}
            disabled={isMutating}
            fullWidth
          />
          <Button
            label="Cancel"
            variant="danger"
            onPress={handleCancel}
            loading={cancelMutation.isPending}
            disabled={isMutating}
            fullWidth
          />
        </View>
      );
    }
    if (status === "in_progress") {
      return (
        <Card>
          <Text style={[styles.doneMessage, { color: theme.colors.textMuted }]}>
            This appointment is currently in progress.
          </Text>
        </Card>
      );
    }

    if (status === "no_show") {
      return (
        <Card>
          <Text style={[styles.doneMessage, { color: theme.colors.textMuted }]}>
            This appointment was marked as a no-show.
          </Text>
        </Card>
      );
    }

    return (
      <Card>
        <Text style={[styles.doneMessage, { color: theme.colors.textMuted }]}>
          This appointment is {status === "completed" ? "completed" : "cancelled"}.
        </Text>
      </Card>
    );
  };

  return (
    <Screen>
      {/* Header */}
      <Card style={{ marginBottom: 16 }}>
        <Text style={[styles.serviceName, { color: theme.colors.text }]}>
          {serviceName}
        </Text>
        <Text style={[styles.clientName, { color: theme.colors.textMuted }]}>
          {clientName}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: theme.colors.textDim }]}>
            {dateFormatted}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: theme.colors.textDim }]}>
            {timeRange}  •  {appt.durationMinutes} min
          </Text>
        </View>
      </Card>

      {/* Status */}
      <Card style={{ marginBottom: 16 }}>
        <Text style={[styles.sectionLabel, { color: theme.colors.textDim }]}>STATUS</Text>
        <View style={{ marginTop: 6 }}>
          <StatusBadge status={status as any} />
        </View>
      </Card>

      {/* Notes */}
      {appt.notes ? (
        <Card style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, { color: theme.colors.textDim }]}>NOTES</Text>
          <Text style={[styles.notes, { color: theme.colors.text }]}>{appt.notes}</Text>
        </Card>
      ) : null}

      {/* Actions */}
      {renderActions()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  serviceName: {
    fontSize: 22,
    fontWeight: "700",
  },
  clientName: {
    fontSize: 15,
    marginTop: 4,
  },
  metaRow: {
    marginTop: 6,
  },
  metaText: {
    fontSize: 13,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.8,
  },
  notes: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  actions: {
    gap: 10,
    marginTop: 8,
  },
  doneMessage: {
    fontSize: 14,
    textAlign: "center",
  },
});
