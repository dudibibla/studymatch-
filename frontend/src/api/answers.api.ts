import { api } from "./client";

export type AnswersPayload = {
  answers: Record<string, number>;
};

export function submitAnswers(payload: AnswersPayload) {
  return api(`/profiles/me/answers`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
