import { api } from "./client";

export type ChatUser = {
  id: number;
  email: string;
  full_name?: string;
};

export type ChatMessage = {
  id: number;
  user: ChatUser;
  content: string;
  reply_to?: {
    id: number;
    user?: ChatUser;
    content: string;
    created_at: string;
  } | null;
  created_at: string;
};

export function listChatMessages(afterId?: number, limit = 30) {
  const params = new URLSearchParams();
  if (afterId != null) params.set("after_id", String(afterId));
  params.set("limit", String(limit));
  return api<ChatMessage[]>(`/chat/messages?${params.toString()}`, { method: "GET" });
}

export function createChatMessage(payload: { content: string; reply_to_id?: number | null }) {
  return api<ChatMessage>(`/chat/messages/create`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}