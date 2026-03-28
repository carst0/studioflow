import React, { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "@/theme";
import { TextInput, Button } from "@/components/ui";
import { useAppDispatch } from "@/store";
import { login } from "@/store/slices/authSlice";
import type { AuthStackParamList } from "@/types";

type Nav = NativeStackNavigationProp<AuthStackParamList, "Login">;

export function LoginScreen() {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Nav>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!email || !password) {
      setError("Please enter your email and password");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await dispatch(login({ email, password })).unwrap();
    } catch (e: any) {
      setError(e.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.content}>
        {/* Brand */}
        <View style={styles.brand}>
          <View style={[styles.logo, { backgroundColor: theme.colors.primary }]}>
            <Text style={styles.logoText}>S</Text>
          </View>
          <Text style={[theme.typography.h1, { color: theme.colors.text, marginTop: 12 }]}>
            Studioflow
          </Text>
          <Text style={[styles.tagline, { color: theme.colors.textMuted }]}>
            Your studio, streamlined
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
          />
          {error ? (
            <Text style={[styles.errorText, { color: theme.colors.danger }]}>{error}</Text>
          ) : null}
          <Button
            label="Sign In"
            onPress={handleLogin}
            loading={loading}
            fullWidth
            size="lg"
            style={{ marginTop: 8 }}
          />
        </View>

        <Pressable onPress={() => navigation.navigate("Signup")}>
          <Text style={[styles.footerText, { color: theme.colors.textDim }]}>
            Don't have an account?{" "}
            <Text style={{ color: theme.colors.primary, fontWeight: "500" }}>Sign up</Text>
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  brand: {
    alignItems: "center",
    marginBottom: 40,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
  },
  tagline: {
    fontSize: 14,
    marginTop: 4,
  },
  form: {
    marginBottom: 24,
  },
  errorText: {
    fontSize: 12,
    textAlign: "center",
    marginBottom: 8,
  },
  footerText: {
    fontSize: 13,
    textAlign: "center",
  },
});
