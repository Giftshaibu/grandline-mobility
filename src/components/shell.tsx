import { MarketplaceShell } from "@grandline/ui";
import { clerkKey, ecosystem, liveMobility } from "../lib/config";
import {
  listingAction,
  categoryLinks,
  marketplaceLinks,
  productName,
  searchDestination,
} from "../lib/marketplace";
import { AccountControl, ProductWelcome } from "./auth";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ProductWelcome />
      <MarketplaceShell
        product={productName}
        sites={ecosystem}
        links={marketplaceLinks}
        categories={categoryLinks}
        listing={listingAction}
        account={<AccountControl header />}
        menuAccount={clerkKey ? <AccountControl /> : null}
        ownerLink={
          liveMobility
            ? { href: "/my-businesses", label: "My businesses" }
            : undefined
        }
        shortcut={{ href: "/ride", label: "Request a bike, Kabaza or taxi" }}
        searchDestination={searchDestination}
        placeholder="Vehicle or transport provider"
        heading="Find transport for your journey."
        intro="Explore vehicle hire, heavy-duty transport and logistics, or request a bike, Kabaza or taxi."
        description="Transport for everyday journeys, heavy-duty work and moving goods."
      >
        {children}
      </MarketplaceShell>
    </>
  );
}
