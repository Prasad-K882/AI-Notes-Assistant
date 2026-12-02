export interface Note {
  id: number;
  user_id: number;
  title: string;
  content: string;
  created_at: string;
}

export interface Action {
  tool: string;
  args: Record<string, unknown>;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  actions?: Action[];
}

export interface ChatResponse {
  conversationId: number;
  reply: string;
  actions: Action[];
}

export interface LoginResponse {
  token: string;
}