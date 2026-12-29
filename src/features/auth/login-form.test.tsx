// @vitest-environment jsdom
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/lib/query-client";
import { LoginForm } from "./login-form";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const fetchMock = vi.fn<typeof fetch>();

async function submitForm() {
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={createQueryClient(vi.fn())}>
      <LoginForm />
    </QueryClientProvider>,
  );
  await user.type(screen.getByLabelText("Email"), "admin@example.com");
  await user.type(screen.getByLabelText("Password"), "secret");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("opens the dashboard after signing in", async () => {
    fetchMock.mockResolvedValue(Response.json({}));
    await submitForm();

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("shows the API error and lets the user try again", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { error: { code: "invalid_credentials", message: "Incorrect." } },
        { status: 401 },
      ),
    );
    await submitForm();

    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect.");
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("blocks a second submit while signing in", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    await submitForm();

    expect(screen.getByRole("button", { name: "Signing in…" })).toBeDisabled();
  });
});
