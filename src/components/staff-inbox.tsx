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
  const detail = useQuery({
    queryKey: ["staff-enquiry", session.scope, product, search.record],
    queryFn: () =>
      businessRequest(
        `/staff/product-enquiries/${search.record}?product=${product}`,
        z.object({ enquiry: staffEnquiryPage.shape.enquiries.element }),
        session.getToken,
      ),
    enabled: !!search.record && !preview,
    retry: false,
  });
  const selected =
    detail.data?.enquiry ??
    (search.record && !preview
      ? data?.enquiries.find((item) => item.id === search.record)
      : undefined);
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
            View all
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
          {!preview && (
            <p className="staff-reference">Latest {data.limit} · Malawi time</p>
          )}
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
                  {detail.isPending
                    ? "Loading enquiry…"
                    : (detail.error?.message ??
                      "This enquiry is no longer accessible.")}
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
              <div className="staff-card-grid">
                {(preview ? filtered.slice(0, 4) : filtered).map((item) => (
                  <article
                    className="staff-record-card staff-card-content"
                    key={item.id}
                  >
                    <h3>{item.listingName}</h3>
                    <p>{item.name}</p>
                    <p className="staff-reference">{date(item.createdAt)}</p>
                    <p>
                      {item.message.slice(0, 140)}
                      {item.message.length > 140 ? "…" : ""}
                    </p>
                    <a className="button" href={`/staff/enquiries/${item.id}`}>
                      Open enquiry
                    </a>
                  </article>
                ))}
              </div>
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
            View all
          </button>
        </div>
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
            {!query.data.items.length && <p>Nothing awaiting review.</p>}
            <div className="staff-card-grid">
              {query.data.items.slice(0, 4).map((item) => (
                <article
                  className="staff-record-card staff-card-content"
                  key={item.id}
                >
                  <h3>
                    {String(
                      item.payload["name"] ||
                        item.payload["title"] ||
                        "Untitled listing",
                    )}
                  </h3>
                  <p className="staff-card-status">Awaiting review</p>
                  <a className="button" href={`/staff/listings/${item.id}`}>
                    Manage listing
                  </a>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
      <StaffEnquiries session={session} product={product} preview />
    </>
  );
}
