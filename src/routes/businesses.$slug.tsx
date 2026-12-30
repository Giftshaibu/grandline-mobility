import { createFileRoute } from "@tanstack/react-router";
import { BusinessCatalogue } from "../components/business-catalogue";
import { businessCatalogue } from "../lib/business-catalogue";
export const Route = createFileRoute("/businesses/$slug")({
  loader: ({ context, params }) =>
    context.queryClient
      .ensureQueryData({
        queryKey: ["business-first-page", "mobility", params.slug],
        queryFn: ({ signal }) =>
          businessCatalogue(
            params.slug,
            undefined,
            AbortSignal.any([signal, AbortSignal.timeout(8000)]),
          ),
        staleTime: 60000,
        retry: false,
      })
      .catch(() => null),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `${loaderData?.business.name ?? "Business catalogue"} | Grandline Mobility`,
      },
    ],
  }),
  component: Page,
});
function Page() {
  return (
    <BusinessCatalogue
      slug={Route.useParams().slug}
      initial={Route.useLoaderData()}
      standalone
    />
  );
}
