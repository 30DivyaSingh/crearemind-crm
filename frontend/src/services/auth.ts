import { apiRequest } from "./api";

export type User = {
  id: string;
  name: string;
  email: string;
  role: "sales_rep" | "manager";
};

type LoginResponse = {
  success: boolean;
  message: string;
  token: string;
  user: User;
};

type MeResponse = {
  success: boolean;
  user: User;
};

export function login(email: string, password: string) {
  return apiRequest<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function getCurrentUser(token: string) {
  return apiRequest<MeResponse>("/api/auth/me", {}, token);
}