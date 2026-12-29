import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { directory, type Kind } from "./directory";
export const homeKinds: Kind[] = [
  "hire",
  "heavy-duty",
  "commercial",
  "logistics",
  "bike-operator",
  "kabaza",
  "taxi-operator",
];
export const homeMobilityOptions = (kind: Kind) =>
  queryOptions({
    queryKey: ["homepage", "mobility", kind],
    staleTime: 60000,
    retry: false,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    queryFn: ({ signal }) =>
      directory.list(
        {},
        kind,
        AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      ),
  });

export async function loadHomeCatalogue(client: QueryClient) {
  const results = await Promise.allSettled(
    homeKinds.map((kind) => client.ensureQueryData(homeMobilityOptions(kind))),
  );
  return {
    entries: results.map((result, index) => ({
      kind: homeKinds[index]!,
      result:
        result.status === "fulfilled"
          ? result.value
          : ({ state: "error", reason: "network" } as const),
    })),
    updatedAt: Date.now(),
  };
}
export type HomeCatalogueData = Awaited<ReturnType<typeof loadHomeCatalogue>>;
