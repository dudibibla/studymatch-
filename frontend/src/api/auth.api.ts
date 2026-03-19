import { api } from "./client";

export type UserOut = {
  id: number;
  email: string;
  full_name: string;
};

export type AuthOut = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: UserOut;
};

export function authRegister(payload: { email: string; full_name: string; password: string }) {
  return api<UserOut>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function authLogin(payload: { email: string; password: string }) {
  return api<AuthOut>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}