import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { Client, ClientTag } from "@/types";
import { clientsApi } from "@/api";

interface ClientsState {
  items: Client[];
  selectedId: string | null;
  searchQuery: string;
  activeTag: ClientTag | null;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    totalPages: number;
    total: number;
  };
}

const initialState: ClientsState = {
  items: [],
  selectedId: null,
  searchQuery: "",
  activeTag: null,
  isLoading: false,
  error: null,
  pagination: { page: 1, totalPages: 1, total: 0 },
};

// ─── Async Thunks ──────────────────────────────────────────

export const fetchClients = createAsyncThunk(
  "clients/fetchAll",
  async (params?: { search?: string; tag?: string; page?: number }) => {
    const res = await clientsApi.list(params);
    return res;
  }
);

export const addClientTag = createAsyncThunk(
  "clients/addTag",
  async ({ clientId, tag }: { clientId: string; tag: string }) => {
    const res = await clientsApi.addTag(clientId, tag);
    return res.data;
  }
);

export const removeClientTag = createAsyncThunk(
  "clients/removeTag",
  async ({ clientId, tag }: { clientId: string; tag: string }) => {
    const res = await clientsApi.removeTag(clientId, tag);
    return res.data;
  }
);

// ─── Slice ─────────────────────────────────────────────────

const clientsSlice = createSlice({
  name: "clients",
  initialState,
  reducers: {
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setActiveTag(state, action: PayloadAction<ClientTag | null>) {
      state.activeTag = action.payload;
    },
    setSelectedClient(state, action: PayloadAction<string | null>) {
      state.selectedId = action.payload;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchClients.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchClients.fulfilled, (state, action) => {
        state.items = action.payload.data;
        if (action.payload.meta) {
          state.pagination = {
            page: action.payload.meta.page,
            totalPages: action.payload.meta.totalPages,
            total: action.payload.meta.total,
          };
        }
        state.isLoading = false;
      })
      .addCase(fetchClients.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || "Failed to load clients";
      })
      // Tag operations update the client in place
      .addCase(addClientTag.fulfilled, (state, action) => {
        const idx = state.items.findIndex((c) => c.id === action.payload.id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(removeClientTag.fulfilled, (state, action) => {
        const idx = state.items.findIndex((c) => c.id === action.payload.id);
        if (idx >= 0) state.items[idx] = action.payload;
      });
  },
});

export const { setSearchQuery, setActiveTag, setSelectedClient, clearError } =
  clientsSlice.actions;
export default clientsSlice.reducer;

// ─── Selectors ─────────────────────────────────────────────

import type { RootState } from "../index";

export const selectFilteredClients = (state: RootState) => {
  const { items, searchQuery, activeTag } = state.clients;
  return items.filter((c) => {
    const matchSearch =
      !searchQuery ||
      `${c.firstName} ${c.lastName}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
    const matchTag = !activeTag || c.tags.includes(activeTag);
    return matchSearch && matchTag;
  });
};

export const selectSelectedClient = (state: RootState) => {
  if (!state.clients.selectedId) return null;
  return state.clients.items.find((c) => c.id === state.clients.selectedId) || null;
};
