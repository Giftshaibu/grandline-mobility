import { ListingGallery } from "@grandline/ui/images";
import { sampleDetail } from "../lib/sample-catalogue";
import { SampleNotice } from "./sample-notice";
import { useQuery } from "@tanstack/react-query";
import { directory, type Kind } from "../lib/directory";
import { paths } from "../lib/categories";
import { Availability } from "./availability";
import { useEnquiry } from "./enquiry";
import {
  MarketplaceDetail,
  DetailSection,
  Description,
  IconFacts,
  Specifications,
  type SpecificationGroup,
} from "@grandline/ui/marketplace-detail";
import { ListingControls } from "@grandline/ui/marketplace-card";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import Car01Icon from "@hugeicons/core-free-icons/Car01Icon";
export function MobilityDetail({ kind, slug, initial }: { kind: Kind; slug: string; initial?: Awaited<ReturnType<typeof directory.detail>> }) {
  const query = useQuery({
    enabled: directory.supported,
    ...(!directory.supported
      ? {
          initialData: { state: "unavailable" } as Awaited<
            ReturnType<typeof directory.detail>
          >,
        }
      : {}),
    queryKey: ["mobility", kind, slug],
    queryFn: ({ signal }) => directory.detail(slug, kind, signal),
    retry: false,
    ...(initial ? {initialData:initial,staleTime:60000}:{}),
  });
  const sample =
    import.meta.env.DEV && !directory.supported
      ? sampleDetail(slug, kind)
      : undefined;
  const result = sample
    ? { state: "ready" as const, data: sample }
    : query.data;
  const entry = result?.state === "ready" ? result.data : undefined;
  const enquiry = useEnquiry(sample ? undefined : entry?.id);
  const breadcrumb = (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Mobility</a>
      <span>/</span>
      <a href={`/${kind}`}>{paths[kind].title}</a>
    </nav>
  );
  if (!entry || entry.kind !== kind)
    return (
      <section className="wrap section">
        {breadcrumb}
        <Availability
          result={
            entry
              ? { state: "error", reason: "invalid-response" }
              : query.isError
                ? { state: "error", reason: "network" }
                : result
          }
          pending={query.isPending}
          retry={() => {
            void query.refetch();
          }}
        />
      </section>
    );
  const price = entry.price
    ? `MWK ${entry.price.amount.toLocaleString("en-MW")} / ${entry.price.unit}`
    : undefined;
  return (
    <div className="wrap">
      {sample && <SampleNotice />}
      <p>
        <a href={`/businesses/${encodeURIComponent(entry.provider.slug)}`}>
          View all listings from {entry.provider.name}
        </a>
      </p>
      <MarketplaceDetail
        breadcrumb={breadcrumb}
        gallery={<ListingGallery images={entry.images} name={entry.title} />}
        status={entry.reviewStatus === "pending" ? "Pending review" : undefined}
        title={entry.title}
        meta={`${entry.location} · ${entry.provider.name}`}
        price={price}
        contact={entry.provider.contact}
        enquiry={enquiry.button}
        controls={
          <div className="relative flex gap-2">
            <ListingControls
              namespace="mobility"
              reference={{ id: entry.id, slug: entry.slug, kind: entry.kind }}
            />
            <a className="button secondary" href="/saved">
              Saved
            </a>
            <a className="button secondary" href="/compare">
              Compare
            </a>
          </div>
        }
      >
        <IconFacts
          items={[
            { label: "Location", value: entry.location, icon: Location01Icon },
            !!entry.year && {
              label: "Year",
              value: entry.year,
              icon: Calendar03Icon,
            },
            {
              label: "Business",
              value: (
                <a
                  href={`/businesses/${encodeURIComponent(entry.provider.slug)}`}
                >
                  {entry.provider.name}
                </a>
              ),
              icon: Car01Icon,
            },
          ]}
        />
        <DetailSection title="About this listing">
          <Description text={entry.description} />
        </DetailSection>
        <Specifications
          groups={[
            {
              title: "Vehicle and service",
              items: [
                !!entry.make && ["Make", entry.make],
                !!entry.model && ["Model", entry.model],
                !!entry.year && ["Year", entry.year],
                (entry.kind === "hire" ||
                  entry.kind === "commercial" ||
                  entry.kind === "bike-operator" ||
                  entry.kind === "kabaza" ||
                  entry.kind === "taxi-operator") &&
                  !!entry.passengerCapacity && [
                    "Passengers",
                    entry.passengerCapacity,
                  ],
                (entry.kind === "commercial" || entry.kind === "heavy-duty") &&
                  entry.cargoCapacityKg !== undefined && [
                    "Load capacity",
                    `${entry.cargoCapacityKg.toLocaleString()} kg`,
                  ],
                entry.kind === "hire" &&
                  !!entry.transmission && ["Transmission", entry.transmission],
                entry.kind === "logistics" && [
                  "Service areas",
                  entry.serviceAreas.join(", "),
                ],
                entry.kind === "heavy-duty" &&
                  !!entry.vehicleType && ["Vehicle type", entry.vehicleType],
                entry.kind === "heavy-duty" &&
                  entry.operatorIncluded !== undefined && [
                    "Operator",
                    entry.operatorIncluded ? "Included" : "Not included",
                  ],
              ],
            } satisfies SpecificationGroup,
          ]}
        />
        {entry.terms && (
          <section className="shop-section">
            <h2>Terms</h2>
            <Description text={entry.terms} />
          </section>
        )}
      </MarketplaceDetail>
      {enquiry.dialog}
    </div>
  );
}
