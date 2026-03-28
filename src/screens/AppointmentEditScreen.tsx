import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
  Alert,
  FlatList,
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { TextInput, Button } from "@/components/ui";
import {
  useAppointment,
  useClients,
  useServices,
  useCreateAppointment,
  useUpdateAppointment,
} from "@/hooks";
import { appointmentSchema, type AppointmentFormData } from "@/utils/schemas";
import { addDays, addMinutes, format, parseISO, startOfDay } from "date-fns";
import type { CalendarStackParamList } from "@/types";

type EditRoute = RouteProp<CalendarStackParamList, "AppointmentEdit">;

const DATE_OPTION_COUNT = 90;
const TIME_INTERVAL_MINUTES = 15;
const START_HOUR = 6;
const END_HOUR = 21;
const WHEEL_ITEM_HEIGHT = 52;
const WHEEL_VISIBLE_ROWS = 5;

function buildDefaultDateTime() {
  const now = new Date();
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  const roundedMinutes = Math.ceil(totalMinutes / TIME_INTERVAL_MINUTES) * TIME_INTERVAL_MINUTES;
  now.setHours(Math.floor(roundedMinutes / 60), roundedMinutes % 60, 0, 0);

  return {
    date: format(now, "yyyy-MM-dd"),
    time: format(now, "HH:mm"),
  };
}

function formatDateOptionLabel(date: Date) {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const value = startOfDay(date);

  if (value.getTime() === today.getTime()) {
    return "Today";
  }

  if (value.getTime() === tomorrow.getTime()) {
    return "Tomorrow";
  }

  return format(date, "EEE");
}

