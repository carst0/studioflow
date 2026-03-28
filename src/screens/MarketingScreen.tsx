import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, SectionHeader } from "@/components/ui";
import { useReplyReview, useReviews, useToggleWorkflow, useWorkflows } from "@/hooks";
import type { MoreStackParamList } from "@/types";

type Nav = NativeStackNavigationProp<MoreStackParamList, "Marketing">;

export function MarketingScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<Nav>();
  const { data: reviews, isLoading: reviewsLoading, refetch: refetchReviews } = useReviews();
  const { data: workflows, isLoading: workflowsLoading, refetch: refetchWorkflows } = useWorkflows();
  const replyReview = useReplyReview();
  const toggleWorkflow = useToggleWorkflow();

  const averageRating = useMemo(() => {
    if (!reviews?.length) {
      return "—";
    }

    const total = reviews.reduce((sum, item) => sum + item.rating, 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  const unrepliedReviews = useMemo(
    () => (reviews || []).filter((review) => !review.reply).slice(0, 3),
    [reviews]
  );

  const visibleWorkflows = useMemo(
    () => (workflows || []).slice(0, 4),
    [workflows]
  );

  return (
    <Screen onRefresh={() => { refetchReviews(); refetchWorkflows(); }} refreshing={reviewsLoading || workflowsLoading}>
      <SectionHeader title="Marketing" />

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.metricLabel, { color: theme.colors.textDim }]}>REVIEWS</Text>
        <Text style={[theme.typography.h2, { color: theme.colors.text }]}>{averageRating}</Text>
        <Text style={[styles.metricSub, { color: theme.colors.textMuted }]}>
          {reviews?.length || 0} published reviews across your connected channels
        </Text>
        <Button
          label="Manage Reviews"
          variant="outline"
          onPress={() => navigation.navigate("Reviews")}
          style={{ marginTop: 12 }}
        />
      </Card>

      <Card>
        <Text style={[styles.metricLabel, { color: theme.colors.textDim }]}>AUTOMATIONS</Text>
        <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
          {workflows?.filter((item) => item.isEnabled).length || 0}
        </Text>
        <Text style={[styles.metricSub, { color: theme.colors.textMuted }]}>
          Active workflows helping with reminders, retention, and follow-up
        </Text>
        <Button
          label="Open Workflows"
          variant="outline"
          onPress={() => navigation.navigate("Workflows")}
          style={{ marginTop: 12 }}
        />
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={[styles.metricLabel, { color: theme.colors.textDim }]}>REVIEWS NEEDING REPLY</Text>
        {!unrepliedReviews.length ? (
          <Text style={[styles.metricSub, { color: theme.colors.textMuted }]}>
            Nothing is waiting on a reply right now.
          </Text>
        ) : (
          unrepliedReviews.map((review) => (
            <View key={review.id} style={[styles.inlineRow, { borderTopColor: theme.colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.colors.text, fontWeight: "600" }}>{review.platform}</Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }} numberOfLines={2}>
                  {review.text}
                </Text>
              </View>
              <Button
                label="Quick Reply"
                size="sm"
                variant="outline"
                onPress={() => replyReview.mutate({ id: review.id, text: "Thanks for your feedback. We appreciate your support." })}
                loading={replyReview.isPending}
              />
            </View>
          ))
        )}
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={[styles.metricLabel, { color: theme.colors.textDim }]}>WORKFLOW CONTROLS</Text>
        {!visibleWorkflows.length ? (
          <Text style={[styles.metricSub, { color: theme.colors.textMuted }]}>
            Create workflows to automate reminders and follow-up.
          </Text>
        ) : (
          visibleWorkflows.map((workflow) => (
            <View key={workflow.id} style={[styles.inlineRow, { borderTopColor: theme.colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.colors.text, fontWeight: "600" }}>{workflow.name}</Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  Trigger: {workflow.trigger}
                </Text>
              </View>
              <Button
                label={workflow.isEnabled ? "Pause" : "Enable"}
                size="sm"
                variant="outline"
                onPress={() => toggleWorkflow.mutate({ id: workflow.id, enabled: !workflow.isEnabled })}
              />
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metricLabel: {
    fontSize: 10,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  metricSub: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  inlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
