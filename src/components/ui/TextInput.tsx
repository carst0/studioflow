import React from "react";
import { View, Text, TextInput as RNTextInput, StyleSheet, TextInputProps as RNTextInputProps } from "react-native";
import { useTheme } from "@/theme";

interface TextInputProps extends Omit<RNTextInputProps, "style"> {
  label?: string;
  error?: string;
  hint?: string;
}

export function TextInput({ label, error, hint, ...props }: TextInputProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, theme.typography.caption, { color: theme.colors.textDim }]}>
          {label.toUpperCase()}
        </Text>
      )}
      <RNTextInput
        placeholderTextColor={theme.colors.inputPlaceholder}
        {...props}
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.inputBackground,
            borderColor: error ? theme.colors.danger : theme.colors.inputBorder,
            color: theme.colors.inputText,
            borderRadius: theme.radius.sm,
          },
        ]}
      />
      {error && (
        <Text style={[styles.errorText, { color: theme.colors.danger }]}>{error}</Text>
      )}
      {hint && !error && (
        <Text style={[styles.hintText, { color: theme.colors.textDim }]}>{hint}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  label: {
    marginBottom: 4,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  errorText: {
    fontSize: 11,
    marginTop: 4,
  },
  hintText: {
    fontSize: 11,
    marginTop: 4,
  },
});
