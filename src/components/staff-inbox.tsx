import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { businessRequest, applicationPage } from "../lib/business-api";
import type { Session } from "./auth-session";
import { useStaffNavigation } from "./staff-navigation";
export const staffEnquiryPage = z.object({
  enquiries: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      email: z.string().email(),
      message: z.string(),
      listingName: z.string(),
      createdAt: z.string(),
    }),
  ),
  limit: z.number(),
});
const date = (value: string) =>
  new Intl.DateTimeFormat("en-MW", {
    dateStyle: "medium",
    timeZone: "Africa/Blantyre",
  }).format(new Date(value));
export function StaffEnquiries({
  session,
  product,
  preview = false,
}: {
  session: Session;
  product: "services" | "mobility";
  preview?: boolean;
}) {
  const { search, update, section } = useStaffNavigation();
  const query = useQuery({
    queryKey: ["staff-enquiries", session.scope, product],
    queryFn: () =>
      businessRequest(
        `/staff/product-enquiries?product=${product}&direction=received`,
        staffEnquiryPage,
        session.getToken,
      ),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const [draft, setDraft] = useState(search.q ?? "");
  useEffect(() => {
    setDraft(search.q ?? "");
  }, [search.q]);
  const data = query.data;
  const filtered =
    data?.enquiries.filter((item) =>
      [item.name, item.listingName, item.id, item.email]
        .join(" ")
        .toLowerCase()
        .includes((search.q ?? "").toLowerCase()),
    ) ?? [];
  const selected =
    search.record && !preview
      ? data?.enquiries.find((item) => item.id === search.record)
      : undefined;
  return (
    <section className="staff-panel" aria-label="Latest enquiries">
      <div className="staff-panel-heading">
        <h2>Latest enquiries</h2>
        {preview ? (
          <button
            type="button"
            className="text-action"
            onClick={() =>
              section(product === "services" ? "requests" : "bookings")
            }
          >
            View enquiries
          </button>
        ) : (
          <button
            type="button"
            className="button secondary"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Refresh enquiries
          </button>
        )}
      </div>
      <p className="staff-muted">
        Marketplace enquiries do not confirm an appointment or booking.
      </p>
      {!preview && !search.record && (
        <form
          className="staff-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            update({ q: draft || undefined });
          }}
        >
          <label>
            Search latest enquiries
            <input
              value={draft}
              maxLength={120}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Customer, provider or reference"
            />
          </label>
          <button className="button secondary" type="submit">
            Search
          </button>
        </form>
      )}
      {query.isPending && <p role="status">Loading enquiries…</p>}
      {query.isError && (
        <div role="alert">
          <p>Enquiries could not load. {query.error.message}</p>
          <button
            className="button secondary"
            onClick={() => void query.refetch()}
          >
            Retry enquiries
          </button>
        </div>
      )}
      {data && !query.isError && (
        <>
          <p className="staff-reference">
            Showing up to {data.limit} latest enquiries. Times shown in Malawi
            time.
          </p>
          {search.record && !preview ? (
            <>
              <button
                className="text-action"
                onClick={() => update({ record: undefined })}
              >
                Back to enquiries
              </button>
              {selected ? (
                <article>
                  <h3>{selected.listingName}</h3>
                  <p className="staff-reference">
                    {selected.id} · {date(selected.createdAt)}
                  </p>
                  <p>{selected.message}</p>
                  <p>{selected.name}</p>
                  <a
                    className="button secondary"
                    href={`mailto:${encodeURIComponent(selected.email)}`}
                  >
                    Email customer
                  </a>
                </article>
              ) : (
                <p role="alert">
                  This enquiry is not in the latest results or is no longer
                  accessible. Return to the list and refresh.
                </p>
              )}
            </>
          ) : (
            <>
              {!filtered.length && (
                <p>
                  {search.q
                    ? "No matches in the latest enquiries."
                    : "No enquiries yet."}
                </p>
              )}
              <ul className="staff-list">
                {(preview ? filtered.slice(0, 4) : filtered).map((item) => (
                  <li className="staff-row" key={item.id}>
                    <div>
                      <h3>{item.listingName}</h3>
                      <p>
                        {item.name} · {date(item.createdAt)}
                      </p>
                      <span className="staff-reference">{item.id}</span>
                    </div>
                    <button
                      className="button secondary"
                      onClick={() =>
                        update({
                          section:
                            product === "services" ? "requests" : "bookings",
                          view: "enquiries",
                          record: item.id,
                          q: undefined,
                        })
                      }
                    >
                      Review enquiry
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
export function StaffOverview({
  session,
  product,
}: {
  session: Session;
  product: "services" | "mobility";
}) {
  const { update } = useStaffNavigation();
  const query = useQuery({
    queryKey: ["staff-provider-preview", session.scope, product],
    queryFn: () =>
      businessRequest(
        `/staff/${product}/applications?status=pending`,
        applicationPage,
        session.getToken,
      ),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  return (
    <>
      <section className="staff-panel">
        <div className="staff-panel-heading">
          <h2>Providers awaiting review</h2>
          <button
            className="text-action"
            onClick={() =>
              update({
                section: "providers",
                status: "pending",
                record: undefined,
                cursor: undefined,
                q: undefined,
              })
            }
          >
            View queue
          </button>
        </div>
        <p className="staff-muted">
          Review provider details before deciding whether to approve. Approval
          and publication are separate.
        </p>
        {query.isPending && <p role="status">Loading provider queue…</p>}
        {query.isError && (
          <div role="alert">
            <p>Provider queue could not load. {query.error.message}</p>
            <button
              className="button secondary"
              onClick={() => void query.refetch()}
            >
              Retry provider queue
            </button>
          </div>
        )}
        {query.data && !query.isError && (
          <>
            {!query.data.items.length && (
              <p>No pending providers in this queue.</p>
            )}
            <ul className="staff-list">
              {query.data.items.slice(0, 4).map((item) => (
                <li className="staff-row" key={item.id}>
                  <div>
                    <h3>
                      {String(item.payload["name"] || "Untitled provider")}
                    </h3>
                    <p className="staff-reference">{item.slug ?? item.id}</p>
                    <span className="staff-status">Awaiting review</span>
                  </div>
                  <button
                    className="button secondary"
                    onClick={() =>
                      update({
                        section: "providers",
                        status: "pending",
                        record: item.id,
                        cursor: undefined,
                        q: undefined,
                      })
                    }
                  >
                    Review provider
                  </button>
                </li>
              ))}
            </ul>
            {query.data.nextCursor && (
              <p className="staff-muted">
                More providers are available in the queue.
              </p>
            )}
          </>
        )}
      </section>
      <StaffEnquiries session={session} product={product} preview />
    </>
  );
}
