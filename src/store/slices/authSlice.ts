import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import * as SecureStore from "expo-secure-store";
import type { AuthState, User } from "@/types";
import { authApi } from "@/api";
import { APP_CONFIG } from "@/config/app";

const initialState: AuthState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true, // starts true while we check stored token
  bootstrapError: null,
};

// ─── Helpers ────────────────────────────────────────────────

async function persistTokens(token: string, refreshToken: string) {
  await SecureStore.setItemAsync(APP_CONFIG.auth.tokenKey, token);
  await SecureStore.setItemAsync(APP_CONFIG.auth.refreshTokenKey, refreshToken);
}

async function clearTokens() {
  await SecureStore.deleteItemAsync(APP_CONFIG.auth.tokenKey);
  await SecureStore.deleteItemAsync(APP_CONFIG.auth.refreshTokenKey);
}

// ─── Async Thunks ──────────────────────────────────────────

export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password }: { email: string; password: string }) => {
    const res = await authApi.login(email, password);
    await persistTokens(res.data.token, res.data.refreshToken);
    return res.data;
  }
);

export const signup = createAsyncThunk(
  "auth/signup",
  async (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    businessName: string;
  }) => {
    const res = await authApi.signup(data);
    await persistTokens(res.data.token, res.data.refreshToken);
    return res.data;
  }
);

export const fetchCurrentUser = createAsyncThunk("auth/me", async () => {
  try {
    const res = await authApi.me();
    return res.data;
  } catch (error) {
    await clearTokens();
    throw error;
  }
});

// ─── Slice ─────────────────────────────────────────────────

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setTokens(
      state,
      action: PayloadAction<{ token: string; refreshToken: string }>
    ) {
      state.token = action.payload.token;
      state.refreshToken = action.payload.refreshToken;
      state.bootstrapError = null;
    },
    resetSession(state) {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.bootstrapError = null;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.bootstrapError = null;
      clearTokens();
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
    setBootstrapError(state, action: PayloadAction<string | null>) {
      state.bootstrapError = action.payload;
      state.isLoading = false;
    },
    hydrateUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.bootstrapError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken;
        state.isAuthenticated = true;
        state.isLoading = false;
        state.bootstrapError = null;
      })
      .addCase(login.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.bootstrapError = null;
      })
      // Signup
      .addCase(signup.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(signup.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken;
        state.isAuthenticated = true;
        state.isLoading = false;
        state.bootstrapError = null;
      })
      .addCase(signup.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.bootstrapError = null;
      })
      // Fetch current user
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.isLoading = false;
        state.bootstrapError = null;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.bootstrapError = null;
      });
  },
});

export const { setTokens, resetSession, logout, setLoading, setBootstrapError, hydrateUser } =
  authSlice.actions;
export default authSlice.reducer;
