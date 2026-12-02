import express from "express";
import cors from "cors";
import "dotenv/config";
import { authRouter } from "./auth.js";
import { notesRouter } from "./notes.js";
import { agentRouter } from "./agentRoutes.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/notes", notesRouter);
app.use("/api/agent", agentRouter);
app.listen(process.env.PORT, () => console.log("Server running"));
