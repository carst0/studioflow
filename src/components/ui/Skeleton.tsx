import React, { useEffect } from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import { useTheme } from "@/theme";

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width = "100%", height = 16, borderRadius = 6, style }: SkeletonProps) {
  const { theme } = useTheme();
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1200 }), -1, true);
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.3, 0.7]),
  }));

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: theme.colors.border,
        },
        animStyle,
        style,
      ]}
    />
  );
}

/** Pre-composed skeleton for a client list row */
export function ClientRowSkeleton() {
  return (
    <View style={skeletonStyles.clientRow}>
      <Skeleton width={36} height={36} borderRadius={18} />
      <View style={{ flex: 1, gap: 6 }}>
        <Skeleton width="60%" height={14} />
        <Skeleton width="35%" height={10} />
      </View>
      <View style={{ alignItems: "flex-end", gap: 6 }}>
        <Skeleton width={50} height={14} />
        <Skeleton width={70} height={10} />
      </View>
    </View>
  );
}

/** Pre-composed skeleton for a stat card */
export function StatCardSkeleton() {
  return (
    <View style={skeletonStyles.statCard}>
      <Skeleton width="50%" height={10} />
      <Skeleton width="40%" height={22} style={{ marginTop: 8 }} />
      <Skeleton width="60%" height={10} style={{ marginTop: 6 }} />
    </View>
  );
}

const skeletonStyles = StyleSheet.create({
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  statCard: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
});
