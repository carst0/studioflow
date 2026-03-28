import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { TextInput, Button, Toggle, Card } from "@/components/ui";
import { useClient, useCreateClient, useUpdateClient } from "@/hooks";
import { clientSchema, type ClientFormData } from "@/utils/schemas";
import type { ClientStackParamList } from "@/types";

type ScreenProps = NativeStackScreenProps<ClientStackParamList, "ClientEdit">;

export function ClientEditScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<ScreenProps["route"]>();
  const clientId = route.params?.clientId;
  const isEditMode = !!clientId;

  const { data: client } = useClient(clientId ?? "");
  const createClient = useCreateClient();
  const updateClient = useUpdateClient();

  const [doNotDisturb, setDoNotDisturb] = useState(false);
  const [noSms, setNoSms] = useState(false);
  const [noEmail, setNoEmail] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      notes: "",
      favoriteService: null,
    },
  });

  useEffect(() => {
    if (isEditMode && client) {
      reset({
        firstName: client.firstName,
        lastName: client.lastName,
        email: client.email,
        phone: client.phone,
        notes: client.notes,
        favoriteService: client.favoriteService,
      });
      setDoNotDisturb(client.contactPreferences.doNotDisturb);
      setNoSms(client.contactPreferences.noSms);
      setNoEmail(client.contactPreferences.noEmail);
    }
  }, [isEditMode, client, reset]);

  const onSubmit = async (data: ClientFormData) => {
    const payload = {
      ...data,
      contactPreferences: { doNotDisturb, noSms, noEmail },
    };

    if (isEditMode && clientId) {
      await updateClient.mutateAsync({ id: clientId, data: payload });
    } else {
      await createClient.mutateAsync(payload);
    }
    navigation.goBack();
  };

  const isSubmitting = createClient.isPending || updateClient.isPending;

  return (
    <Screen>
      <Card style={styles.section}>
        <Text style={[styles.sectionLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
          BASIC INFO
        </Text>

        <Controller
          control={control}
          name="firstName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label="First Name"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.firstName?.message}
              autoCapitalize="words"
            />
          )}
        />

        <Controller
          control={control}
          name="lastName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label="Last Name"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.lastName?.message}
              autoCapitalize="words"
            />
          )}
        />

        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label="Phone"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.phone?.message}
              keyboardType="phone-pad"
            />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label="Email"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          )}
        />

        <Controller
          control={control}
          name="notes"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label="Notes"
              value={value ?? ""}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.notes?.message}
              multiline
              numberOfLines={3}
            />
          )}
        />
      </Card>

      <Card style={styles.section}>
        <Text style={[styles.sectionLabel, theme.typography.caption, { color: theme.colors.textDim }]}>
          CONTACT PREFERENCES
        </Text>

        {[
          { label: "Do Not Disturb", value: doNotDisturb, setter: setDoNotDisturb, color: theme.colors.danger },
          { label: "No SMS", value: noSms, setter: setNoSms, color: theme.colors.warning },
          { label: "No Email", value: noEmail, setter: setNoEmail, color: theme.colors.warning },
        ].map((pref, i) => (
          <View
            key={pref.label}
            style={[
              styles.prefRow,
              { borderBottomColor: i < 2 ? theme.colors.border : "transparent" },
            ]}
          >
            <Text
              style={{
                fontSize: 12,
                color: pref.value ? pref.color : theme.colors.text,
              }}
            >
              {pref.label}
            </Text>
            <Toggle
              value={pref.value}
              onValueChange={pref.setter}
              activeColor={pref.color}
            />
          </View>
        ))}
      </Card>

      <Button
        label={isEditMode ? "Save Changes" : "Create Client"}
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
        disabled={isSubmitting}
        fullWidth
        size="lg"
        style={styles.submitBtn}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 12,
  },
  sectionLabel: {
    marginBottom: 12,
  },
  prefRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  submitBtn: {
    marginTop: 16,
  },
});
