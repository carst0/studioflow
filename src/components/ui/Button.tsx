import React from "react";
import { Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from "react-native";
import { useTheme } from "@/theme";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  fullWidth = false,
  icon,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const { theme } = useTheme();

  const containerStyles: Record<ButtonVariant, ViewStyle> = {
    primary: {
      backgroundColor: theme.colors.buttonPrimary,
      borderWidth: 0,
    },
    secondary: {
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
    },
    outline: {
      backgroundColor: "transparent",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
    },
    ghost: {
      backgroundColor: "transparent",
      borderWidth: 0,
    },
    danger: {
      backgroundColor: theme.colors.danger,
      borderWidth: 0,
    },
  };

  const textStyles: Record<ButtonVariant, TextStyle> = {
    primary: { color: theme.colors.buttonPrimaryText },
    secondary: { color: theme.colors.text },
    outline: { color: theme.colors.textMuted },
    ghost: { color: theme.colors.primary },
    danger: { color: "#fff" },
  };

  const sizeStyles: Record<ButtonSize, { paddingV: number; paddingH: number; fontSize: number; radius: number }> = {
    sm: { paddingV: 6, paddingH: 12, fontSize: 11, radius: theme.radius.sm },
    md: { paddingV: 10, paddingH: 16, fontSize: 13, radius: theme.radius.sm },
    lg: { paddingV: 14, paddingH: 20, fontSize: 15, radius: theme.radius.md },
  };

  const s = sizeStyles[size];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.container,
        containerStyles[variant],
        {
          paddingVertical: s.paddingV,
          paddingHorizontal: s.paddingH,
          borderRadius: s.radius,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          width: fullWidth ? "100%" : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textStyles[variant].color} />
      ) : (
        <>
          {icon}
          <Text style={[styles.label, textStyles[variant], { fontSize: s.fontSize }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  label: {
    fontWeight: "500",
  },
});