export function AppointmentEditScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { params } = useRoute<EditRoute>();
  const isEdit = !!params?.appointmentId;

  const { data: existingAppt } = useAppointment(params?.appointmentId ?? "");
  const { data: clients } = useClients({ pageSize: 100 });
  const { data: services } = useServices();
  const createMutation = useCreateAppointment();
  const updateMutation = useUpdateAppointment();

  const [clientModalVisible, setClientModalVisible] = useState(false);
  const [serviceModalVisible, setServiceModalVisible] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [draftDateIndex, setDraftDateIndex] = useState(0);
  const [draftTimeIndex, setDraftTimeIndex] = useState(0);
  const defaultDateTime = useMemo(() => buildDefaultDateTime(), []);
  const dateListRef = useRef<FlatList<Date>>(null);
  const timeListRef = useRef<FlatList<{ value: string; label: string }>>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      clientId: params?.clientId ?? "",
      serviceId: "",
      date: defaultDateTime.date,
      time: defaultDateTime.time,
      notes: "",
    },
  });

  const selectedClientId = watch("clientId");
  const selectedServiceId = watch("serviceId");
  const selectedDateValue = watch("date");
  const selectedTimeValue = watch("time");

  useEffect(() => {
    if (isEdit && existingAppt) {
      const appt = existingAppt as any;
      const start = parseISO(appt.startsAt);
      reset({
        clientId: appt.clientId ?? appt.client?.id ?? "",
        serviceId: appt.serviceId ?? appt.service?.id ?? "",
        date: format(start, "yyyy-MM-dd"),
        time: format(start, "HH:mm"),
        notes: appt.notes ?? "",
      });
    }
  }, [isEdit, existingAppt, reset]);

  const selectedClient = useMemo(() => {
    if (!clients || !selectedClientId) return null;
    return (clients as any[]).find((c: any) => c.id === selectedClientId) ?? null;
  }, [clients, selectedClientId]);

  const selectedService = useMemo(() => {
    if (!services || !selectedServiceId) return null;
    return (services as any[]).find((s: any) => s.id === selectedServiceId) ?? null;
  }, [services, selectedServiceId]);

  const filteredClients = useMemo(() => {
    if (!clients) return [];
    const q = clientSearch.toLowerCase();
    if (!q) return clients as any[];
    return (clients as any[]).filter(
      (c: any) =>
        c.firstName?.toLowerCase().includes(q) ||
        c.lastName?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.phone?.includes(q),
    );
  }, [clients, clientSearch]);

  const dateOptions = useMemo(() => {
    const today = startOfDay(new Date());
    const existingDate =
      isEdit && existingAppt
        ? startOfDay(parseISO((existingAppt as any).startsAt))
        : today;
    const startDate = existingDate.getTime() < today.getTime() ? existingDate : today;

    return Array.from({ length: DATE_OPTION_COUNT }, (_, index) => addDays(startDate, index));
  }, [existingAppt, isEdit]);

  const timeOptions = useMemo(() => {
    const start = new Date();
    start.setHours(START_HOUR, 0, 0, 0);

    const optionCount = ((END_HOUR - START_HOUR) * 60) / TIME_INTERVAL_MINUTES + 1;
    return Array.from({ length: optionCount }, (_, index) => {
      const time = addMinutes(start, index * TIME_INTERVAL_MINUTES);
      return {
        value: format(time, "HH:mm"),
        label: format(time, "h:mm a"),
      };
    });
  }, []);

  const selectedDateIndex = useMemo(() => {
    const index = dateOptions.findIndex((option) => format(option, "yyyy-MM-dd") === selectedDateValue);
    return index >= 0 ? index : 0;
  }, [dateOptions, selectedDateValue]);

  const selectedTimeIndex = useMemo(() => {
    const index = timeOptions.findIndex((option) => option.value === selectedTimeValue);
    return index >= 0 ? index : 0;
  }, [timeOptions, selectedTimeValue]);

  useEffect(() => {
    if (datePickerVisible) {
      setDraftDateIndex(selectedDateIndex);
      setTimeout(() => {
        dateListRef.current?.scrollToOffset({
          offset: selectedDateIndex * WHEEL_ITEM_HEIGHT,
          animated: false,
        });
      }, 0);
    }
  }, [datePickerVisible, selectedDateIndex]);

  useEffect(() => {
    if (timePickerVisible) {
      setDraftTimeIndex(selectedTimeIndex);
      setTimeout(() => {
        timeListRef.current?.scrollToOffset({
          offset: selectedTimeIndex * WHEEL_ITEM_HEIGHT,
          animated: false,
        });
      }, 0);
    }
  }, [timePickerVisible, selectedTimeIndex]);

  const selectedDateDisplay = useMemo(() => {
    const selected = dateOptions[selectedDateIndex];
    return selected ? `${formatDateOptionLabel(selected)}, ${format(selected, "MMM d")}` : "Select date";
  }, [dateOptions, selectedDateIndex]);

  const selectedTimeDisplay = useMemo(() => {
    return timeOptions[selectedTimeIndex]?.label ?? "Select time";
  }, [selectedTimeIndex, timeOptions]);

  const wheelSpacerHeight = WHEEL_ITEM_HEIGHT * Math.floor(WHEEL_VISIBLE_ROWS / 2);

  const handleWheelMomentumEnd = (
    offsetY: number,
    itemCount: number,
    onChange: (index: number) => void,
  ) => {
    const rawIndex = Math.round(offsetY / WHEEL_ITEM_HEIGHT);
    const nextIndex = Math.max(0, Math.min(itemCount - 1, rawIndex));
    onChange(nextIndex);
  };

  const onSubmit = async (data: AppointmentFormData) => {
    const startsAt = new Date(`${data.date}T${data.time}:00`).toISOString();
    const durationMinutes = selectedService?.durationMinutes ?? 30;

    const payload = {
      clientId: data.clientId,
      serviceId: data.serviceId,
      startsAt,
      durationMinutes,
      notes: data.notes ?? "",
    };

    try {
      if (isEdit && params.appointmentId) {
        await updateMutation.mutateAsync({
          id: params.appointmentId,
          data: payload as any,
        });
      } else {
        await createMutation.mutateAsync(payload as any);
      }
      navigation.goBack();
    } catch {
      Alert.alert("Error", "Could not save appointment.");
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <Screen>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        {isEdit ? "Edit Appointment" : "New Appointment"}
      </Text>

      {/* Client picker */}
      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>CLIENT</Text>
        <Pressable
          onPress={() => setClientModalVisible(true)}
          style={[
            styles.pickerBtn,
            {
              backgroundColor: theme.colors.inputBackground,
              borderColor: errors.clientId ? theme.colors.danger : theme.colors.inputBorder,
              borderRadius: theme.radius.sm,
            },
          ]}
        >
          <Text
            style={{
              color: selectedClient ? theme.colors.inputText : theme.colors.inputPlaceholder,
              fontSize: 13,
            }}
          >
            {selectedClient
              ? `${selectedClient.firstName} ${selectedClient.lastName}`
              : "Select client…"}
          </Text>
        </Pressable>
        {errors.clientId && (
          <Text style={[styles.errorText, { color: theme.colors.danger }]}>
            {errors.clientId.message}
          </Text>
        )}
      </View>

      {/* Service picker */}
      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>SERVICE</Text>
        <Pressable
          onPress={() => setServiceModalVisible(true)}
          style={[
            styles.pickerBtn,
            {
              backgroundColor: theme.colors.inputBackground,
              borderColor: errors.serviceId ? theme.colors.danger : theme.colors.inputBorder,
              borderRadius: theme.radius.sm,
            },
          ]}
        >
          <Text
            style={{
              color: selectedService ? theme.colors.inputText : theme.colors.inputPlaceholder,
              fontSize: 13,
            }}
          >
            {selectedService
              ? `${selectedService.name} (${selectedService.durationMinutes} min – $${(selectedService.price / 100).toFixed(2)})`
              : "Select service…"}
          </Text>
        </Pressable>
        {errors.serviceId && (
          <Text style={[styles.errorText, { color: theme.colors.danger }]}>
            {errors.serviceId.message}
          </Text>
        )}
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>DATE</Text>
        <Pressable
          onPress={() => setDatePickerVisible(true)}
          style={[
            styles.pickerBtn,
            {
              backgroundColor: theme.colors.inputBackground,
              borderColor: errors.date ? theme.colors.danger : theme.colors.inputBorder,
              borderRadius: theme.radius.sm,
            },
          ]}
        >
          <Text style={{ color: theme.colors.inputText, fontSize: 13 }}>
            {selectedDateDisplay}
          </Text>
          <Text style={{ color: theme.colors.textDim, fontSize: 16 }}>›</Text>
        </Pressable>
        {errors.date && (
          <Text style={[styles.errorText, { color: theme.colors.danger }]}>
            {errors.date.message}
          </Text>
        )}
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.colors.textDim }]}>TIME</Text>
        <Pressable
          onPress={() => setTimePickerVisible(true)}
          style={[
            styles.pickerBtn,
            {
              backgroundColor: theme.colors.inputBackground,
              borderColor: errors.time ? theme.colors.danger : theme.colors.inputBorder,
              borderRadius: theme.radius.sm,
            },
          ]}
        >
          <Text style={{ color: theme.colors.inputText, fontSize: 13 }}>
            {selectedTimeDisplay}
          </Text>
          <Text style={{ color: theme.colors.textDim, fontSize: 16 }}>›</Text>
        </Pressable>
        {errors.time && (
          <Text style={[styles.errorText, { color: theme.colors.danger }]}>
            {errors.time.message}
          </Text>
        )}
      </View>

      {/* Notes */}
      <Controller
        control={control}
        name="notes"
        render={({ field: { onChange, value } }) => (
          <TextInput
            label="Notes"
            placeholder="Optional notes…"
            value={value ?? ""}
            onChangeText={onChange}
            multiline
            numberOfLines={3}
            error={errors.notes?.message}
          />
        )}
      />

      <Button
        label={isEdit ? "Update Appointment" : "Book Appointment"}
        onPress={handleSubmit(onSubmit)}
        loading={isSaving}
        disabled={isSaving}
        fullWidth
        size="lg"
        style={{ marginTop: 8 }}
      />

      {/* ─── Client selection modal ─── */}
      <Modal visible={clientModalVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.45)" }]}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Select Client</Text>
              <Pressable onPress={() => setClientModalVisible(false)}>
                <Text style={{ color: theme.colors.primary, fontSize: 14, fontWeight: "500" }}>
                  Close
                </Text>
              </Pressable>
            </View>
            <TextInput
              placeholder="Search clients…"
              value={clientSearch}
              onChangeText={setClientSearch}
            />
            <ScrollView style={{ maxHeight: 340 }}>
              {filteredClients.map((client: any) => (
                <Pressable
                  key={client.id}
                  onPress={() => {
                    setValue("clientId", client.id, { shouldValidate: true });
                    setClientModalVisible(false);
                    setClientSearch("");
                  }}
                  style={[
                    styles.modalRow,
                    {
                      borderBottomColor: theme.colors.border,
                      backgroundColor:
                        client.id === selectedClientId
                          ? `${theme.colors.primary}12`
                          : "transparent",
                    },
                  ]}
                >
                  <Text style={[styles.modalRowPrimary, { color: theme.colors.text }]}>
                    {client.firstName} {client.lastName}
                  </Text>
                  <Text style={[styles.modalRowSecondary, { color: theme.colors.textDim }]}>
                    {client.phone || client.email}
                  </Text>
                </Pressable>
              ))}
              {filteredClients.length === 0 && (
                <Text style={[styles.emptyText, { color: theme.colors.textMuted }]}>
                  No clients found
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─── Service selection modal ─── */}
      <Modal visible={serviceModalVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.45)" }]}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Select Service</Text>
              <Pressable onPress={() => setServiceModalVisible(false)}>
                <Text style={{ color: theme.colors.primary, fontSize: 14, fontWeight: "500" }}>
                  Close
                </Text>
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 340 }}>
              {(services as any[] | undefined)?.map((svc: any) => (
                <Pressable
                  key={svc.id}
                  onPress={() => {
                    setValue("serviceId", svc.id, { shouldValidate: true });
                    setServiceModalVisible(false);
                  }}
                  style={[
                    styles.modalRow,
                    {
                      borderBottomColor: theme.colors.border,
                      backgroundColor:
                        svc.id === selectedServiceId
                          ? `${theme.colors.primary}12`
                          : "transparent",
                    },
                  ]}
                >
                  <Text style={[styles.modalRowPrimary, { color: theme.colors.text }]}>
                    {svc.name}
                  </Text>
                  <Text style={[styles.modalRowSecondary, { color: theme.colors.textDim }]}>
                    {svc.durationMinutes} min  •  ${(svc.price / 100).toFixed(2)}
                  </Text>
                </Pressable>
              ))}
              {(!services || (services as any[]).length === 0) && (
                <Text style={[styles.emptyText, { color: theme.colors.textMuted }]}>
                  No services found
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={datePickerVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.45)" }]}>
          <View
            style={[
              styles.wheelSheet,
              { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setDatePickerVisible(false)}>
                <Text style={{ color: theme.colors.textMuted, fontSize: 14, fontWeight: "500" }}>
                  Cancel
                </Text>
              </Pressable>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Pick Date</Text>
              <Pressable
                onPress={() => {
                  const value = format(dateOptions[draftDateIndex], "yyyy-MM-dd");
                  setValue("date", value, { shouldValidate: true });
                  setDatePickerVisible(false);
                }}
              >
                <Text style={{ color: theme.colors.primary, fontSize: 14, fontWeight: "600" }}>
                  Done
                </Text>
              </Pressable>
            </View>

            <View style={styles.wheelContainer}>
              <View
                pointerEvents="none"
                style={[
                  styles.wheelHighlight,
                  {
                    top: wheelSpacerHeight,
                    height: WHEEL_ITEM_HEIGHT,
                    borderColor: theme.colors.border,
                    backgroundColor: `${theme.colors.primary}10`,
                  },
                ]}
              />
              <FlatList
                ref={dateListRef}
                data={dateOptions}
                keyExtractor={(item) => item.toISOString()}
                showsVerticalScrollIndicator={false}
                snapToInterval={WHEEL_ITEM_HEIGHT}
                decelerationRate="fast"
                contentContainerStyle={{ paddingVertical: wheelSpacerHeight }}
                getItemLayout={(_, index) => ({
                  length: WHEEL_ITEM_HEIGHT,
                  offset: WHEEL_ITEM_HEIGHT * index,
                  index,
                })}
                onMomentumScrollEnd={(event) =>
                  handleWheelMomentumEnd(
                    event.nativeEvent.contentOffset.y,
                    dateOptions.length,
                    setDraftDateIndex,
                  )
                }
                renderItem={({ item, index }) => {
                  const isSelected = index === draftDateIndex;
                  return (
                    <Pressable
                      onPress={() => {
                        setDraftDateIndex(index);
                        dateListRef.current?.scrollToOffset({
                          offset: index * WHEEL_ITEM_HEIGHT,
                          animated: true,
                        });
                      }}
                      style={[styles.wheelRow, { height: WHEEL_ITEM_HEIGHT }]}
                    >
                      <Text
                        style={[
                          styles.wheelPrimary,
                          {
                            color: isSelected ? theme.colors.text : theme.colors.textMuted,
                            fontSize: isSelected ? 17 : 15,
                          },
                        ]}
                      >
                        {formatDateOptionLabel(item)}
                      </Text>
                      <Text
                        style={[
                          styles.wheelSecondary,
                          { color: isSelected ? theme.colors.primary : theme.colors.textDim },
                        ]}
                      >
                        {format(item, "MMMM d")}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={timePickerVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.45)" }]}>
          <View
            style={[
              styles.wheelSheet,
              { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setTimePickerVisible(false)}>
                <Text style={{ color: theme.colors.textMuted, fontSize: 14, fontWeight: "500" }}>
                  Cancel
                </Text>
              </Pressable>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Pick Time</Text>
              <Pressable
                onPress={() => {
                  setValue("time", timeOptions[draftTimeIndex].value, { shouldValidate: true });
                  setTimePickerVisible(false);
                }}
              >
                <Text style={{ color: theme.colors.primary, fontSize: 14, fontWeight: "600" }}>
                  Done
                </Text>
              </Pressable>
            </View>

            <View style={styles.wheelContainer}>
              <View
                pointerEvents="none"
                style={[
                  styles.wheelHighlight,
                  {
                    top: wheelSpacerHeight,
                    height: WHEEL_ITEM_HEIGHT,
                    borderColor: theme.colors.border,
                    backgroundColor: `${theme.colors.primary}10`,
                  },
                ]}
              />
              <FlatList
                ref={timeListRef}
                data={timeOptions}
                keyExtractor={(item) => item.value}
                showsVerticalScrollIndicator={false}
                snapToInterval={WHEEL_ITEM_HEIGHT}
                decelerationRate="fast"
                contentContainerStyle={{ paddingVertical: wheelSpacerHeight }}
                getItemLayout={(_, index) => ({
                  length: WHEEL_ITEM_HEIGHT,
                  offset: WHEEL_ITEM_HEIGHT * index,
                  index,
                })}
                onMomentumScrollEnd={(event) =>
                  handleWheelMomentumEnd(
                    event.nativeEvent.contentOffset.y,
                    timeOptions.length,
                    setDraftTimeIndex,
                  )
                }
                renderItem={({ item, index }) => {
                  const isSelected = index === draftTimeIndex;
                  return (
                    <Pressable
                      onPress={() => {
                        setDraftTimeIndex(index);
                        timeListRef.current?.scrollToOffset({
                          offset: index * WHEEL_ITEM_HEIGHT,
                          animated: true,
                        });
                      }}
                      style={[styles.wheelRow, { height: WHEEL_ITEM_HEIGHT }]}
                    >
                      <Text
                        style={[
                          styles.wheelPrimary,
                          {
                            color: isSelected ? theme.colors.text : theme.colors.textMuted,
                            fontSize: isSelected ? 17 : 15,
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 20,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  pickerBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  errorText: {
    fontSize: 11,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    paddingBottom: 32,
    maxHeight: "70%",
  },
  wheelSheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  wheelContainer: {
    height: WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ROWS,
    position: "relative",
  },
  wheelHighlight: {
    position: "absolute",
    left: 0,
    right: 0,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    zIndex: 1,
  },
  wheelRow: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  wheelPrimary: {
    fontWeight: "600",
  },
  wheelSecondary: {
    fontSize: 12,
  },
  modalRow: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalRowPrimary: {
    fontSize: 14,
    fontWeight: "500",
  },
  modalRowSecondary: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyText: {
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 24,
  },
});
