import { call, put, takeLeading } from "redux-saga/effects";
import { fetchAnswer, RateLimitError, type ChatAnswer } from "../api/chat";
import {
  askQuestion,
  askQuestionFailed,
  askQuestionSucceeded,
} from "./chatSlice";

function* handleAskQuestion(action: ReturnType<typeof askQuestion>) {
  const { id, question } = action.payload;
  try {
    const result: ChatAnswer = yield call(fetchAnswer, question);
    yield put(askQuestionSucceeded({ id, ...result }));
  } catch (error) {
    console.error(error);
    yield put(
      askQuestionFailed({
        id,
        error:
          error instanceof RateLimitError
            ? error.message
            : "Couldn't get an answer. Check that the backend is running, then try again.",
      }),
    );
  }
}

// takeLeading ignores new questions while one is still being answered
export default function* chatSaga() {
  yield takeLeading(askQuestion.type, handleAskQuestion);
}
