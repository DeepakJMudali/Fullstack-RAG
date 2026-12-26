import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ChatAnswer, Source } from "../api/chat";

export interface ChatEntry {
  id: string;
  question: string;
  answer: string;
  sources: Source[];
  status: "loading" | "succeeded" | "failed";
  error: string | null;
}

interface ChatState {
  entries: ChatEntry[];
}

const initialState: ChatState = { entries: [] };

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    // chatSaga listens for this action and calls the API.
    // Sending an id that already exists retries that question.
    askQuestion: (
      state,
      action: PayloadAction<{ id: string; question: string }>,
    ) => {
      const entry: ChatEntry = {
        ...action.payload,
        answer: "",
        sources: [],
        status: "loading",
        error: null,
      };
      const index = state.entries.findIndex((e) => e.id === entry.id);
      if (index === -1) state.entries.push(entry);
      else state.entries[index] = entry;
    },
    askQuestionSucceeded: (
      state,
      action: PayloadAction<{ id: string } & ChatAnswer>,
    ) => {
      const { id, answer, sources } = action.payload;
      const entry = state.entries.find((e) => e.id === id);
      if (!entry) return;
      entry.answer = answer;
      entry.sources = sources;
      entry.status = "succeeded";
    },
    askQuestionFailed: (
      state,
      action: PayloadAction<{ id: string; error: string }>,
    ) => {
      const entry = state.entries.find((e) => e.id === action.payload.id);
      if (!entry) return;
      entry.status = "failed";
      entry.error = action.payload.error;
    },
  },
  selectors: {
    selectEntries: (state) => state.entries,
    selectIsLoading: (state) =>
      state.entries.some((e) => e.status === "loading"),
  },
});

export const { askQuestion, askQuestionSucceeded, askQuestionFailed } =
  chatSlice.actions;
export const { selectEntries, selectIsLoading } = chatSlice.selectors;
export default chatSlice.reducer;
