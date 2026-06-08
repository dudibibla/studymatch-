import { api } from "./client";

export type ChatUser = {
  id: number;
  email: string;
  full_name?: string;
  avatar_url?: string | null;
  avatar_illustrated_url?: string | null;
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

export type PrivateMessage = {
  id: number;
  sender: ChatUser;
  receiver: ChatUser;
  content: string;
  created_at: string;
  is_read: boolean;
};

export type PrivateConversationSummary = {
  user: ChatUser;
  last_message: PrivateMessage | null;
  unread_count: number;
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

export function listPrivateConversationUsers() {
  return api<PrivateConversationSummary[]>(`/chat/private/conversations/`, { method: "GET" });
}

export function listPrivateConversation(userId: number) {
  return api<PrivateMessage[]>(`/chat/private/${userId}/`, { method: "GET" });
}

export function createPrivateMessage(userId: number, payload: { content: string }) {
  return api<PrivateMessage>(`/chat/private/${userId}/send/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
