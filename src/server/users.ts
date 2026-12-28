import type { User } from "@/domain/auth";

// Synthetic accounts for the mock API. A real backend would store password hashes.
const TEST_ACCOUNTS: ReadonlyArray<{ user: User; password: string }> = [
  {
    user: {
      id: "USR-001",
      name: "Amira Admin",
      email: "admin@example.com",
      role: "admin",
    },
    password: "admin-test-123",
  },
  {
    user: {
      id: "USR-002",
      name: "Victor Viewer",
      email: "viewer@example.com",
      role: "viewer",
    },
    password: "viewer-test-123",
  },
];

export function findUserByCredentials(
  email: string,
  password: string,
): User | null {
  const account = TEST_ACCOUNTS.find(
    ({ user }) => user.email === email.trim().toLowerCase(),
  );
  return account?.password === password ? account.user : null;
}
