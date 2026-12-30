import { MarketplaceCard } from "@grandline/ui/marketplace-card";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import Car01Icon from "@hugeicons/core-free-icons/Car01Icon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import type { Entry } from "../lib/contracts";
export function MobilityCard({ entry }: { entry: Entry }) {
  const capacity =
    (entry.kind === "hire" ||
      entry.kind === "bike-operator" ||
      entry.kind === "kabaza" ||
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
    <MarketplaceCard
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
      namespace="mobility"
      reference={{ id: entry.id, slug: entry.slug, kind: entry.kind }}
      facts={[
        { label: "Location", value: entry.location, icon: Location01Icon },
        !!capacity && { label: "Capacity", value: capacity, icon: Car01Icon },
        !!entry.year && {
          label: "Year",
          value: entry.year,
          icon: Calendar03Icon,
        },
      ]}
    />
  );
}
