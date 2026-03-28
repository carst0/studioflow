import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, TextInput } from "@/components/ui";
import { useClients, useReplyReview, useReviews } from "@/hooks";

export function ReviewsScreen() {
  const { theme } = useTheme();
  const { data: reviews, isLoading, refetch } = useReviews();
  const { data: clients } = useClients();
  const replyReview = useReplyReview();
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Reviews" />

      {!reviews?.length && !isLoading ? (
        <EmptyState
          title="No reviews yet"
          description="As reviews come in, you'll be able to reply from here."
        />
      ) : null}

      {(reviews || []).map((review) => {
        const client = (clients || []).find((item) => item.id === review.clientId);
        const isReplying = activeReviewId === review.id;

        return (
          <Card key={review.id} style={{ marginBottom: 10 }}>
            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                {client ? `${client.firstName} ${client.lastName}` : "Client review"}
              </Text>
              <Text style={{ color: theme.colors.accent, fontSize: 12 }}>{`${review.rating}/5`}</Text>
            </View>
            <Text style={[styles.platform, { color: theme.colors.textMuted }]}>{review.platform}</Text>
            <Text style={[styles.body, { color: theme.colors.text }]}>{review.text}</Text>

            {review.reply ? (
              <View style={[styles.replyBox, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.replyLabel, { color: theme.colors.textDim }]}>YOUR REPLY</Text>
                <Text style={{ color: theme.colors.text }}>{review.reply}</Text>
              </View>
            ) : null}

            {isReplying ? (
              <>
                <TextInput
                  label="Reply"
                  value={replyText}
                  onChangeText={setReplyText}
                  multiline
                  numberOfLines={3}
                />
                <View style={styles.actions}>
                  <Button
                    label="Send Reply"
                    size="sm"
                    onPress={async () => {
                      await replyReview.mutateAsync({ id: review.id, text: replyText });
                      setReplyText("");
                      setActiveReviewId(null);
                    }}
                    loading={replyReview.isPending}
                  />
                  <Button label="Cancel" size="sm" variant="ghost" onPress={() => setActiveReviewId(null)} />
                </View>
              </>
            ) : (
              <Button
                label={review.reply ? "Edit Reply" : "Reply"}
                size="sm"
                variant="outline"
                onPress={() => {
                  setReplyText(review.reply || "");
                  setActiveReviewId(review.id);
                }}
              />
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
  },
  platform: {
    fontSize: 11,
    marginTop: 4,
    textTransform: "capitalize",
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  replyBox: {
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
    marginBottom: 12,
  },
  replyLabel: {
    fontSize: 10,
    marginBottom: 4,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
});
