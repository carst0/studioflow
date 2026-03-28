import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  /** Currently active "more" tab (for the More screen's sub-navigation) */
  activeMoreSection:
    | "services"
    | "loyalty"
    | "memberships"
    | "marketing"
    | "reviews"
    | "workflows"
    | "billing"
    | "settings";
  /** Global toast/snackbar */
  toast: { message: string; type: "success" | "error" | "info" } | null;
  /** Whether onboarding has been completed */
  onboardingComplete: boolean;
}

const initialState: UiState = {
  activeMoreSection: "services",
  toast: null,
  onboardingComplete: false,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setMoreSection(state, action: PayloadAction<UiState["activeMoreSection"]>) {
      state.activeMoreSection = action.payload;
    },
    showToast(state, action: PayloadAction<UiState["toast"]>) {
      state.toast = action.payload;
    },
    dismissToast(state) {
      state.toast = null;
    },
    setOnboardingComplete(state, action: PayloadAction<boolean>) {
      state.onboardingComplete = action.payload;
    },
  },
});

export const { setMoreSection, showToast, dismissToast, setOnboardingComplete } =
  uiSlice.actions;
export default uiSlice.reducer;
