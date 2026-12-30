import { preloadMobilityDetail } from "../lib/mobility-detail-loader";
import { createFileRoute } from "@tanstack/react-router";
import { MobilityDetail } from "../components/mobility-detail";
export const Route = createFileRoute("/heavy-duty/$slug")({
  loader: ({context,params})=>preloadMobilityDetail(context.queryClient,"heavy-duty",params.slug),
  head: ({ params }) =>
    params.slug.startsWith("sample-")
      ? { meta: [{ name: "robots", content: "noindex,nofollow" }] }
      : {},
  component: Detail,
});
function Detail() {
  const { slug } = Route.useParams();
  return <MobilityDetail kind="heavy-duty" slug={slug} initial={Route.useLoaderData()} />;
}
