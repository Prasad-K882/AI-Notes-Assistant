import { db } from "./db.js";

export const toolDefs = [
  {
    type: "function",
    function: {
      name: "create_note",
      description: "Save a new note for the user.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          content: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
        },
        required: ["title", "content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_notes",
      description: "Search the user's notes by keyword and/or tag. Returns previews.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" }, tag: { type: "string" } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_note",
      description: "Get the full content of one note by id.",
      parameters: {
        type: "object",
        properties: { id: { type: "integer" } },
        required: ["id"],
      },
    },
  },
    {
    type: "function",
    function: {
      name: "update_note",
      description:
        "Change the title and/or content of an existing note. Use search_notes first to find the note id.",
      parameters: {
        type: "object",
        properties: {
          id: { type: "integer" },
          title: { type: "string" },
          content: { type: "string" },
        },
        required: ["id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_note",
      description:
        "Permanently delete a note by id. Use search_notes first to find the id.",
      parameters: {
        type: "object",
        properties: { id: { type: "integer" } },
        required: ["id"],
      },
    },
  },
];

export async function runTool(name, args, userId) {
  switch (name) {
    case "create_note": {
      const [r] = await db.execute(
        "INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)",
        [userId, args.title, args.content]
      );
      for (const t of args.tags ?? []) {
        const tag = String(t).trim().toLowerCase();
        if (!tag) continue;
        await db.execute("INSERT IGNORE INTO tags (user_id, name) VALUES (?, ?)", [userId, tag]);
        const [[row]] = await db.execute(
          "SELECT id FROM tags WHERE user_id = ? AND name = ?", [userId, tag]
        );
        await db.execute(
          "INSERT IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)", [r.insertId, row.id]
        );
      }
      return { id: r.insertId, status: "created" };
    }
    case "search_notes": {
      const q = `%${args.query ?? ""}%`;
      let sql = `SELECT DISTINCT n.id, n.title, LEFT(n.content, 200) AS preview, n.created_at
                 FROM notes n
                 LEFT JOIN note_tags nt ON nt.note_id = n.id
                 LEFT JOIN tags t ON t.id = nt.tag_id
                 WHERE n.user_id = ? AND (n.title LIKE ? OR n.content LIKE ?)`;
      const params = [userId, q, q];
      if (args.tag) { sql += " AND t.name = ?"; params.push(args.tag.toLowerCase()); }
      sql += " ORDER BY n.created_at DESC LIMIT 10";
      const [rows] = await db.execute(sql, params);
      return rows;
    }
    case "get_note": {
      const [rows] = await db.execute(
        "SELECT id, title, content, created_at FROM notes WHERE id = ? AND user_id = ?",
        [Number(args.id), userId]
      );
      return rows[0] ?? { error: "Note not found" };
    }
        case "update_note": {
      const id = Number(args.id);
      const [rows] = await db.execute(
        "SELECT title, content FROM notes WHERE id = ? AND user_id = ?",
        [id, userId]
      );
      if (!rows.length) return { error: "Note not found" };

      const title = args.title?.trim() || rows[0].title;
      const content = args.content ?? rows[0].content;

      await db.execute(
        "UPDATE notes SET title = ?, content = ? WHERE id = ? AND user_id = ?",
        [title, content, id, userId]
      );
      return { id, status: "updated" };
    }
    case "delete_note": {
      const [r] = await db.execute(
        "DELETE FROM notes WHERE id = ? AND user_id = ?",
        [Number(args.id), userId]
      );
      return r.affectedRows
        ? { status: "deleted" }
        : { error: "Note not found" };
    }
    default:
      return { error: "Unknown tool" };
  }
}
