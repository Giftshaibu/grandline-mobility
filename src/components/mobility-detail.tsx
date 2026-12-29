import { ListingGallery } from "@grandline/ui/images";
import { sampleDetail } from "../lib/sample-catalogue";
import { SampleNotice } from "./sample-notice";
import { useQuery } from "@tanstack/react-query";
import { directory, type Kind } from "../lib/directory";
import { paths } from "../lib/categories";
import { Availability } from "./availability";
import { useEnquiry } from "./enquiry";
import { DetailFacts, DetailLayout } from "@grandline/ui";
export function MobilityDetail({ kind, slug }: { kind: Kind; slug: string }) {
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
  const { phone, whatsapp } = entry.provider.contact;
  const actions = (
    <>
      {price && <p className="grandline-detail-price">{price}</p>}
      {enquiry.button}
      {phone && (
        <a className="button secondary" href={`tel:${phone}`}>
          Call
        </a>
      )}
      {whatsapp && (
        <a
          className="button secondary"
          href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>
      )}
    </>
  );
  const hasActions = !!price || enquiry.available || !!phone || !!whatsapp;
  return (
    <div className="wrap">
      {sample && <SampleNotice />}
      <DetailLayout
        breadcrumb={breadcrumb}
        gallery={<ListingGallery images={entry.images} name={entry.title} />}
        status={entry.reviewStatus === "pending" ? "Pending review" : undefined}
        title={entry.title}
        meta={`${entry.location} · ${entry.provider.name}`}
        actions={hasActions ? actions : undefined}
        mobileAction={hasActions ? actions : undefined}
      >
        <DetailFacts
          items={[
            !!entry.make && ["Make", entry.make],
            !!entry.model && ["Model", entry.model],
            !!entry.year && ["Year", entry.year],
            (entry.kind === "hire" ||
              entry.kind === "commercial" ||
              entry.kind === "bike-operator" || entry.kind === "kabaza" ||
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
          ]}
        />
        <p>{entry.description}</p>
        {entry.terms && (
          <section className="shop-section">
            <h2>Terms</h2>
            <p>{entry.terms}</p>
          </section>
        )}
        {entry.provider.description && (
          <section className="shop-section">
            <h2>About {entry.provider.name}</h2>
            <p>{entry.provider.description}</p>
          </section>
        )}
      </DetailLayout>
      {enquiry.dialog}
    </div>
  );
}
