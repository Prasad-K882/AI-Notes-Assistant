import { useAppSelector } from "../hooks";
import NoteForm from "./NoteForm";
import NoteItem from "./NoteItem";

export default function NotesSidebar() {
  const { items, status } = useAppSelector((s) => s.notes);

  return (
    <aside className="sidebar">
      <h3>Your notes</h3>
      <NoteForm />
      {status === "loading" && <p>Loading...</p>}
      {status === "done" && items.length === 0 && (
        <p>No notes yet. Ask the AI to save one!</p>
      )}
      {items.map((note) => (
        <NoteItem key={note.id} note={note} />
      ))}
    </aside>
  );
}