import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { Appointment } from "@/types";
import { appointmentsApi } from "@/api";

interface AppointmentsState {
  items: Appointment[];
  selectedDate: string; // "2026-03-18"
  isLoading: boolean;
  error: string | null;
}

const today = new Date().toISOString().split("T")[0];

const initialState: AppointmentsState = {
  items: [],
  selectedDate: today,
  isLoading: false,
  error: null,
};

export const fetchAppointments = createAsyncThunk(
  "appointments/fetch",
  async (params?: { date?: string; clientId?: string; status?: string }) => {
    const res = await appointmentsApi.list(params);
    return res.data;
  }
);

export const confirmAppointment = createAsyncThunk(
  "appointments/confirm",
  async (id: string) => {
    const res = await appointmentsApi.confirm(id);
    return res.data;
  }
);

export const cancelAppointment = createAsyncThunk(
  "appointments/cancel",
  async (id: string) => {
    const res = await appointmentsApi.cancel(id);
    return res.data;
  }
);

const appointmentsSlice = createSlice({
  name: "appointments",
  initialState,
  reducers: {
    setSelectedDate(state, action: PayloadAction<string>) {
      state.selectedDate = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAppointments.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAppointments.fulfilled, (state, action) => {
        state.items = action.payload;
        state.isLoading = false;
      })
      .addCase(fetchAppointments.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || "Failed to load appointments";
      })
      .addCase(confirmAppointment.fulfilled, (state, action) => {
        const idx = state.items.findIndex((a) => a.id === action.payload.id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(cancelAppointment.fulfilled, (state, action) => {
        const idx = state.items.findIndex((a) => a.id === action.payload.id);
        if (idx >= 0) state.items[idx] = action.payload;
      });
  },
});

export const { setSelectedDate } = appointmentsSlice.actions;
export default appointmentsSlice.reducer;
