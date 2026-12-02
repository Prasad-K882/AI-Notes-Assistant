import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../api";
import type { Note } from "../types";
import type { RootState } from "../store";

interface NotesState {
  items: Note[];
  status: "idle" | "loading" | "done" | "error";
}

const initialState: NotesState = { items: [], status: "idle" };

export const fetchNotes = createAsyncThunk<Note[], void, { state: RootState }>(
  "notes/fetch",
  async (_, { getState }) => {
    return api<Note[]>("/notes", { token: getState().auth.token });
  }
);

export const deleteNote = createAsyncThunk<number, number, { state: RootState }>(
  "notes/delete",
  async (id, { getState }) => {
    await api(`/notes/${id}`, { method: "DELETE", token: getState().auth.token });
    return id;
  }
);

export const addNote = createAsyncThunk<
  void,
  { title: string; content: string },
  { state: RootState }
>("notes/add", async (note, { getState, dispatch }) => {
  await api("/notes", {
    method: "POST",
    token: getState().auth.token,
    body: note,
  });
  await dispatch(fetchNotes()); // reload the list so the new note appears
});

export const updateNote = createAsyncThunk<
  void,
  { id: number; title: string; content: string },
  { state: RootState }
>("notes/update", async ({ id, title, content }, { getState, dispatch }) => {
  await api(`/notes/${id}`, {
    method: "PUT",
    token: getState().auth.token,
    body: { title, content },
  });
  await dispatch(fetchNotes());
});

const notesSlice = createSlice({
  name: "notes",
  initialState,
  reducers: {
    clearNotes(state) {
      state.items = [];
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotes.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchNotes.fulfilled, (state, action) => {
        state.status = "done";
        state.items = action.payload;
      })
      .addCase(fetchNotes.rejected, (state) => {
        state.status = "error";
      })
      .addCase(deleteNote.fulfilled, (state, action) => {
        state.items = state.items.filter((n) => n.id !== action.payload);
      });
  },
});

export const { clearNotes } = notesSlice.actions;
export default notesSlice.reducer;