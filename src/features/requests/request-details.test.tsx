// @vitest-environment jsdom
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiErrorCode } from "@/domain/api-error";
import type { UserRole } from "@/domain/auth";
import type { RequestView } from "@/domain/request-list";
import { SessionProvider } from "@/features/auth/session-provider";
import { createQueryClient } from "@/lib/query-client";
import { RequestDetails } from "./request-details";

const PENDING_REQUEST: RequestView = {
  id: "REQ-1001",
  customerName: "Laila Mostafa",
  providerId: null,
  providerName: null,
  status: "pending",
  pickup: { lat: 30.01, lng: 31.02 },
  destination: { lat: 30.03, lng: 31.04 },
  createdAt: "2027-01-01T10:00:00.000Z",
  updatedAt: "2027-01-01T10:00:00.000Z",
  version: 1,
};

const getDetails = vi.fn<() => Promise<Response>>();
const postCancel = vi.fn<() => Promise<Response>>();

function errorResponse(status: number, code: ApiErrorCode, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

function renderDetails(role: UserRole) {
  const client = createQueryClient(vi.fn());
  const { queries } = client.getDefaultOptions();
  client.setDefaultOptions({ queries: { ...queries, retry: false } });

  render(
    <QueryClientProvider client={client}>
      <SessionProvider
        initialSession={{
          user: { id: "USR-1", name: "Test", email: "test@example.com", role },
          expiresAt: new Date(Date.now() + 60_000).toISOString(),
        }}
      >
        <RequestDetails id="REQ-1001" />
      </SessionProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole("button", { name: "Cancel request" }),
  );
  return screen.getByRole("button", { name: "Yes, cancel it" });
}

describe("RequestDetails", () => {
  // jsdom has no modal dialogs, so these stand-ins only set the open attribute.
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });

  beforeEach(() => {
    getDetails
      .mockReset()
      .mockImplementation(async () => Response.json(PENDING_REQUEST));
    postCancel.mockReset();
    vi.stubGlobal("fetch", (_url: string, init?: RequestInit) =>
      init?.method === "POST" ? postCancel() : getDetails(),
    );
  });

  it("shows the coordinates and hides the cancel action from a viewer", async () => {
    renderDetails("viewer");

    expect(await screen.findByText("30.01000, 31.02000")).toBeInTheDocument();
    expect(screen.getByText("30.03000, 31.04000")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("sends nothing if the admin decides to keep the request", async () => {
    const user = renderDetails("admin");
    await openDialog(user);
    await user.click(screen.getByRole("button", { name: "Keep request" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(postCancel).not.toHaveBeenCalled();
  });

  it("cancels once, even on a double click", async () => {
    const cancelled = { ...PENDING_REQUEST, status: "cancelled", version: 2 };
    postCancel.mockImplementation(async () => {
      getDetails.mockImplementation(async () => Response.json(cancelled));
      return Response.json(cancelled);
    });
    const user = renderDetails("admin");
    const confirm = await openDialog(user);

    // Two events in a row, with no time for React to disable the button.
    fireEvent.click(confirm);
    fireEvent.click(confirm);

    const result = await screen.findByText("The request was cancelled.");
    expect(result).toHaveFocus();
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(postCancel).toHaveBeenCalledOnce();
  });

  it("keeps the dialog open after a failure so the admin can retry", async () => {
    postCancel.mockResolvedValue(new Response("", { status: 500 }));
    const user = renderDetails("admin");
    const confirm = await openDialog(user);
    await user.click(confirm);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
    expect(confirm).toBeEnabled();
  });

  it("shows the current status if the request changed first", async () => {
    postCancel.mockImplementation(async () => {
      getDetails.mockImplementation(async () =>
        Response.json({ ...PENDING_REQUEST, status: "accepted", version: 2 }),
      );
      return errorResponse(409, "conflict", "Only pending requests.");
    });
    const user = renderDetails("admin");
    await user.click(await openDialog(user));

    expect(await screen.findByText("Accepted")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("no longer pending");
  });

  it("explains when the request does not exist", async () => {
    getDetails.mockImplementation(async () =>
      errorResponse(404, "not_found", "Request REQ-1001 was not found."),
    );
    renderDetails("viewer");

    expect(await screen.findByRole("alert")).toHaveTextContent("not found");
  });
});
