import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { parseStaffSearch } from "../src/lib/staff-search";
export async function renderStaff(
  children: ReactNode,
  initial = "/staff?section=providers",
) {
  window.scrollTo = () => {};
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const root = createRootRoute();
  const route = createRoute({
    getParentRoute: () => root,
    path: "/staff",
    validateSearch: parseStaffSearch,
    component: () => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  const router = createRouter({
    routeTree: root.addChildren([route]),
    history: createMemoryHistory({ initialEntries: [initial] }),
  });
  await router.load();
  let result!: ReturnType<typeof render>;
  await act(async () => {
    result = render(<RouterProvider router={router} />);
  });
  return { ...result, router, client };
}
