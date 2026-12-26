import { nanoid } from "@reduxjs/toolkit";
import { useState, type KeyboardEvent, type SubmitEvent } from "react";
import { askQuestion, selectIsLoading } from "./store/chatSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";

function UserForm() {
  const [question, setQuestion] = useState("");
  const dispatch = useAppDispatch();
  const isLoading = useAppSelector(selectIsLoading);

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!question.trim() || isLoading) return;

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
        />
        <button type="submit" disabled={!question.trim() || isLoading}>
          {isLoading ? "Asking…" : "Ask"}
        </button>
      </div>
      <p id="question-hint">
        Each question is answered on its own, so include any context it needs.
      </p>
    </form>
  );
}

export default UserForm;
