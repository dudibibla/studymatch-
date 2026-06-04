import { api } from "./client";

export type SuggestionQuery = {
  limit?: number;
  same_institution?: boolean;
  same_department?: boolean;
};

// ✅ חדש: בלי userId
export function getSuggestionsMe(q: SuggestionQuery = {}) {
  const params = new URLSearchParams();
  if (q.limit != null) params.set("limit", String(q.limit));
  if (q.same_institution != null) params.set("same_institution", String(q.same_institution));
  if (q.same_department != null) params.set("same_department", String(q.same_department));

  const qs = params.toString();
  return api<any>(`/profiles/me/suggestions${qs ? `?${qs}` : ""}`, { method: "GET" });
}

export function dismissSuggestion(userId: number) {
  return api<void>(`/profiles/me/suggestions/${userId}/dismiss`, { method: "POST" });
}
