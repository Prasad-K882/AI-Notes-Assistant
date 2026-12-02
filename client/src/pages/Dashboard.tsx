import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../hooks";
import { fetchNotes, clearNotes } from "../features/notesSlice";
import { logout } from "../features/authSlice";
import NotesSidebar from "../components/NotesSidebar";
import ChatWindow from "../components/ChatWindow";

export default function Dashboard() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(fetchNotes());
  }, [dispatch]);

  function handleLogout() {
    dispatch(logout());
    dispatch(clearNotes());
    navigate("/login");
  }

  return (
    <div className="dashboard">
      <header>
        <h1>AI Notes Assistant</h1>
        <button onClick={handleLogout}>Log out</button>
      </header>
      <main>
        <NotesSidebar />
        <ChatWindow />
      </main>
    </div>
  );
}