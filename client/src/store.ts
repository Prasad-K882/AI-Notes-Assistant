import { configureStore } from "@reduxjs/toolkit";
import auth from "./features/authSlice";
import notes from "./features/notesSlice";

export const store = configureStore({ reducer: { auth, notes } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

store.subscribe(() => {
  const token = store.getState().auth.token;
  if (token) localStorage.setItem("token", token);
  else localStorage.removeItem("token");
});