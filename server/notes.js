import express from "express";
import { db } from "./db.js";
import { requireAuth } from "./auth.js";

export const notesRouter = express.Router();
notesRouter.use(requireAuth);

notesRouter.post("/", async (req, res) => {
  const { title, content } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: "Title is required" });
  const [r] = await db.execute(
    "INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)",
    [req.userId, title, content ?? ""]
  );
  res.status(201).json({ id: r.insertId });
});

notesRouter.get("/", async (req, res) => {
  const q = req.query.q;
  const [rows] = q
    ? await db.execute(
        "SELECT * FROM notes WHERE user_id = ? AND (title LIKE ? OR content LIKE ?) ORDER BY created_at DESC",
        [req.userId, `%${q}%`, `%${q}%`]
      )
    : await db.execute(
        "SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC",
        [req.userId]
      );
  res.json(rows);
});

notesRouter.delete("/:id", async (req, res) => {
  await db.execute("DELETE FROM notes WHERE id = ? AND user_id = ?", [
    req.params.id,
    req.userId,
  ]);
  res.json({ message: "Deleted" });
});

notesRouter.put("/:id", async (req, res) => {
  const { title, content } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: "Title is required" });

  const [r] = await db.execute(
    "UPDATE notes SET title = ?, content = ? WHERE id = ? AND user_id = ?",
    [title.trim(), content ?? "", req.params.id, req.userId]
  );
  if (r.affectedRows === 0) return res.status(404).json({ error: "Note not found" });
  res.json({ message: "Updated" });
});
