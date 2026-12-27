import { nanoid } from "@reduxjs/toolkit";
import { useState, type KeyboardEvent, type SubmitEvent } from "react";
import { MAX_QUESTION_LENGTH } from "./api/chat";
import { askQuestion, selectIsLoading } from "./store/chatSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";

function UserForm() {
  const [question, setQuestion] = useState("");
  const dispatch = useAppDispatch();
  const isLoading = useAppSelector(selectIsLoading);
  const length = question.trim().length;
  const isTooLong = length > MAX_QUESTION_LENGTH;
  const canSubmit = length > 0 && !isTooLong && !isLoading;

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;

    dispatch(askQuestion({ id: nanoid(), question: question.trim() }));
    setQuestion("");
  };

  // Enter submits, Shift+Enter adds a new line
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <div className="composer-box">
        <textarea
          rows={1}
          autoFocus
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question"
          aria-label="Your question"
          aria-describedby="question-hint"
          aria-invalid={isTooLong}
        />
        <button type="submit" disabled={!canSubmit}>
          {isLoading ? "Asking…" : "Ask"}
        </button>
      </div>
      <p id="question-hint" aria-live="polite">
        {isTooLong
          ? `Questions can be up to ${MAX_QUESTION_LENGTH} characters. Please shorten yours.`
          : "Each question is answered on its own, so include any context it needs."}
      </p>
    </form>
  );
}

export default UserForm;
