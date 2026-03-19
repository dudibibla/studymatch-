// src/api/sessionFeedback.api.ts
import { api } from "./client";

export type SessionFeedback = {
  id: number;
  session_id: number;
  from_user_id: number; // נשאר בטיפוס כי הבאק מחזיר את זה
  to_user_id: number;
  rating: number;
  tags?: string | null;
  comment?: string | null;
  created_at?: string;
};

export function createFeedback(payload: {
  session_id: number;
  to_user_id: number;
  rating: number;
  tags?: string;
  comment?: string;
}) {
  // ✅ no from_user_id - backend uses current_user from JWT
  return api<SessionFeedback>("/session-feedback", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getFeedbackForSession(session_id: number) {
  return api<SessionFeedback[]>(`/session-feedback/${session_id}`, { method: "GET" });
}
