import React, { useState, useMemo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Card, SectionHeader, StatusBadge, EmptyState } from "@/components/ui";
import { useAppointments } from "@/hooks";
import { format, addDays, startOfWeek, parseISO } from "date-fns";
import type { CalendarStackParamList } from "@/types";

const HOUR_SLOTS = Array.from({ length: 10 }, (_, i) => i + 8);
const SLOT_HEIGHT = 74;
const TIME_GUTTER_WIDTH = 72;
const EVENT_VERTICAL_INSET = 9;

const STATUS_TINTS: Record<
  string,
  { background: string; border: string; avatarBackground: string; avatarText: string }
> = {
  confirmed: {
    background: "#EEF5FA",
    border: "#BDD2E1",
    avatarBackground: "#E3EEF7",
    avatarText: "#6B8DA8",
  },
  pending: {
    background: "#F2F7EE",
    border: "#C8DDBF",
    avatarBackground: "#E7F0E0",
    avatarText: "#6E9A61",
  },
  completed: {
    background: "#F6F1EB",
    border: "#D8CDBF",
    avatarBackground: "#EFE7DE",
    avatarText: "#9B836B",
  },
  cancelled: {
    background: "#FAEEEE",
    border: "#E2C4C4",
    avatarBackground: "#F5E5E5",
    avatarText: "#A36A6A",
  },
  no_show: {
    background: "#FAEEEE",
    border: "#E2C4C4",
    avatarBackground: "#F5E5E5",
    avatarText: "#A36A6A",
  },
  in_progress: {
    background: "#F7F2EA",
    border: "#E0D0B8",
    avatarBackground: "#F1E6D7",
    avatarText: "#9A744C",
  },
};

type Nav = NativeStackNavigationProp<CalendarStackParamList, "CalendarView">;

function formatHourLabel(hour: number) {
  if (hour < 12) {
    return `${hour} AM`;
  }

  if (hour === 12) {
    return "12 PM";
  }

  return `${hour - 12} PM`;
}

function getInitials(firstName?: string, lastName?: string) {
  return `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase() || "•";
}

export function CalendarScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<Nav>();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const dateStr = format(selectedDate, "yyyy-MM-dd");
  const { data: appointments, isLoading, refetch } = useAppointments(dateStr);
  const hasError = !isLoading && !appointments;

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const positionedAppointments = useMemo(() => {
    if (!appointments) return [];
    return appointments.map((appt: any) => {
      const start = parseISO(appt.startsAt);
      const hour = start.getHours();
      const minute = start.getMinutes();
      const top = (hour - 8) * SLOT_HEIGHT + (minute / 60) * SLOT_HEIGHT + EVENT_VERTICAL_INSET;
      const rawHeight = (appt.durationMinutes / 60) * SLOT_HEIGHT - EVENT_VERTICAL_INSET * 2;
      const tint = STATUS_TINTS[appt.status] ?? STATUS_TINTS.confirmed;
      return {
        ...appt,
        top,
        height: Math.max(rawHeight, 48),
        tint,
        initials: getInitials(appt.client?.firstName, appt.client?.lastName),
      };
    });
  }, [appointments]);

  const handleAppointmentPress = (id: string) => {
    navigation.navigate("AppointmentDetail", { appointmentId: id });
  };

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader
        title="Calendar"
        action="+ New Appointment"
        onAction={() => navigation.navigate("AppointmentEdit", {})}
      />

      <View style={styles.weekStrip}>
        {weekDays.map((day) => {
          const isSelected = format(day, "yyyy-MM-dd") === dateStr;
          return (
            <Pressable
              key={day.toISOString()}
              onPress={() => setSelectedDate(day)}
              style={[
                styles.dayBtn,
                {
                  borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  backgroundColor: theme.colors.card,
                  shadowColor: isSelected ? theme.colors.primaryDark : "transparent",
                },
              ]}
            >
              <Text style={[styles.dayLabel, { color: theme.colors.textMuted }]}>
                {format(day, "EEE")}
              </Text>
              <Text style={[styles.dayNum, { color: theme.colors.text }]}>
                {format(day, "d")}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Card padded={false} style={{ marginTop: 18 }}>
        {hasError ? (
          <EmptyState
            title="Couldn't load appointments"
            description="Check your connection and try again."
            actionLabel="Retry"
            onAction={refetch}
          />
        ) : (
          <View style={styles.timeline}>
            <View style={{ position: "relative", height: HOUR_SLOTS.length * SLOT_HEIGHT }}>
              {HOUR_SLOTS.map((hour, index) => (
                <View
                  key={hour}
                  style={[
                    styles.slotRow,
                    {
                      height: SLOT_HEIGHT,
                      borderBottomColor: index < HOUR_SLOTS.length - 1 ? theme.colors.border : "transparent",
                    },
                  ]}
                >
                  <View style={[styles.slotTime, { borderRightColor: theme.colors.border }]}>
                    <Text style={[styles.slotLabel, { color: theme.colors.textDim }]}>
                      {formatHourLabel(hour)}
                    </Text>
                  </View>
                  <View style={styles.slotCanvas} />
                </View>
              ))}

              {positionedAppointments.map((appt: any) => (
                <Pressable
                  key={appt.id}
                  onPress={() => handleAppointmentPress(appt.id)}
                  style={[
                    styles.appointmentBlock,
                    {
                      top: appt.top,
                      height: appt.height,
                      left: TIME_GUTTER_WIDTH + 12,
                      right: 14,
                      backgroundColor: appt.tint.background,
                      borderColor: appt.tint.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.avatar,
                      {
                        backgroundColor: appt.tint.avatarBackground,
                        borderColor: appt.tint.border,
                      },
                    ]}
                  >
                    <Text style={[styles.avatarText, { color: appt.tint.avatarText }]}>
                      {appt.initials}
                    </Text>
                  </View>

                  <View style={styles.appointmentContent}>
                    <Text style={[styles.apptClientName, { color: theme.colors.text }]} numberOfLines={1}>
                      {appt.client?.firstName} {appt.client?.lastName}
                    </Text>
                    <Text style={[styles.apptServiceName, { color: theme.colors.textMuted }]} numberOfLines={1}>
                      {appt.service?.name}
                    </Text>
                  </View>

                  <View style={styles.badgeWrap}>
                    <StatusBadge status={appt.status} />
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  weekStrip: {
    flexDirection: "row",
    gap: 8,
  },
  dayBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
  },
  dayLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  dayNum: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "400",
  },
  timeline: {
    paddingVertical: 2,
  },
  slotRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  slotTime: {
    width: TIME_GUTTER_WIDTH,
    paddingHorizontal: 14,
    paddingTop: 14,
    borderRightWidth: StyleSheet.hairlineWidth,
    justifyContent: "flex-start",
  },
  slotLabel: {
    fontSize: 14,
  },
  slotCanvas: {
    flex: 1,
  },
  appointmentBlock: {
    position: "absolute",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    overflow: "hidden",
    justifyContent: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 11,
    fontWeight: "600",
  },
  appointmentContent: {
    flex: 1,
  },
  apptClientName: {
    fontSize: 13,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  apptServiceName: {
    fontSize: 12,
    marginTop: 4,
  },
  badgeWrap: {
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
  },
});
