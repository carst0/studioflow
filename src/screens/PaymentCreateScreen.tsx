import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, TextInput } from "@/components/ui";
import { useClients, useCreatePayment, useServices } from "@/hooks";
import type { PaymentMethod, PaymentsStackParamList } from "@/types";

type Route = RouteProp<PaymentsStackParamList, "PaymentCreate">;
type Nav = NativeStackNavigationProp<PaymentsStackParamList, "PaymentCreate">;

const METHODS: PaymentMethod[] = ["card", "cash", "apple_pay", "google_pay", "ach"];

export function PaymentCreateScreen() {
  const { theme } = useTheme();
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const { data: clients } = useClients();
  const { data: services } = useServices();
  const createPayment = useCreatePayment();
  const [clientId, setClientId] = useState(route.params?.clientId || "");
  const [serviceId, setServiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [tip, setTip] = useState("0");
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [error, setError] = useState("");
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [showServicePicker, setShowServicePicker] = useState(false);

  const selectedClient = (clients || []).find((item) => item.id === clientId);
  const selectedService = (services || []).find((item) => item.id === serviceId);

  const amountInCents = useMemo(() => {
    const parsed = Number.parseFloat(amount);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
  }, [amount]);

  const tipInCents = useMemo(() => {
    const parsed = Number.parseFloat(tip);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
  }, [tip]);

  const handleSubmit = async () => {
    if (!clientId || !serviceId || amountInCents <= 0) {
      setError("Choose a client, a service, and a valid amount");
      return;
    }

    setError("");

    await createPayment.mutateAsync({
      clientId,
      serviceId,
      amount: amountInCents,
      tip: tipInCents,
      method,
      status: "paid",
      paidAt: new Date().toISOString(),
    });

    navigation.goBack();
  };

  if (!clients?.length || !services?.length) {
    return (
      <Screen>
        <EmptyState
          title="Missing setup data"
          description="You need at least one client and one service before creating an invoice."
          actionLabel="Back"
          onAction={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>CLIENT</Text>
        <Pressable style={[styles.selector, { borderColor: theme.colors.border }]} onPress={() => setShowClientPicker(true)}>
          <Text style={{ color: selectedClient ? theme.colors.text : theme.colors.textMuted }}>
            {selectedClient ? `${selectedClient.firstName} ${selectedClient.lastName}` : "Select client"}
          </Text>
        </Pressable>
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>SERVICE</Text>
        <Pressable style={[styles.selector, { borderColor: theme.colors.border }]} onPress={() => setShowServicePicker(true)}>
          <Text style={{ color: selectedService ? theme.colors.text : theme.colors.textMuted }}>
            {selectedService ? selectedService.name : "Select service"}
          </Text>
        </Pressable>
        {selectedService ? (
          <Button
            label="Use service price"
            variant="ghost"
            onPress={() => setAmount((selectedService.price / 100).toFixed(2))}
            style={{ marginTop: 6 }}
          />
        ) : null}
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <TextInput
          label="Amount"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        <TextInput
          label="Tip"
          value={tip}
          onChangeText={setTip}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        <Text style={[styles.label, { color: theme.colors.textDim }]}>METHOD</Text>
        <View style={styles.methodRow}>
          {METHODS.map((item) => {
            const isActive = item === method;
            return (
              <Pressable
                key={item}
                onPress={() => setMethod(item)}
                style={[
                  styles.methodChip,
                  {
                    borderColor: isActive ? theme.colors.primary : theme.colors.border,
                    backgroundColor: isActive ? `${theme.colors.primary}18` : "transparent",
                  },
                ]}
              >
                <Text style={{ color: isActive ? theme.colors.primary : theme.colors.textMuted, fontSize: 11 }}>
                  {item.replace("_", " ")}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {error ? <Text style={[styles.error, { color: theme.colors.danger }]}>{error}</Text> : null}

      <Button
        label="Create Invoice"
        onPress={handleSubmit}
        loading={createPayment.isPending}
        fullWidth
      />

      <Modal visible={showClientPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <Text style={[theme.typography.h3, { color: theme.colors.text, marginBottom: 12 }]}>Choose client</Text>
            <ScrollView>
              {(clients || []).map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setClientId(item.id);
                    setShowClientPicker(false);
                  }}
                  style={[styles.optionRow, { borderBottomColor: theme.colors.border }]}
                >
                  <Text style={{ color: theme.colors.text }}>{item.firstName} {item.lastName}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Button label="Close" variant="ghost" onPress={() => setShowClientPicker(false)} />
          </View>
        </View>
      </Modal>

      <Modal visible={showServicePicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <Text style={[theme.typography.h3, { color: theme.colors.text, marginBottom: 12 }]}>Choose service</Text>
            <ScrollView>
              {(services || []).map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setServiceId(item.id);
                    setShowServicePicker(false);
                    setAmount((item.price / 100).toFixed(2));
                  }}
                  style={[styles.optionRow, { borderBottomColor: theme.colors.border }]}
                >
                  <Text style={{ color: theme.colors.text }}>{item.name}</Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    {item.durationMinutes} min · ${(item.price / 100).toFixed(2)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Button label="Close" variant="ghost" onPress={() => setShowServicePicker(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 10,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  selector: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  methodRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  methodChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 18,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  error: {
    fontSize: 12,
    textAlign: "center",
    marginBottom: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  modalSheet: {
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "70%",
  },
  optionRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
