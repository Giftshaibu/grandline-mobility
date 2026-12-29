import { CatalogueCard } from "@grandline/ui";
import type { Entry } from "../lib/contracts";
export function MobilityCard({ entry }: { entry: Entry }) {
  const capacity =
    (entry.kind === "hire" ||
      entry.kind === "bike-operator" || entry.kind === "kabaza" ||
      entry.kind === "taxi-operator") &&
    entry.passengerCapacity
      ? `${entry.passengerCapacity} passenger${entry.passengerCapacity === 1 ? "" : "s"}`
      : (entry.kind === "commercial" || entry.kind === "heavy-duty") &&
          entry.cargoCapacityKg !== undefined
        ? `${entry.cargoCapacityKg.toLocaleString()} kg carrying capacity`
        : entry.kind === "logistics"
          ? entry.serviceAreas.join(" · ")
          : undefined;
  return (
    <CatalogueCard
      href={`/${entry.kind}/${encodeURIComponent(entry.slug)}`}
      title={entry.title}
      image={entry.images[0]}
      status={entry.reviewStatus === "pending" ? "Pending review" : undefined}
      meta={`${entry.location} · ${entry.provider.name}`}
      price={
        entry.price
          ? `MWK ${entry.price.amount.toLocaleString("en-MW")} / ${entry.price.unit}`
          : undefined
      }
      facts={[capacity]}
    />
  );
}
