import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Button, CatalogueGrid } from "@grandline/ui";
import { MarketplaceCard } from "@grandline/ui/marketplace-card";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import { businessCatalogueSchema } from "../lib/business-catalogue";
import { apiBaseUrl } from "../lib/config";
const page = z.object({
  items: z.array(
    businessCatalogueSchema.shape.business.extend({ listingCount: z.number() }),
  ),
  nextCursor: z.string().nullable(),
});
export function BusinessBrowser() {
  const [q, setQ] = useState(""),
    [draft, setDraft] = useState("");
  const query = useInfiniteQuery({
    queryKey: ["public-businesses", "mobility", q],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => {
      if (!apiBaseUrl)
        throw new Error("Business browsing is temporarily unavailable.");
      const response = await fetch(
        `${apiBaseUrl}/api/v1/mobility/businesses?${new URLSearchParams({ q, ...(pageParam ? { cursor: pageParam } : {}) })}`,
        { signal },
      );
      if (!response.ok)
        throw new Error("Businesses could not load. Please retry.");
      return page.parse(await response.json());
    },
    getNextPageParam: (value) => value.nextCursor ?? undefined,
    retry: false,
    staleTime: 60000,
  });
  return (
    <section className="wrap section">
      <h1 className="directory-title">Businesses</h1>
      <form
        className="mb-6 flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setQ(draft.trim());
        }}
      >
        <label className="field">
          <span>Find a business</span>
          <input
            type="search"
            value={draft}
            maxLength={120}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <Button type="submit">Search</Button>
      </form>
      {query.isPending && <p role="status">Loading businesses…</p>}
      {query.isError && (
        <p role="alert">
          {query.error.message}
          <Button variant="text" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </p>
      )}
      {query.data && !query.data.pages[0]?.items.length && (
        <p>No businesses found.</p>
      )}
      <CatalogueGrid>
        {query.data?.pages
          .flatMap((value) => value.items)
          .map((business) => (
            <MarketplaceCard
              key={business.id}
              href={`/businesses/${encodeURIComponent(business.slug)}`}
              title={business.name}
              image={business.images[0]}
              meta={`${business.listingCount} listings`}
              facts={[
                !!business.location && {
                  label: "Location",
                  value: business.location,
                  icon: Location01Icon,
                },
              ]}
            />
          ))}
      </CatalogueGrid>
      {query.hasNextPage && (
        <Button
          variant="secondary"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Load more
        </Button>
      )}
    </section>
  );
}
