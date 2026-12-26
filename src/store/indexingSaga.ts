import { call, put, takeLeading } from "redux-saga/effects";
import { indexWebsite } from "../api/indexing";
import {
  addWebsite,
  addWebsiteFailed,
  addWebsiteSucceeded,
} from "./indexingSlice";

function* handleAddWebsite(action: ReturnType<typeof addWebsite>) {
  try {
    yield call(indexWebsite, action.payload);
    yield put(addWebsiteSucceeded());
  } catch (error) {
    console.error(error);
    yield put(
      addWebsiteFailed(error instanceof Error ? error.message : String(error)),
    );
  }
}

export default function* indexingSaga() {
  yield takeLeading(addWebsite.type, handleAddWebsite);
}
