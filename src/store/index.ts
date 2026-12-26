import { configureStore } from "@reduxjs/toolkit";
import createSagaMiddleware from "redux-saga";
import chatReducer from "./chatSlice";
import chatSaga from "./chatSaga";
import indexingReducer from "./indexingSlice";
import indexingSaga from "./indexingSaga";

const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
  reducer: { chat: chatReducer, indexing: indexingReducer },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ thunk: false }).concat(sagaMiddleware),
});

sagaMiddleware.run(chatSaga);
sagaMiddleware.run(indexingSaga);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
