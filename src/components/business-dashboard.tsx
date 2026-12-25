import { OwnerListingActions } from "./owner-listing-actions";
import { NotificationInbox, EnquiryInbox } from "./notification-center";
import { useEffect, useState } from "react";
import {
  applicationPage,
  businessRequest,
  type SavedApplication,
} from "../lib/business-api";
import { AuthSession, type Session } from "./auth-session";
import { BusinessBillingPanel } from "./business-billing-panel";
import { liveMobility } from "../lib/config";
import { AccountTabs } from "@grandline/ui/account";
const statusLabel: Record<string, string> = {
  draft: "Draft",
  changes_requested: "Changes requested",
  pending: "In review",
  approved: "Approved",
  rejected: "Not approved",
};
export function BusinessDashboard() {
  return (
    <section className="wrap section">
      <div className="owner-heading">
        <h1 className="directory-title">My listings</h1>
        {liveMobility && (
          <a className="button" href="/list">
            List your offering
          </a>
        )}
      </div>
      {liveMobility ? (
        <AuthSession>
          {(session) => (
            <AccountTabs
              path="/my-businesses"
              tabs={[
                {
                  id: "listings",
                  label: "Listings",
                  content: <OwnerApplications session={session} />,
                },
                {
                  id: "enquiries",
                  label: "Enquiries",
                  content: (
                    <EnquiryInbox session={session} product="mobility" />
                  ),
                },
                {
                  id: "notifications",
                  label: "Notifications",
                  content: <NotificationInbox session={session} />,
                },
              ]}
            />
          )}
        </AuthSession>
      ) : (
        <p>Listing management is not available right now.</p>
      )}
    </section>
  );
}
function OwnerApplications({ session }: { session: Session }) {
  const [applications, setApplications] = useState<SavedApplication[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function load(next?: string) {
    setBusy(true);
    setMessage("");
    try {
      const token = await session.getToken();
      if (!token) throw new Error("Sign in again.");
      const page = await businessRequest(
        `/mobility/applications${next ? `?cursor=${encodeURIComponent(next)}` : ""}`,
        applicationPage,
        token,
      );
      setApplications((previous) =>
        next ? [...previous, ...page.items] : page.items,
      );
      setCursor(page.nextCursor);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Applications could not load.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <>
      {message && (
        <p role="alert">
          {message}{" "}
          <button
            type="button"
            className="text-action"
            disabled={busy}
            onClick={() => void load()}
          >
            Retry
          </button>
        </p>
      )}
      {!busy && !message && !applications.length && (
        <p>No listings yet.</p>
      )}
      <ul className="owner-list">
        {applications.map((application) => {
          const name =
            typeof application.payload["name"] === "string" &&
            application.payload["name"]
              ? application.payload["name"]
              : "Untitled listing";
          const reason =
            application.status === "changes_requested" ||
            application.status === "rejected"
              ? application.events.find((event) => event.reason)?.reason
              : undefined;
          return (
            <li className="owner-row" key={application.id}>
              <div className="owner-row-main">
                <h2>
                  {application.publication?.published ? (
                    <a
                      href={`/${String(application.publication.kind ?? application.payload["type"])}/${encodeURIComponent(application.publication.slug)}`}
                    >
                      {name}
                    </a>
                  ) : (
                    name
                  )}
                </h2>
                <p className="staff-muted">
                  {statusLabel[application.status] ?? application.status}
                  {application.publication?.published ? " · Live" : ""}
                </p>
                {reason && <p className="field-hint">{reason}</p>}
              </div>
              <div className="owner-row-actions">
                <OwnerListingActions
                  application={application}
                  session={session}
                  product="mobility"
                  editPath={`/list?application=${encodeURIComponent(application.id)}`}
                  onChanged={(updated) =>
                    setApplications((items) =>
                      items.map((item) =>
                        item.id === updated.id ? updated : item,
                      ),
                    )
                  }
                />
                <button
                  type="button"
                  className="text-action"
                  aria-expanded={selected === application.businessId}
                  onClick={() =>
                    setSelected((current) =>
                      current === application.businessId
                        ? ""
                        : application.businessId,
                    )
                  }
                >
                  Billing
                </button>
              </div>
              {selected === application.businessId && (
                <BusinessBillingPanel
                  key={selected}
                  businessId={selected}
                  session={session}
                />
              )}
            </li>
          );
        })}
      </ul>
      {cursor && (
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={() => void load(cursor)}
        >
          Load more
        </button>
      )}
      {busy && <p role="status">Loading your listings…</p>}
      {session.staff && (
        <p>
          <a href="/staff">Staff workspace</a>
        </p>
      )}
    </>
  );
}
