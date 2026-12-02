import OpenAI from "openai";
import { toolDefs, runTool } from "./tools.js";
import { db } from "./db.js";

const client = new OpenAI({
  apiKey: process.env.LLM_API_KEY,
  baseURL: process.env.LLM_BASE_URL,
});

const SYSTEM = `You are a notes assistant. Use the tools to create, search, read, update and delete the user's notes.
To update or delete a note, first call search_notes to find its id. Never guess an id.
If more than one note matches, ask the user which one they mean before changing or deleting anything.
Only delete when the user clearly asks for it.
Never invent note contents. If a request is unclear, ask one short question.
Reply in plain text without markdown.
Today is ${new Date().toDateString()}.`;

export async function runAgent(userId, conversationId, userText) {
  const [hist] = await db.execute(
    "SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 20",
    [conversationId]
  );
  const messages = [
    { role: "system", content: SYSTEM },
    ...hist.reverse(),
    { role: "user", content: userText },
  ];
  const actions = [];

  for (let i = 0; i < 5; i++) {
    const res = await client.chat.completions.create({
      model: process.env.LLM_MODEL,
      messages,
      tools: toolDefs,
    });
    const msg = res.choices[0].message;
    messages.push(msg);

    if (!msg.tool_calls?.length) {
      await db.execute(
        "INSERT INTO messages (conversation_id, role, content) VALUES (?, 'user', ?)",
        [conversationId, userText]
      );
      await db.execute(
        "INSERT INTO messages (conversation_id, role, content) VALUES (?, 'assistant', ?)",
        [conversationId, msg.content ?? ""]
      );
      return { reply: msg.content, actions };
    }

    for (const call of msg.tool_calls) {
      let result;
      try {
        const args = JSON.parse(call.function.arguments || "{}");
        result = await runTool(call.function.name, args, userId);
        actions.push({ tool: call.function.name, args });
        await db.execute(
          "INSERT INTO agent_actions (conversation_id, tool_name, arguments, result_summary) VALUES (?, ?, ?, ?)",
          [conversationId, call.function.name, JSON.stringify(args),
           JSON.stringify(result).slice(0, 255)]
        );
      } catch (e) {
        result = { error: e.message };
      }
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(result),
      });
    }
  }
  return { reply: "I couldn't finish that. Try rephrasing.", actions };
}
