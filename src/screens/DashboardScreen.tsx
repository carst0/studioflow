import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Card, StatCard, Avatar, StatusBadge, EmptyState } from "@/components/ui";
import { useAppointments, usePayments, useClientsPage, useReviews } from "@/hooks";
import { format, startOfWeek, endOfWeek } from "date-fns";

export function DashboardScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<any>();
  const today = format(new Date(), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");

  const { data: appointments, isLoading, refetch, isError: appointmentsError } = useAppointments(today);
  const { data: payments, isError: paymentsError } = usePayments({ from: today, to: today });
  const { data: weekPayments, isError: weekPaymentsError } = usePayments({ from: weekStart, to: weekEnd });
  const { data: clientsResponse, isError: clientsError } = useClientsPage({ page: 1 });
  const { data: reviews, isError: reviewsError } = useReviews();

  const todayRevenue = useMemo(() => {
    if (!payments) return { total: 0, tips: 0 };
    return (payments as any[]).reduce(
      (acc: { total: number; tips: number }, p: any) => ({
        total: acc.total + (p.amount || 0),
        tips: acc.tips + (p.tip || 0),
      }),
      { total: 0, tips: 0 },
    );
  }, [payments]);

  const weekRevenue = useMemo(() => {
    if (!weekPayments) return { total: 0, count: 0 };
    return {
      total: (weekPayments as any[]).reduce((s: number, p: any) => s + (p.amount || 0), 0),
      count: (weekPayments as any[]).length,
    };
  }, [weekPayments]);

  const clientCount = clientsResponse?.meta?.total ?? clientsResponse?.data.length ?? 0;

  const avgRating = useMemo(() => {
    if (!reviews || !(reviews as any[]).length) return { avg: 0, count: 0 };
    const arr = reviews as any[];
    const sum = arr.reduce((s: number, r: any) => s + (r.rating || 0), 0);
    return { avg: (sum / arr.length).toFixed(1), count: arr.length };
  }, [reviews]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const statsHaveError =
    paymentsError || weekPaymentsError || clientsError || reviewsError;

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.dateText, { color: theme.colors.textMuted }]}>
          {format(new Date(), "EEEE, MMMM d")}
        </Text>
        <Text style={[theme.typography.h1, { color: theme.colors.text }]}>
          {greeting()} ✦
        </Text>
        <Text style={[styles.subtext, { color: theme.colors.textMuted }]}>
          You have{" "}
          <Text style={{ color: theme.colors.primary }}>
            {appointments?.length || 0} appointments
          </Text>{" "}
          today
        </Text>
      </View>

      {appointmentsError && !appointments ? (
        <Card>
          <EmptyState
            title="Couldn't load your dashboard"
            description="We couldn't reach the server for today's schedule."
            actionLabel="Retry"
            onAction={refetch}
          />
        </Card>
      ) : (
        <>
      {/* Stats row */}
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <StatCard
            label="Today's Revenue"
            value={`$${(todayRevenue.total / 100).toLocaleString()}`}
            subtitle={todayRevenue.tips ? `+$${(todayRevenue.tips / 100).toFixed(0)} in tips` : "No tips yet"}
            accentColor={theme.colors.accent}
          />
        </View>
        <View style={styles.statItem}>
          <StatCard
            label="This Week"
            value={`$${(weekRevenue.total / 100).toLocaleString()}`}
            subtitle={`${weekRevenue.count} payments`}
          />
        </View>
      </View>
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <StatCard
            label="Active Clients"
            value={String(clientCount)}
            subtitle="all time"
            accentColor={theme.colors.primaryDark}
          />
        </View>
        <View style={styles.statItem}>
          <StatCard
            label="Avg Rating"
            value={avgRating.count ? String(avgRating.avg) : "—"}
            subtitle={`${avgRating.count} reviews`}
            accentColor={theme.colors.success}
          />
        </View>
      </View>
      {statsHaveError ? (
        <Text style={[styles.warningText, { color: theme.colors.warning }]}>
          Some stats are temporarily unavailable. Pull to refresh to try again.
        </Text>
      ) : null}

      {/* Today's Schedule */}
      <Card style={{ marginTop: 16 }}>
        <Text style={[styles.sectionLabel, theme.typography.caption, { color: theme.colors.textMuted }]}>
          TODAY'S SCHEDULE
        </Text>
        {(appointments || []).map((apt: any) => {
          const client = apt.client;
          const service = apt.service;
          const initials = client
            ? `${client.firstName?.[0] || ""}${client.lastName?.[0] || ""}`.toUpperCase()
            : "??";
          const clientName = client
            ? `${client.firstName} ${client.lastName}`
            : "Unknown Client";
          const serviceName = service?.name || `${apt.durationMinutes}min`;

          return (
            <Pressable
              key={apt.id}
              onPress={() =>
                navigation.navigate("Calendar", {
                  screen: "AppointmentDetail",
                  params: { appointmentId: apt.id },
                })
              }
              style={[styles.aptRow, { borderBottomColor: theme.colors.border }]}
            >
              <Avatar
                initials={initials}
                color={theme.colors.primary}
                size={30}
              />
              <View style={styles.aptInfo}>
                <Text style={[styles.aptClient, { color: theme.colors.text }]}>
                  {clientName}
                </Text>
                <Text style={[styles.aptService, { color: theme.colors.textMuted }]}>
                  {serviceName} · {apt.durationMinutes}min
                </Text>
              </View>
              <Text style={[styles.aptTime, { color: theme.colors.primary }]}>
                {format(new Date(apt.startsAt), "h:mm a")}
              </Text>
              <StatusBadge status={apt.status} />
            </Pressable>
          );
        })}
        {(!appointments || appointments.length === 0) && !isLoading && (
          <Text style={[styles.emptyText, { color: theme.colors.textDim }]}>
            No appointments today
          </Text>
        )}
      </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 20,
    marginTop: 8,
  },
  dateText: {
    fontSize: 11,
    marginBottom: 3,
  },
  subtext: {
    fontSize: 13,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  statItem: {
    flex: 1,
  },
  sectionLabel: {
    marginBottom: 14,
  },
  aptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  aptInfo: {
    flex: 1,
  },
  aptClient: {
    fontSize: 12,
    fontWeight: "500",
  },
  aptService: {
    fontSize: 11,
  },
  aptTime: {
    fontSize: 11,
    fontWeight: "500",
    marginRight: 8,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 13,
    paddingVertical: 24,
  },
  warningText: {
    fontSize: 12,
    marginBottom: 8,
  },
});
