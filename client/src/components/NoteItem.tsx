import { useState } from "react";
import type { FormEvent } from "react";
import { useAppDispatch } from "../hooks";
import { deleteNote, updateNote } from "../features/notesSlice";
import type { Note } from "../types";

interface Props {
  note: Note;
}

export default function NoteItem({ note }: Props) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dispatch = useAppDispatch();

  function startEdit() {
    setTitle(note.title);
    setContent(note.content);
    setError("");
    setEditing(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      await dispatch(
        updateNote({ id: note.id, title: title.trim(), content: content.trim() })
      ).unwrap();
      setEditing(false);
    } catch {
      setError("Could not update the note");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <form onSubmit={handleSave} className="note note-edit">
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        <textarea value={content} onChange={(e) => setContent(e.target.value)} />
        {error && <p className="error">{error}</p>}
        <div className="note-actions">
          <button type="submit" className="save-btn" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button type="button" className="cancel-btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="note">
      <strong>{note.title}</strong>
      <p>{note.content}</p>
      <div className="note-actions">
        <button className="edit-btn" onClick={startEdit}>Edit</button>
        <button className="delete-btn" onClick={() => dispatch(deleteNote(note.id))}>
          Delete
        </button>
      </div>
    </div>
  );
}