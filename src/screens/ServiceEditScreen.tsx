import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, TextInput } from "@/components/ui";
import { useCreateService, useServices, useUpdateService } from "@/hooks";
import type { MoreStackParamList, ServiceCategory } from "@/types";

type Route = RouteProp<MoreStackParamList, "ServiceEdit">;
type Nav = NativeStackNavigationProp<MoreStackParamList, "ServiceEdit">;

const CATEGORIES: ServiceCategory[] = ["Cuts", "Grooming", "Color", "Packages", "Styling"];

export function ServiceEditScreen() {
  const { theme } = useTheme();
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const { data: services } = useServices();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const existing = useMemo(
    () => (services || []).find((item) => item.id === route.params?.serviceId),
    [route.params?.serviceId, services]
  );

  const [name, setName] = useState("");
  const [category, setCategory] = useState<ServiceCategory>("Cuts");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [price, setPrice] = useState("0");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!existing) {
      return;
    }

    setName(existing.name);
    setCategory(existing.category);
    setDurationMinutes(String(existing.durationMinutes));
    setPrice((existing.price / 100).toFixed(2));
  }, [existing]);

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Service name is required");
      return;
    }

    const parsedDuration = Number.parseInt(durationMinutes, 10);
    const parsedPrice = Number.parseFloat(price);

    if (!Number.isFinite(parsedDuration) || !Number.isFinite(parsedPrice)) {
      setError("Enter a valid duration and price");
      return;
    }

    const payload = {
      name: name.trim(),
      category,
      durationMinutes: parsedDuration,
      price: Math.round(parsedPrice * 100),
      isActive: true,
    };

    setError("");

    if (existing) {
      await updateService.mutateAsync({ id: existing.id, data: payload });
    } else {
      await createService.mutateAsync(payload);
    }

    navigation.goBack();
  };

  return (
    <Screen>
      <Card>
        <TextInput label="Service Name" value={name} onChangeText={setName} />
        <Text style={[styles.label, { color: theme.colors.textDim }]}>CATEGORY</Text>
        <Card padded={false} style={{ marginBottom: 12 }}>
          {CATEGORIES.map((item, index) => (
            <Text
              key={item}
              onPress={() => setCategory(item)}
              style={[
                styles.categoryRow,
                {
                  color: item === category ? theme.colors.primary : theme.colors.text,
                  borderBottomColor: index < CATEGORIES.length - 1 ? theme.colors.border : "transparent",
                  borderBottomWidth: index < CATEGORIES.length - 1 ? StyleSheet.hairlineWidth : 0,
                },
              ]}
            >
              {item}
            </Text>
          ))}
        </Card>
        <TextInput
          label="Duration Minutes"
          value={durationMinutes}
          onChangeText={setDurationMinutes}
          keyboardType="number-pad"
        />
        <TextInput
          label="Price"
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
        />
        {error ? <Text style={[styles.error, { color: theme.colors.danger }]}>{error}</Text> : null}
        <Button
          label={existing ? "Save Changes" : "Create Service"}
          onPress={handleSave}
          loading={createService.isPending || updateService.isPending}
          fullWidth
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 10,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  categoryRow: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 13,
  },
  error: {
    fontSize: 12,
    marginBottom: 8,
    textAlign: "center",
  },
});
