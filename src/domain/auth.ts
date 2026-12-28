export type UserRole = "admin" | "viewer";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface SessionInfo {
  user: User;
  expiresAt: string;
}
