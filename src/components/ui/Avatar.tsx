import React from "react";
import { View, Text, Image, StyleSheet } from "react-native";
import { useTheme } from "@/theme";

interface AvatarProps {
  initials: string;
  color?: string;
  size?: number;
  imageUrl?: string | null;
}

export function Avatar({ initials, color, size = 36, imageUrl }: AvatarProps) {
  const { theme } = useTheme();
  const c = color || theme.colors.primary;

  if (imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: `${c}22`,
          borderColor: `${c}44`,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: Math.round(size * 0.3),
            color: c,
          },
        ]}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  text: {
    fontWeight: "500",
  },
  image: {
    resizeMode: "cover",
  },
});
