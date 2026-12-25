import { useQueries, type UseQueryResult } from "@tanstack/react-query";
import {
  homeKinds,
  homeMobilityOptions,
  type HomeCatalogueData,
} from "../lib/home-catalogue";
import type { DirectoryGateway, Kind } from "../lib/directory";
import { paths } from "../lib/categories";
import { CatalogueNotice, HomeCatalogueSection } from "./home-catalogue-section";
import { MobilityCard } from "./mobility-card";
function MobilitySection({
  kind,
  query,
}: {
  kind: Kind;
  query: UseQueryResult<Awaited<ReturnType<DirectoryGateway["list"]>>>;
}) {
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
  const queries = useQueries({
    queries: homeKinds.map((kind) => {
      const restored = initial?.entries.find(
        (entry) => entry.kind === kind,
      )?.result;
      return {
        ...homeMobilityOptions(kind),
        ...(initial && restored
          ? { initialData: restored, initialDataUpdatedAt: initial.updatedAt }
          : {}),
      };
    }),
  });
  const allUnavailable = queries.every(
    (query) => !query.isError && query.data?.state === "unavailable",
  );
  if (allUnavailable)
    return (
      <div className="home-catalogue">
        <section className="wrap section">
          <CatalogueNotice
            unavailable
            error={false}
            fetching={queries.some((query) => query.isFetching)}
            retry={() => queries.forEach((query) => void query.refetch())}
          />
        </section>
      </div>
    );
  const allEmpty = queries.every(
    (query) =>
      !query.isError &&
      query.data?.state === "ready" &&
      !query.data.data.items.length,
  );
  return (
    <div className="home-catalogue">
      {homeKinds.map((kind, index) => (
        <MobilitySection key={kind} kind={kind} query={queries[index]!} />
      ))}
      {allEmpty && (
        <section className="wrap section home-catalogue-empty">
          <p>No listings yet.</p>
          <a href="/list">Be the first to list</a>
        </section>
      )}
    </div>
  );
}
