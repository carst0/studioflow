import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { reportAppError } from "@/utils/errorReporting";

interface BoundaryProps {
  children: React.ReactNode;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  backgroundColor: string;
  accentColor: string;
}

interface BoundaryState {
  hasError: boolean;
}

class Boundary extends React.Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    void reportAppError(error, {
      fatal: false,
      componentStack: info.componentStack ?? undefined,
      tags: { boundary: "root" },
    });
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={[styles.container, { backgroundColor: this.props.backgroundColor }]}>
        <Text style={[styles.title, { color: this.props.textColor }]}>Something went wrong</Text>
        <Text style={[styles.subtitle, { color: this.props.mutedTextColor }]}>
          The app hit an unexpected error. We logged it so it can be investigated.
        </Text>
        <Pressable
          onPress={this.handleRetry}
          style={[
            styles.button,
            {
              borderColor: this.props.borderColor,
              backgroundColor: this.props.accentColor,
            },
          ]}
        >
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}

export function AppErrorBoundary({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();

  return (
    <Boundary
      textColor={theme.colors.text}
      mutedTextColor={theme.colors.textMuted}
      borderColor={theme.colors.border}
      backgroundColor={theme.colors.background}
      accentColor={theme.colors.primary}
    >
      {children}
    </Boundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
  },
  subtitle: {
    marginTop: 12,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  button: {
    marginTop: 20,
    minWidth: 140,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  buttonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
