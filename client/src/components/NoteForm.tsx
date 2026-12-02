import { useState } from "react";
import type { FormEvent } from "react";
import { useAppDispatch } from "../hooks";
import { addNote } from "../features/notesSlice";

export default function NoteForm() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dispatch = useAppDispatch();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      await dispatch(
        addNote({ title: title.trim(), content: content.trim() })
      ).unwrap();
      setTitle("");
      setContent("");
    } catch {
      setError("Could not save the note");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="note-form">
      <input
        placeholder="Note title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <textarea
        placeholder="Write something..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Add note"}
      </button>
    </form>
  );
}