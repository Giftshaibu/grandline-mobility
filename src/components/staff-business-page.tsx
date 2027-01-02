import { useState } from "react";
import { useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@grandline/ui";
import { AuthSession, type Session } from "./auth-session";
import { StaffShell } from "./staff-shell";
import { useStaffNavigation } from "./staff-navigation";
import { businessRequest, applicationPage } from "../lib/business-api";
import { businessProfileResponse } from "../lib/business-profile";
import { BusinessProfileEditor } from "./business-profile-editor";
import { BusinessBillingPanel } from "./business-billing-panel";
import { EnquiryInbox } from "./notification-center";
import { StaffAudit } from "./staff-businesses";
import { DeleteBusinessButton } from "./delete-business-button";
import { StaffThumbnail } from "./staff-thumbnail";
const product = "mobility" as const;
export function StaffBusinessPage() {
  const params = useParams({ strict: false }) as { businessId: string };
  return (
    <AuthSession>
      {(session) =>
        session.staff ? (
          <StaffShell>
            <BusinessRecord
              key={params.businessId}
              id={params.businessId}
              session={session}
            />
          </StaffShell>
        ) : (
          <p role="alert">Staff access required.</p>
        )
      }
    </AuthSession>
  );
}
function BusinessRecord({ id, session }: { id: string; session: Session }) {
  const { search } = useStaffNavigation();
  const tab = search.tab;
  const [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const query = useQuery({
    queryKey: ["business-profile", session.scope, true, id],
    queryFn: () =>
      businessRequest(
        `/staff/businesses/${id}/profile`,
        businessProfileResponse,
        session.getToken,
      ),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const business = query.data?.business;
  const participation = business?.products.find((p) => p.product === product);
  async function change() {
    if (!business || !reason.trim()) return;
    const status =
      participation?.status === "enabled" ? "suspended" : "enabled";
    if (
      !window.confirm(
        `${status === "suspended" ? "Suspend" : "Re-enable"} ${business.name}?`,
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      await businessRequest(
        `/staff/businesses/${id}/products/${product}/status`,
        z.unknown(),
        session.getToken,
        "POST",
        { status, reason, expectedVersion: business.version },
      );
      setReason("");
      await query.refetch();
      setMessage("Business participation updated.");
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not update participation.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <a className="button secondary" href="/staff?section=businesses">
        Back to businesses
      </a>
      {query.isPending && <p role="status">Loading business…</p>}
      {query.isError && (
        <p role="alert">
          {query.error.message}
          <Button onClick={() => void query.refetch()}>Retry</Button>
        </p>
      )}
      {business && (
        <>
          <header className="staff-business-heading">
            <div>
              <h2>{business.name}</h2>
              <p>
                {participation?.status} · {id}
              </p>
            </div>
            <div className="staff-card-actions">
              <a
                className="button secondary"
                href={`/businesses/${business.slug}`}
              >
                View storefront
              </a>
              <DeleteBusinessButton
                id={id}
                session={session}
                onDeleted={() =>
                  window.location.assign("/staff?section=businesses")
                }
              />
            </div>
          </header>
          <nav className="staff-business-tabs" aria-label="Business sections">
            {[
              ["profile", "Profile"],
              ["catalogue", "Fleet & services"],
              ["enquiries", "Enquiries"],
              ["billing", "Billing"],
              ["history", "History"],
            ].map(([key, label]) => (
              <a
                key={key}
                className={tab === key ? "button" : "button secondary"}
                aria-current={tab === key ? "page" : undefined}
                href={`/staff/businesses/${id}?tab=${key}`}
              >
                {label}
              </a>
            ))}
          </nav>
          <div key={`${id}:${tab}`} className="staff-business-content">
            {tab === "profile" && (
              <>
                <BusinessProfileEditor
                  businessId={id}
                  session={session}
                  staff
                  onSaved={() => void query.refetch()}
                />
                <section className="staff-participation">
                  <h3>Business participation</h3>
                  <p>
                    Participation, review, publication and billing remain
                    separate.
                  </p>
                  <label>
                    Reason
                    <textarea
                      value={reason}
                      maxLength={500}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                  <Button
                    variant="secondary"
                    disabled={busy || !reason.trim()}
                    onClick={() => void change()}
                  >
                    {participation?.status === "enabled"
                      ? "Suspend business"
                      : "Re-enable business"}
                  </Button>
                  {message && <p role="status">{message}</p>}
                </section>
              </>
            )}
            {tab === "catalogue" && <BusinessItems id={id} session={session} />}
            {tab === "enquiries" && (
              <EnquiryInbox
                session={session}
                product={product}
                businessId={id}
                staff
              />
            )}
            {tab === "billing" && (
              <BusinessBillingPanel businessId={id} session={session} staff />
            )}
            {tab === "history" && (
              <StaffAudit session={session} product={product} businessId={id} />
            )}
          </div>
        </>
      )}
    </>
  );
}
function BusinessItems({ id, session }: { id: string; session: Session }) {
  const [cursor, setCursor] = useState("");
  const query = useQuery({
    queryKey: ["staff-business-items", session.scope, id, cursor],
    queryFn: () =>
      businessRequest(
        `/staff/${product}/applications?${new URLSearchParams({ status: "all", businessId: id, ...(cursor ? { cursor } : {}) })}`,
        applicationPage,
        session.getToken,
      ),
    retry: false,
  });
  return (
    <>
      {query.isPending && <p role="status">Loading catalogue…</p>}
      {query.isError && (
        <p role="alert">
          {query.error.message}
          <Button onClick={() => void query.refetch()}>Retry</Button>
        </p>
      )}
      {query.data && !query.data.items.length && (
        <p>This business has no catalogue items yet.</p>
      )}
      <div className="staff-card-grid">
        {query.data?.items.map((item) => {
          const photo = item.media.find((p) => p.status === "uploaded"),
            name = String(
              item.payload["title"] || item.payload["name"] || "Listing",
            );
          return (
            <article className="staff-record-card" key={item.id}>
              <StaffThumbnail
                session={session}
                name={name}
                {...(photo
                  ? {
                      path: `/staff/${product}/applications/${item.id}/media/${photo.id}/read`,
                    }
                  : {})}
              />
              <div className="staff-card-content">
                <h3>{name}</h3>
                <p className="staff-card-status">
                  {item.status.replaceAll("_", " ")}
                </p>
                <a className="button" href={`/staff/listings/${item.id}`}>
                  Manage listing
                </a>
              </div>
            </article>
          );
        })}
      </div>
      <div className="staff-card-actions">
        {cursor && (
          <Button variant="secondary" onClick={() => setCursor("")}>
            First page
          </Button>
        )}
        {query.data?.nextCursor && (
          <Button onClick={() => setCursor(query.data!.nextCursor!)}>
            Next page
          </Button>
        )}
      </div>
    </>
  );
}
