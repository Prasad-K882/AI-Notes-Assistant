# AI Notes Assistant

A full-stack notes app you can use in two ways: a regular interface (forms and buttons) or plain English in a chat. Behind the chat is an **LLM agent with tool calling** that creates, searches, reads, updates, and deletes your notes in MySQL.

## Demo

<!-- Replace with your own GIF or video -->
![Demo](docs/demo.gif)

| Dashboard | Chat with tool badges |
|---|---|
| ![Dashboard](docs/dashboard.png) | ![Chat](docs/chat.png) |

## Features

- **Two ways to do everything:** create, edit, and delete notes from the UI, or ask the AI to do it
- **Agentic chat:** the model decides which tools to call and in what order (for example, search for a note, then update it)
- **Tool transparency:** every reply shows which tools ran, such as `Used: search_notes`
- **Chat memory:** conversation history is stored and sent back to the model
- **Authentication:** register and log in with JWT; passwords hashed with bcrypt
- **Per-user data isolation:** every query is scoped to the logged-in user
- **Typed, responsive frontend** built with React, TypeScript, Redux Toolkit, Tailwind CSS, and daisyUI

### The UI and the AI can do the same things

| Action | UI | AI tool |
|---|---|---|
| Create | Add note form | `create_note` |
| Search / read | Notes list | `search_notes`, `get_note` |
| Edit | Edit button | `update_note` |
| Delete | Delete button | `delete_note` |

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Redux Toolkit, React Router, Vite, Tailwind CSS, daisyUI |
| Backend | Node.js, Express, JWT, bcrypt |
| Database | MySQL (`mysql2`, parameterized queries) |
| AI | LLM tool calling through the OpenAI-compatible SDK, served by OpenRouter |

## How the agent works

```mermaid
sequenceDiagram
    participant U as React UI
    participant S as Express API
    participant L as LLM (OpenRouter)
    participant D as MySQL
    U->>S: POST /api/agent/chat (JWT + message)
    S->>S: Verify JWT and get userId
    loop up to 5 iterations
        S->>L: Messages + tool definitions
        L-->>S: Tool call (e.g. search_notes) or final answer
        S->>D: Run the tool as parameterized SQL scoped to userId
        D-->>S: Result sent back to the model
    end
    S->>D: Save messages and tool actions
    S-->>U: Reply + list of tools used
```

1. The user sends a message and the server identifies them from the JWT.
2. The server sends the recent chat history and the tool definitions to the LLM.
3. If the model asks for a tool, the server runs it against MySQL and returns the result to the model. This repeats until the model gives a plain-text answer, capped at 5 iterations.
4. The reply and the list of tools used go back to the UI, which refreshes the notes list if anything changed.

### Design decisions

- **The model never chooses the user ID.** It comes from the verified JWT, and every tool query includes `user_id`, so the AI cannot read or modify another user's notes.
- **Parameterized SQL everywhere,** including queries built from model-generated arguments, to prevent SQL injection.
- **Bounded loop:** at most 5 model calls per request, so a confused model cannot loop forever.
- **Cautious prompting:** the system prompt tells the model to search before editing or deleting, to ask when several notes match, and to delete only on a clear request.
- **Tool errors go back to the model** instead of crashing the request.
- **Action log:** every tool call is stored in `agent_actions`, which powers the UI badges and helps debugging.
- **Provider-agnostic LLM layer:** the base URL and model are environment variables, so switching models or providers needs no code change.

## Database schema

Tables: `users`, `notes`, `tags`, `note_tags` (many-to-many), `conversations`, `messages`, `agent_actions`. Foreign keys use `ON DELETE CASCADE`. The full SQL is in [`server/schema.sql`](server/schema.sql).

## API reference

All routes except register, login, and health require `Authorization: Bearer <token>`.

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/notes` | List notes (`?q=` to search) |
| POST | `/api/notes` | Create a note |
| PUT | `/api/notes/:id` | Update a note |
| DELETE | `/api/notes/:id` | Delete a note |
| POST | `/api/agent/chat` | Send a message to the agent |
| GET | `/health` | Health check |

## Project structure

```
notes-agent/
├── client/
│   ├── src/
│   │   ├── components/   ChatWindow, NotesSidebar, NoteForm, NoteItem, ProtectedRoute
│   │   ├── features/     authSlice, notesSlice (Redux Toolkit)
│   │   ├── pages/        AuthPage, Dashboard
│   │   ├── api.ts  hooks.ts  store.ts  types.ts
│   │   └── App.tsx  main.tsx  App.css  index.css
│   └── vercel.json
└── server/
    ├── index.js  db.js  auth.js  notes.js
    ├── agent.js  agentRoutes.js  tools.js
    └── schema.sql
```

## Getting started locally

### Prerequisites

- Node.js 20 or newer
- MySQL 8 running locally
- An [OpenRouter](https://openrouter.ai) API key (free models are available)

### 1. Clone

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
```

### 2. Database

```bash
mysql -u root -p -e "CREATE DATABASE notes_agent;"
mysql -u root -p notes_agent < server/schema.sql
```

### 3. Backend

```bash
cd server
npm install
```

Create `server/.env`:

```
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=notes_agent
JWT_SECRET=a_long_random_string
LLM_API_KEY=your_openrouter_key
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_MODEL=a_model_id_that_supports_tool_calling
```

```bash
npm run dev
```

### 4. Frontend

```bash
cd client
npm install
```

Create `client/.env`:

```
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173), register, and try: *"Save a note: dentist appointment Friday 5pm"*.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `PORT` | server | API port (set automatically on Render) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | server | MySQL connection |
| `DB_SSL` | server | Set to `true` for hosted databases that require SSL |
| `JWT_SECRET` | server | Secret used to sign tokens |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | server | LLM provider settings |
| `FRONTEND_URL` | server | Allowed CORS origin in production |
| `VITE_API_URL` | client | Backend base URL (baked in at build time) |

## Deployment

The project currently runs locally. It is set up to deploy on free tiers:

- **Database:** Aiven free MySQL. Run `server/schema.sql` on it and set `DB_SSL=true`.
- **Backend:** Render web service with root directory `server`, build `npm install`, start `npm start`. Add the environment variables above.
- **Frontend:** Vercel with root directory `client`. Set `VITE_API_URL` to the Render URL plus `/api`. `client/vercel.json` rewrites all routes to `index.html` so React Router works on refresh.

## Security notes and limitations

- Runs locally only for now; it has not been deployed.
- Free LLM models change often and have usage limits; set `LLM_MODEL` to any model that supports tool calling.
- Free LLM endpoints may log prompts, so use sample data rather than private notes.
- The JWT is stored in `localStorage`, which is simple but exposed to XSS; an httpOnly cookie would be safer.
- Note contents are passed back to the model, so a note containing hostile instructions is a prompt-injection risk. Damage is limited to the user's own notes because every tool is scoped to their ID.
- There is no rate limiting or automated test suite yet.

## Roadmap

- Agent eval suite: scripted scenarios with a measured pass rate
- Semantic search over notes using embeddings
- Tags and a search box in the UI
- Streaming responses
- Voice input
- Rate limiting, input validation, and automated tests

## Author

**YOUR NAME** - [LinkedIn](https://linkedin.com/in/YOUR_PROFILE) - [GitHub](https://github.com/YOUR_USERNAME)
