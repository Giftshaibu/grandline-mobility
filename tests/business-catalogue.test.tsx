import { beforeEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BusinessCatalogue } from "../src/components/business-catalogue";
import { OwnerCatalogue } from "../src/components/owner-catalogue";
import { businessCatalogue } from "../src/lib/business-catalogue";
import { businessRequest } from "../src/lib/business-api";
vi.mock("../src/lib/business-catalogue", async (original) => ({
  ...(await original<typeof import("../src/lib/business-catalogue")>()),
  businessCatalogue: vi.fn(),
}));
vi.mock("../src/lib/business-api", async (original) => ({
  ...(await original<typeof import("../src/lib/business-api")>()),
  businessRequest: vi.fn(),
}));
const id = "12345678-1234-4234-8234-123456789012",
  second = "12345678-1234-4234-8234-123456789013";
const entry = {
  id,
  slug: "hire-saloon",
  kind: "hire" as const,
  title: "Hire saloon",
  description: "Individual hire vehicle",
  location: "Lilongwe",
  category: "car",
  images: [],
  passengerCapacity: 4,
  provider: {
    id,
    slug: "fleet",
    name: "Fleet",
    description: "Operator",
    location: "Lilongwe",
    serviceArea: [],
    images: [],
    contact: {},
  },
};
beforeEach(() => vi.resetAllMocks());
it("shows independently linked vehicles under one fleet and paginates", async () => {
  const business = { id, slug: "fleet", name: "Fleet", profile: null,description:"",location:"Lilongwe",address:"",country:"Malawi",categories:[],catalogueCategories:[],hours:[],delivery:false,coverage:"",website:"",serviceAreas:[],images:[],contact:{} };
  vi.mocked(businessCatalogue)
    .mockResolvedValueOnce({ business, items: [entry], nextCursor: second })
    .mockResolvedValueOnce({
      business,
      items: [{ ...entry, id: second, slug: "hire-suv", title: "Hire SUV" }],
      nextCursor: null,
    });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  render(
    <QueryClientProvider client={client}>
      <BusinessCatalogue slug="fleet" standalone />
    </QueryClientProvider>,
  );
  await screen.findByText("Hire saloon");
  expect(screen.getByRole("link", { name: "Hire saloon" })).toHaveAttribute(
    "href",
    "/hire/hire-saloon",
  );
  fireEvent.click(screen.getByRole("button", { name: "Load more" }));
  await screen.findByText("Hire SUV");
  expect(screen.getAllByRole("article")).toHaveLength(2);
});
it("owner add-vehicle action keeps the existing business, with a title per vehicle", async () => {
  vi.mocked(businessRequest).mockImplementation(async (path) =>
    path.startsWith("/businesses")
      ? { items: [{ id, name: "Fleet" }], nextCursor: null }
      : {
          items: [
            {
              id,
              businessId: id,
              version: 1,
              status: "draft",
              payload: {
                type: "hire",
                name: "Fleet",
                title: "Separate hire car",
                location: "Lilongwe",
              },
              media: [],
              events: [],
            },
          ],
          nextCursor: null,
        },
  );
  render(
    <OwnerCatalogue
      session={{ staff: false, scope: "owner", getToken: async () => "test" }}
    />,
  );
  await screen.findByText("Separate hire car");
  expect(
    screen.getByRole("link", { name: "Add vehicle or transport service" }),
  ).toHaveAttribute("href", `/list?business=${id}`);
  await waitFor(() =>
    expect(businessRequest).toHaveBeenCalledWith(
      expect.stringContaining(`businessId=${id}`),
      expect.anything(),
      "test",
    ),
  );
});
