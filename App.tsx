import "react-native-reanimated";
import React, { useCallback, useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Provider as ReduxProvider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as SplashScreen from "expo-splash-screen";
import * as Font from "expo-font";
import * as SecureStore from "expo-secure-store";

import { store } from "./src/store";
import {
  setTokens,
  fetchCurrentUser,
  resetSession,
  setBootstrapError,
  setLoading,
} from "./src/store/slices/authSlice";
import { ThemeProvider } from "./src/theme";
import { configureApiAuth, ApiClientError } from "./src/api";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { Toast } from "./src/components/ui/Toast";
import { AppErrorBoundary } from "./src/components/system/AppErrorBoundary";
import { NetworkBanner } from "./src/components/system/NetworkBanner";
import { AppStartupErrorScreen } from "./src/components/system/AppStartupErrorScreen";
import { APP_CONFIG } from "./src/config/app";
import { reportAppError } from "./src/utils/errorReporting";
import { trackEvent } from "./src/utils/analytics";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

configureApiAuth({
  getToken: () => SecureStore.getItemAsync(APP_CONFIG.auth.tokenKey),
  setToken: async (token) => {
    if (token) {
      await SecureStore.setItemAsync(APP_CONFIG.auth.tokenKey, token);
    } else {
      await SecureStore.deleteItemAsync(APP_CONFIG.auth.tokenKey);
    }
  },
  getRefreshToken: () => SecureStore.getItemAsync(APP_CONFIG.auth.refreshTokenKey),
  setRefreshToken: async (token) => {
    if (token) {
      await SecureStore.setItemAsync(APP_CONFIG.auth.refreshTokenKey, token);
    } else {
      await SecureStore.deleteItemAsync(APP_CONFIG.auth.refreshTokenKey);
    }
  },
  onTokenRefreshFailed: () => {
    void Promise.all([
      SecureStore.deleteItemAsync(APP_CONFIG.auth.tokenKey),
      SecureStore.deleteItemAsync(APP_CONFIG.auth.refreshTokenKey),
    ]).finally(() => {
      store.dispatch(resetSession());
    });
  },
});

export default function App() {
  const [fontsLoaded, setFontsLoaded] = React.useState(false);
  const [startupError, setStartupError] = React.useState<string | null>(null);
  const [bootstrapAttempt, setBootstrapAttempt] = React.useState(0);

  useEffect(() => {
    const globalScope = globalThis as typeof globalThis & {
      ErrorUtils?: {
        getGlobalHandler?: () => ((error: Error, isFatal?: boolean) => void) | undefined;
        setGlobalHandler?: (handler: (error: Error, isFatal?: boolean) => void) => void;
      };
    };

    const defaultHandler = globalScope.ErrorUtils?.getGlobalHandler?.();
    globalScope.ErrorUtils?.setGlobalHandler?.((error: Error, isFatal?: boolean) => {
      void reportAppError(error, {
        fatal: Boolean(isFatal),
        tags: { handler: "global" },
      });

      defaultHandler?.(error, isFatal);
    });

    async function bootstrap() {
      try {
        setStartupError(null);
        store.dispatch(setBootstrapError(null));
        store.dispatch(setLoading(true));

        await Font.loadAsync({
          DMSerifDisplay: require("./assets/fonts/DMSerifDisplay-Regular.ttf"),
          "DMSans-Light": require("./assets/fonts/DMSans-Light.ttf"),
          "DMSans-Regular": require("./assets/fonts/DMSans-Regular.ttf"),
          "DMSans-Medium": require("./assets/fonts/DMSans-Medium.ttf"),
        });
        setFontsLoaded(true);

        const token = await SecureStore.getItemAsync(APP_CONFIG.auth.tokenKey);
        const refreshToken = await SecureStore.getItemAsync(APP_CONFIG.auth.refreshTokenKey);

        if (token && refreshToken) {
          store.dispatch(setTokens({ token, refreshToken }));
          await store.dispatch(fetchCurrentUser()).unwrap();
        } else {
          store.dispatch(setLoading(false));
        }

        await trackEvent({
          name: "app_bootstrap_completed",
          category: "app",
          properties: { hasStoredSession: Boolean(token && refreshToken) },
        });
      } catch (e) {
        console.warn("Bootstrap error:", e);
        setFontsLoaded(true);
        store.dispatch(resetSession());

        if (e instanceof ApiClientError && e.status === 401) {
          setStartupError(null);
          store.dispatch(setBootstrapError(null));
          store.dispatch(setLoading(false));
        } else {
          setStartupError("Please check your connection and try starting the app again.");
          store.dispatch(setBootstrapError("bootstrap_failed"));
        }

        void reportAppError(e, {
          fatal: false,
          tags: { handler: "bootstrap" },
        });
      }
    }
    void bootstrap();

    return () => {
      if (defaultHandler) {
        globalScope.ErrorUtils?.setGlobalHandler?.(defaultHandler);
      }
    };
  }, [bootstrapAttempt]);

  const onLayoutReady = useCallback(async () => {
    if (fontsLoaded) await SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  if (startupError) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutReady}>
        <SafeAreaProvider>
          <ThemeProvider>
            <AppStartupErrorScreen
              message={startupError}
              onRetry={() => setBootstrapAttempt((value) => value + 1)}
            />
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutReady}>
      <ReduxProvider store={store}>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <ThemeProvider>
              <AppErrorBoundary>
                <StatusBar style="dark" />
                <AppNavigator />
                <NetworkBanner />
                <Toast />
              </AppErrorBoundary>
            </ThemeProvider>
          </SafeAreaProvider>
        </QueryClientProvider>
      </ReduxProvider>
    </GestureHandlerRootView>
  );
}
