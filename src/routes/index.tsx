import { HomeCatalogue } from "../components/home-catalogue";
import { SectionHeading } from "@grandline/ui";
import { loadHomeCatalogue } from "../lib/home-catalogue";
import { EcosystemDiscovery } from "../components/ecosystem-navigation";
import { ListingCallout } from "../components/listing-callout";
import { createFileRoute } from "@tanstack/react-router";
import { paths } from "../lib/categories";
import { MarketplaceHero } from "../components/marketplace-hero";
export const Route = createFileRoute("/")({
  loader: ({ context }) => loadHomeCatalogue(context.queryClient),
  component: Home,
});
function Home() {
  const initial = Route.useLoaderData();
  return (
    <>
      <MarketplaceHero
        slot="home-hero"
        title="The right transport. For every journey."
        description="Explore vehicle hire, heavy-duty equipment and transport across Malawi. Start with what you need to move."
      >
        <a className="button" href="/hire">
          Explore vehicle hire
        </a>
      </MarketplaceHero>
      <section className="wrap section">
        <SectionHeading title="What are you moving?" />
        <div className="category-list">
          {Object.entries(paths).map(([kind, path]) => (
            <a key={kind} className="category-link" href={`/${kind}`}>
              {path.title}
            </a>
          ))}
          <a className="category-link" href="/bike-pickup">
            Bike pickups
          </a>
        </div>
      </section>
      <HomeCatalogue initial={initial} />
      <EcosystemDiscovery />
      <div className="wrap">
        <ListingCallout />
      </div>
    </>
  );
}
