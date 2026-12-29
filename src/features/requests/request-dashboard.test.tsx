// @vitest-environment jsdom
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/lib/query-client";
import { parseRequestListParams } from "@/server/request-list-params";
import { Store } from "@/server/store";
import { RequestDashboard } from "./request-dashboard";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const store = new Store();
const fetchMock = vi.fn<typeof fetch>();

// Answers with the real list logic, so these tests cover the UI and API contract.
async function respondFromStore(url: Parameters<typeof fetch>[0]) {
  const { searchParams } = new URL(String(url), "http://localhost");
  return Response.json({
    ...store.listRequests(parseRequestListParams(searchParams)),
    counts: store.countByStatus(),
  });
}

function renderDashboard() {
  const client = createQueryClient(vi.fn());
  client.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <RequestDashboard />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

function getBodyRows() {
  return screen.getAllByRole("row").slice(1);
}

describe("RequestDashboard", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
    fetchMock.mockReset().mockImplementation(respondFromStore);
    vi.stubGlobal("fetch", fetchMock);
  });

  it("shows the counts and the first page", async () => {
    renderDashboard();

    expect(screen.getByText("Loading requests…")).toBeInTheDocument();
    expect(await screen.findByText("Showing 1–10 of 36")).toBeInTheDocument();
    expect(getBodyRows()).toHaveLength(10);
    expect(screen.getByText("14")).toBeInTheDocument();
  });

  it("moves between pages", async () => {
    const user = renderDashboard();
    await user.click(await screen.findByRole("button", { name: "Next" }));

    expect(await screen.findByText("Showing 11–20 of 36")).toBeInTheDocument();
    expect(window.location.search).toBe("?page=2");
  });

  it("filters by status and goes back to page 1", async () => {
    window.history.replaceState(null, "", "/?page=2");
    const user = renderDashboard();
    await screen.findByText("Showing 11–20 of 36");

    await user.selectOptions(screen.getByLabelText("Status"), "accepted");

    expect(await screen.findByText("Showing 1–5 of 5")).toBeInTheDocument();
    for (const row of getBodyRows()) {
      expect(within(row).getByText("Accepted")).toBeInTheDocument();
    }
  });

  it("searches once after typing stops, and can clear an empty result", async () => {
    const user = renderDashboard();
    await screen.findByText("Showing 1–10 of 36");
    await user.type(screen.getByLabelText("Search"), "nobody");

    const clear = await screen.findByRole("button", { name: "Clear filters" });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await user.click(clear);
    expect(await screen.findByText("Showing 1–10 of 36")).toBeInTheDocument();
    expect(screen.getByLabelText("Search")).toHaveValue("");
  });

  it("sorts by a column and announces the direction", async () => {
    const user = renderDashboard();
    await user.click(await screen.findByRole("button", { name: "Request ID" }));

    await vi.waitFor(() =>
      expect(getBodyRows()[0]).toHaveTextContent("REQ-1001"),
    );
    expect(
      screen.getByRole("columnheader", { name: "Request ID" }),
    ).toHaveAttribute("aria-sort", "ascending");
  });

  it("recovers from an error when the user retries", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const user = renderDashboard();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not reach the server",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Showing 1–10 of 36")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
