import { beforeEach, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HomeCatalogue } from "../src/components/home-catalogue";
import { loadHomeCatalogue } from "../src/lib/home-catalogue";
import { directory } from "../src/lib/directory";
vi.mock("../src/lib/directory", () => ({
  directory: { supported: true, list: vi.fn() },
}));
const empty = {
  state: "ready",
  data: { items: [], nextCursor: null },
} as const;
const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
function show() {
  const queryClient = client();
  render(
    <QueryClientProvider client={queryClient}>
      <HomeCatalogue />
    </QueryClientProvider>,
  );
  return queryClient;
}

import { homeKinds } from "../src/lib/home-catalogue";
import { hire, logistics } from "./fixtures";
import { paths } from "../src/lib/categories";
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(directory.list).mockResolvedValue(empty);
});
it("keeps six empty categories with correct browse and listing links", async () => {
  show();
  await waitFor(() =>
    expect(screen.getAllByText("No listings yet.")).toHaveLength(6),
  );
  for (const kind of homeKinds)
    expect(
      screen.getByRole("link", {
        name: "View all " + paths[kind].title.toLowerCase(),
      }),
    ).toHaveAttribute("href", "/" + kind);
  expect(
    screen
      .getAllByRole("link", { name: "Be the first to list →" })
      .every((a) => a.getAttribute("href") === "/list"),
  ).toBe(true);
  expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
});
it("caps each populated section at six and preserves prices, review labels and detail links", async () => {
  vi.mocked(directory.list).mockImplementation(async (_search, kind) =>
    kind === "hire"
      ? {
          state: "ready",
          data: {
            items: Array.from({ length: 8 }, (_, i) => ({
              ...hire,
              id: String(i),
              title: "Vehicle " + i,
              slug: "hire-" + i,
              reviewStatus: "pending" as const,
            })),
            nextCursor: "more",
          },
        }
      : empty,
  );
  show();
  expect(
    await screen.findByRole("link", { name: "Vehicle 0" }),
  ).toHaveAttribute("href", "/hire/hire-0");
  expect(screen.queryByText("Vehicle 6")).not.toBeInTheDocument();
  expect(screen.getAllByText("Pending review")).toHaveLength(6);
  expect(screen.getAllByText(/50,000/)).toHaveLength(6);
  expect(
    within(screen.getByRole("region", { name: "Vehicle hire" })).getAllByRole(
      "article",
    ),
  ).toHaveLength(6);
});
it("renders logistics separately and keeps a failed category independently retryable", async () => {
  let recovered = false;
  vi.mocked(directory.list).mockImplementation(async (_search, kind) => {
    if (kind === "hire" && !recovered)
      return { state: "error", reason: "network" };
    if (kind === "logistics")
      return { state: "ready", data: { items: [logistics], nextCursor: null } };
    return empty;
  });
  show();
  const alert = await screen.findByRole("alert");
  expect(
    await screen.findByRole("link", { name: logistics.title }),
  ).toHaveAttribute("href", "/logistics/fixture-logistics");
  recovered = true;
  fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
  await waitFor(() =>
    expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
  );
  expect(directory.list).toHaveBeenCalledTimes(7);
});
it("shows independent loading and unavailable states without fabricated empty results", async () => {
  vi.mocked(directory.list).mockImplementation(async (_search, kind) =>
    kind === "hire" ? new Promise(() => {}) : { state: "unavailable" },
  );
  show();
  await waitFor(() =>
    expect(
      screen.getAllByText("Listings are temporarily unavailable."),
    ).toHaveLength(5),
  );
  expect(screen.getByText("Loading listings…")).toBeVisible();
  expect(screen.queryByText("No listings yet.")).not.toBeInTheDocument();
});
it("serializes populated SSR results and tolerates a rejected category query", async () => {
  vi.mocked(directory.list).mockImplementation(async (_search, kind) => {
    if (kind === "hire")
      return { state: "ready", data: { items: [hire], nextCursor: null } };
    if (kind === "commercial") throw new Error("offline");
    return empty;
  });
  const initial = await loadHomeCatalogue(client());
  const html = renderToString(
    <QueryClientProvider client={client()}>
      <HomeCatalogue initial={initial} />
    </QueryClientProvider>,
  );
  expect(html).toContain(hire.title);
  expect(html).toContain("These listings couldn’t load.");
  expect(html).not.toContain("Loading listings");
});
