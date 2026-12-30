import { useQueries } from "@tanstack/react-query";
import { Button, CatalogueGrid } from "@grandline/ui";
import { useListingLists } from "@grandline/ui/marketplace-lists";
import { MobilityCard } from "./mobility-card";
import { directory, type Kind } from "../lib/directory";
export function ListingCollection({ compare = false }: { compare?: boolean }) {
  const lists = useListingLists("mobility"),
    refs = compare ? lists.compare : lists.saved;
  const queries = useQueries({
    queries: refs.map((reference) => ({
      queryKey: ["collection", "mobility", reference.kind, reference.slug],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        directory.detail(reference.slug, reference.kind as Kind, signal),
      retry: false,
      staleTime: 60000,
    })),
  });
  return (
    <section className="wrap section">
      <h1 className="directory-title">
        {compare ? "Compare listings" : "Saved listings"}
      </h1>
      <nav className="mb-6 flex gap-4">
        <a href="/saved">Saved</a>
        <a href="/compare">Compare</a>
        <a href="/businesses">Businesses</a>
      </nav>
      {!lists.ready && <p role="status">Loading your selections…</p>}
      {lists.ready && !refs.length && (
        <p>
          No listings selected yet. Use the heart or compare icon on a listing
          card.
        </p>
      )}
      {lists.message && <p role="status">{lists.message}</p>}
      <CatalogueGrid>
        {refs.map((reference, index) => {
          const query = queries[index],
            entry =
              query?.data?.state === "ready" ? query.data.data : undefined;
          return (
            <div key={reference.id} className="min-w-0">
              {entry ? (
                <MobilityCard entry={entry} />
              ) : (
                <p role={query?.isPending ? "status" : "alert"}>
                  {query?.isPending
                    ? "Loading listing…"
                    : "This listing is unavailable."}
                </p>
              )}
              <Button
                variant="text"
                onClick={() =>
                  lists.remove(compare ? "compare" : "saved", reference.id)
                }
              >
                Remove
              </Button>
            </div>
          );
        })}
      </CatalogueGrid>
      {compare && <Comparison entries={queries.flatMap(query=>query.data?.state === "ready"?[query.data.data]:[])}/>}
      {compare && refs.length > 0 && (
        <Button variant="secondary" onClick={lists.clearCompare}>
          Clear comparison
        </Button>
      )}
    </section>
  );
}

function Comparison({entries}:{entries:import("../lib/contracts").Entry[]}){
 const rows:[string,(entry:import("../lib/contracts").Entry)=>string][]=[["Business",entry=>entry.provider.name],["Location",entry=>entry.location],["Price",entry=>entry.price?`MWK ${entry.price.amount.toLocaleString("en-MW")} / ${entry.price.unit}`:"Price on enquiry"],["Make",entry=>entry.make||"Not supplied"],["Model",entry=>entry.model||"Not supplied"],["Year",entry=>entry.year?String(entry.year):"Not supplied"],["Terms",entry=>entry.terms||"Enquire with business"]];
 return <ComparisonTable entries={entries.map(entry=>({id:entry.id,title:entry.title,values:rows.map(([,value])=>value(entry))}))} labels={rows.map(([label])=>label)}/>;
}

function ComparisonTable({entries,labels}:{entries:{id:string;title:string;values:string[]}[];labels:string[]}){if(!entries.length)return null;return <section className="mt-10"><h2 className="mb-4 font-display text-xl font-bold">Specifications comparison</h2><div className="max-w-full overflow-x-auto rounded-md border border-border" role="region" aria-label="Listing specifications comparison" tabIndex={0}><table className="w-full text-sm"><thead><tr className="border-b border-border"><th scope="col" className="px-3 py-3 text-left">Specification</th>{entries.map(entry=><th scope="col" key={entry.id} className="min-w-40 px-3 py-3 text-left">{entry.title}</th>)}</tr></thead><tbody>{labels.map((label,index)=><tr key={label} className="border-b border-border last:border-0"><th scope="row" className="px-3 py-2 text-left font-normal text-muted-foreground">{label}</th>{entries.map(entry=><td key={entry.id} className="px-3 py-2 align-top">{entry.values[index]}</td>)}</tr>)}</tbody></table></div></section>;}
