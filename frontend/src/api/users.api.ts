import { api } from "./client";

export type CreateUserPayload = {
  email: string;
  full_name: string;
};

export type User = {
  id: number;
  email: string;
  full_name: string;
};

export function createUser(payload: CreateUserPayload) {
  return api<User>("/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listUsers() {
  return api<User[]>("/users", {
    method: "GET",
  });
}
