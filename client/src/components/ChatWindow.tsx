import { useState, useRef, useEffect } from "react";
import type { FormEvent } from "react";
import { api } from "../api";
import { useAppSelector, useAppDispatch } from "../hooks";
import { fetchNotes } from "../features/notesSlice";
import type { ChatMessage, ChatResponse } from "../types";
const CHANGING_TOOLS = ["create_note", "update_note", "delete_note"];

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const token = useAppSelector((s) => s.auth.token);
  const dispatch = useAppDispatch();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;          // <- stays as it is
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setLoading(true);

    try {
      const data = await api<ChatResponse>("/agent/chat", {
        method: "POST",
        token,
        body: { conversationId, message: text },
      });
      setConversationId(data.conversationId);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply, actions: data.actions },
      ]);
      if (data.actions?.some((a) => CHANGING_TOOLS.includes(a.tool))) {
        dispatch(fetchNotes());
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${msg}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="chat">
      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.actions && m.actions.length > 0 && (
              <div className="actions">
                {m.actions.map((a, j) => (
                  <span key={j} className="badge">
                    Used: {a.tool}
                  </span>
                ))}
              </div>
            )}
            <p>{m.content}</p>
          </div>
        ))}
        {loading && (
          <div className="msg assistant">
            <p>Thinking...</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={handleSend} className="chat-input">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Save a note: dentist on Friday"
        />
        <button type="submit" disabled={loading}>
          Send
        </button>
      </form>
    </section>
  );
}