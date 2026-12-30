import { useState } from "react";
import { Button, CatalogueGrid, SectionHeading } from "@grandline/ui";
import {
  MarketplaceDetail,
  DetailSection,
  Description,
  IconFacts,
  Specifications,
} from "@grandline/ui/marketplace-detail";
import { ListingGallery } from "@grandline/ui/images";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon";
import { useInfiniteQuery } from "@tanstack/react-query";
import { businessCatalogue } from "../lib/business-catalogue";
import { MobilityCard } from "./mobility-card";
export function BusinessCatalogue({
  slug,
  standalone = false,
  initial,
}: {
  slug: string;
  standalone?: boolean;
  initial?: Awaited<ReturnType<typeof businessCatalogue>> | null;
}) {
  const [q, setQ] = useState(""),
    [draft, setDraft] = useState(""),
    [category, setCategory] = useState("");
  const query = useInfiniteQuery({
    queryKey: ["business-catalogue", "mobility", slug, q, category],
    queryFn: ({ pageParam, signal }) =>
      businessCatalogue(slug, pageParam, signal, { q, category }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: 60000,
    refetchOnWindowFocus: true,
    retry: false,
    ...(initial && !q && !category
      ? { initialData: { pages: [initial], pageParams: [undefined] } }
      : {}),
  });
  const business = query.data?.pages[0]?.business,
    items = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section className={standalone ? "wrap section" : "section"}>
      {standalone && business && (
        <MarketplaceDetail
          breadcrumb={
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <a href="/businesses">Businesses</a>
              <span>/</span>
              <span>{business.name}</span>
            </nav>
          }
          gallery={
            business.images.length ? (
              <ListingGallery images={business.images} name={business.name} />
            ) : undefined
          }
          title={business.name}
          meta={business.location}
          contact={business.contact}
        >
          <IconFacts
            items={[
              !!business.location && {
                label: "Location",
                value: business.location,
                icon: Location01Icon,
              },
              { label: "Business", value: business.name, icon: Store01Icon },
            ]}
          />
          <Specifications groups={[{title:"Business information",items:[!!business.address&&["Address",business.address],["Country",business.country],business.delivery&&["Delivery",business.coverage||"Available"],!!business.serviceAreas.length&&["Service areas",business.serviceAreas.join(", ")]]},{title:"Opening hours",items:business.hours.map(row=>[row.day,row.hours])}]}/>
          {business.website&&<p className="mt-4"><a href={business.website} target="_blank" rel="noopener noreferrer">Business website</a></p>}
          {business.description && (
            <DetailSection title="About this business">
              <Description text={business.description} />
            </DetailSection>
          )}
        </MarketplaceDetail>
      )}
      <SectionHeading title="Fleet & transport services" />
      <form
        className="mb-6 flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setQ(draft.trim());
        }}
      >
        <label className="field">
          <span>Search this business</span>
          <input
            type="search"
            value={draft}
            maxLength={120}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Make, model or vehicle…"
          />
        </label>
        <label className="field">
          <span>Category</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>
            {business?.catalogueCategories.map((value) => (
              <option value={value} key={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit">Search</Button>
      </form>
      {query.isPending && <p role="status">Loading catalogue…</p>}
      {query.isError && (
        <p role="alert">
          {query.error.message}
          <Button variant="text" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </p>
      )}
      {!query.isPending && !query.isError && !items.length && (
        <p>{q || category ? "No matching listings." : "No listings yet."}</p>
      )}
      <CatalogueGrid>
        {items.map((entry) => (
          <MobilityCard key={entry.id} entry={entry} />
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
