import React, { useEffect } from "react";
import { Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  runOnJS,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { useAppDispatch, useAppSelector } from "@/store";
import { dismissToast } from "@/store/slices/uiSlice";

const DURATION = 3000;

export function Toast() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const toast = useAppSelector((s) => s.ui.toast);
  const translateY = useSharedValue(-100);

  useEffect(() => {
    if (toast) {
      translateY.value = withTiming(0, { duration: 250 });
      // Auto dismiss
      translateY.value = withDelay(
        DURATION,
        withTiming(-100, { duration: 250 }, () => {
          runOnJS(dispatch)(dismissToast());
        })
      );
    }
  }, [toast]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!toast) return null;

  const bgColor =
    toast.type === "success"
      ? theme.colors.success
      : toast.type === "error"
      ? theme.colors.danger
      : theme.colors.info;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          top: insets.top + 8,
          backgroundColor: bgColor,
          borderRadius: theme.radius.md,
        },
        animStyle,
      ]}
    >
      <Text style={styles.text}>{toast.message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    zIndex: 9999,
  },
  text: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
  },
});
