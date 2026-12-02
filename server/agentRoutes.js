import express from "express";
import { db } from "./db.js";
import { requireAuth } from "./auth.js";
import { runAgent } from "./agent.js";

export const agentRouter = express.Router();
agentRouter.use(requireAuth);

agentRouter.post("/chat", async (req, res) => {
  let { conversationId, message } = req.body;
  if (!message) return res.status(400).json({ error: "Message required" });

  if (!conversationId) {
    const [r] = await db.execute(
      "INSERT INTO conversations (user_id, title) VALUES (?, ?)",
      [req.userId, message.slice(0, 50)]
    );
    conversationId = r.insertId;
  } else {
    const [rows] = await db.execute(
      "SELECT id FROM conversations WHERE id = ? AND user_id = ?",
      [conversationId, req.userId]
    );
    if (!rows.length) return res.status(404).json({ error: "Not found" });
  }

  try {
    const out = await runAgent(req.userId, conversationId, message);
    res.json({ conversationId, ...out });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Agent failed" });
  }
});
