import { api } from "./client";

export type AnswersPayload = {
  answers: Record<string, number>;
};

export function getAnswers(): Promise<Record<string, number>> {
  return api(`/profiles/me/answers`, { method: "GET" });
}

export function submitAnswers(payload: AnswersPayload) {
  return api(`/profiles/me/answers`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
