import { useQuery } from "@tanstack/react-query";
import {
  homeKinds,
  homeMobilityOptions,
  type HomeCatalogueData,
} from "../lib/home-catalogue";
import type { Kind } from "../lib/directory";
import { paths } from "../lib/categories";
import { HomeCatalogueSection } from "./home-catalogue-section";
import { MobilityCard } from "./mobility-card";
function MobilitySection({
  kind,
  initial,
}: {
  kind: Kind;
  initial: HomeCatalogueData | undefined;
}) {
  const restored = initial?.entries.find(
    (entry) => entry.kind === kind,
  )?.result;
  const query = useQuery({
    ...homeMobilityOptions(kind),
    ...(initial && restored
      ? {
          initialData: restored,
          initialDataUpdatedAt: initial.updatedAt,
        }
      : {}),
  });
  const items =
    query.data?.state === "ready" ? query.data.data.items.slice(0, 6) : [];
  return (
    <HomeCatalogueSection
      title={paths[kind].title}
      href={"/" + kind}
      listHref="/list"
      result={query.data}
      pending={query.isPending}
      failed={query.isError}
      fetching={query.isFetching}
      retry={() => void query.refetch()}
      empty={!items.length}
    >
      {items.map((entry) => (
        <MobilityCard key={entry.id} entry={entry} />
      ))}
    </HomeCatalogueSection>
  );
}
export function HomeCatalogue({ initial }: { initial?: HomeCatalogueData }) {
  return (
    <>
      {homeKinds.map((kind) => (
        <MobilitySection key={kind} kind={kind} initial={initial} />
      ))}
    </>
  );
}
