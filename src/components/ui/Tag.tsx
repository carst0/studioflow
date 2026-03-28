import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { tagColors } from "@/theme";

interface TagProps {
  label: string;
  color?: string;
  backgroundColor?: string;
  onRemove?: () => void;
  onPress?: () => void;
  size?: "sm" | "md";
}

export function Tag({ label, color, backgroundColor, onRemove, onPress, size = "sm" }: TagProps) {
  const tagStyle = tagColors[label];
  const c = color || tagStyle?.color || "#8C7B64";
  const bg = backgroundColor || tagStyle?.bg || "#8C7B6418";
  const fontSize = size === "sm" ? 10 : 12;
  const paddingV = size === "sm" ? 2 : 4;
  const paddingH = size === "sm" ? 7 : 10;

  const content = (
    <View style={[styles.container, { backgroundColor: bg, paddingVertical: paddingV, paddingHorizontal: paddingH }]}>
      <Text style={[styles.label, { color: c, fontSize }]}>{label}</Text>
      {onRemove && (
        <Pressable onPress={onRemove} hitSlop={8} style={styles.removeBtn}>
          <Text style={[styles.removeText, { color: c }]}>×</Text>
        </Pressable>
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress}>{content}</Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    gap: 3,
  },
  label: {
    fontWeight: "500",
  },
  removeBtn: {
    marginLeft: 1,
  },
  removeText: {
    fontSize: 13,
    opacity: 0.7,
  },
});
