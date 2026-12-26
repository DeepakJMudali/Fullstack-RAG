import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface IndexingState {
  url: string;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

const initialState: IndexingState = { url: "", status: "idle", error: null };

const indexingSlice = createSlice({
  name: "indexing",
  initialState,
  reducers: {
    // indexingSaga listens for this action and calls the API
    addWebsite: (_state, action: PayloadAction<string>) => ({
      url: action.payload,
      status: "loading" as const,
      error: null,
    }),
    addWebsiteSucceeded: (state) => {
      state.status = "succeeded";
    },
    addWebsiteFailed: (state, action: PayloadAction<string>) => {
      state.status = "failed";
      state.error = action.payload;
    },
    clearIndexingResult: (state) =>
      state.status === "loading" ? state : initialState,
  },
});

export const {
  addWebsite,
  addWebsiteSucceeded,
  addWebsiteFailed,
  clearIndexingResult,
} = indexingSlice.actions;
export default indexingSlice.reducer;
