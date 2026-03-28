import React from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader } from "@/components/ui";
import { useDeleteService, useServices } from "@/hooks";
import type { MoreStackParamList } from "@/types";

type Nav = NativeStackNavigationProp<MoreStackParamList, "Services">;

export function ServicesScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<Nav>();
  const { data: services, isLoading, refetch } = useServices();
  const deleteService = useDeleteService();

  const handleDelete = (serviceId: string) => {
    Alert.alert("Delete service", "This will remove the service from your menu.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteService.mutateAsync(serviceId);
        },
      },
    ]);
  };

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Services & Pricing" action="+ New" onAction={() => navigation.navigate("ServiceEdit")} />

      {!services?.length && !isLoading ? (
        <EmptyState
          title="No services yet"
          description="Add your first service so clients can book and pay against it."
          actionLabel="Add Service"
          onAction={() => navigation.navigate("ServiceEdit")}
        />
      ) : null}

      {(services || []).map((service) => (
        <Card key={service.id} style={{ marginBottom: 10 }}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.colors.text }]}>{service.name}</Text>
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                {service.category} · {service.durationMinutes} min · ${(service.price / 100).toFixed(2)}
              </Text>
            </View>
            <View style={styles.actions}>
              <Button
                label="Edit"
                variant="ghost"
                size="sm"
                onPress={() => navigation.navigate("ServiceEdit", { serviceId: service.id })}
              />
              <Pressable onPress={() => handleDelete(service.id)}>
                <Text style={{ color: theme.colors.danger, fontSize: 12 }}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
  },
  meta: {
    fontSize: 12,
    marginTop: 4,
  },
  actions: {
    alignItems: "flex-end",
    gap: 4,
  },
});
