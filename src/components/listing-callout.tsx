import { liveMobility } from "../lib/config";
import { listingAction } from "../lib/marketplace";
export function ListingCallout() {
  return (
    <aside className="listing-callout">
      <div>
        <h2>Have transport to list?</h2>
        <p>
          {liveMobility ? "Add your details and photos, then send your listing for review in a few guided steps." : "New listing registration is temporarily unavailable. Please check back soon."}
        </p>
      </div>
      {liveMobility && <a className="button" href={listingAction.href}>{listingAction.label}</a>}
    </aside>
  );
}
