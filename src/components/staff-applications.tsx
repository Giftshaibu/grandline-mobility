import { useBlocker } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { providerStatuses, staffLabel } from "../lib/staff-search";
import { Operations } from "./staff-rides";
import { liveRides } from "../lib/config";
import { StaffEnquiries, StaffOverview } from "./staff-inbox";
import { StaffShell } from "./staff-shell";
import { useStaffNavigation } from "./staff-navigation";
import { SiteImagesPanel } from "@grandline/ui/site-images";
import { DeleteListingButton } from "@grandline/ui/delete-listing";
import { apiBaseUrl } from "../lib/config";
import { StaffApplicationEditor } from "./staff-application-editor";
import { NotificationOperations } from "./notification-center";
import { OperatorControls } from "./operator-controls";
import { useEffect, useState } from "react";
import { z } from "zod";
import { AuthSession, type Session } from "./auth-session";
import {
  applicationPage,
  applicationResponse,
  businessRequest,
  type SavedApplication,
} from "../lib/business-api";
import { BusinessBillingPanel } from "./business-billing-panel";
import { liveMobility } from "../lib/config";
export function StaffApplications() {
  return liveMobility ? (
    <AuthSession>
      {(session) =>
        session.staff ? (
          <Workspace session={session} />
        ) : (
          <section className="wrap section" role="alert">
            <h1>Staff access required</h1>
            <p>
              Switch to an organization with an admin role to open this
              workspace.
            </p>
          </section>
        )
      }
    </AuthSession>
  ) : (
    <section className="wrap section">
      <h1>Mobility staff workspace</h1>
      <p>Staff integrations are not enabled on this deployment.</p>
    </section>
  );
}
export function Workspace({ session }: { session: Session }) {
  const { search, update } = useStaffNavigation();
  return (
    <StaffShell product="Mobility">
      {search.section === "overview" && (
        <StaffOverview session={session} product="mobility" />
      )}
      {search.section === "providers" && <StaffQueue session={session} />}
      {(search.section === "requests" || search.section === "bookings") && (
        <>
          <div className="staff-tabs" aria-label="Booking views">
            <button
              className="button secondary"
              aria-pressed={search.view === "enquiries"}
              onClick={() =>
                update({
                  view: "enquiries",
                  record: undefined,
                  status: undefined,
                  cursor: undefined,
                  q: undefined,
                })
              }
            >
              Marketplace enquiries
            </button>
            {liveRides && (
              <button
                className="button secondary"
                aria-pressed={search.view === "coordination"}
                onClick={() =>
                  update({
                    view: "coordination",
                    record: undefined,
                    status: "requested",
                    cursor: undefined,
                    q: undefined,
                  })
                }
              >
                Ride coordination
              </button>
            )}
          </div>
          {search.view === "coordination" ? (
            liveRides ? (
              <Operations session={session} />
            ) : (
              <p>
                Ride coordination is not enabled on this deployment. Marketplace
                enquiries remain available.
              </p>
            )
          ) : (
            <StaffEnquiries session={session} product="mobility" />
          )}
        </>
      )}
      {search.section === "settings" && (
        <>
          <section className="staff-panel">
            <SiteImagesPanel
              baseUrl={apiBaseUrl}
              app="mobility"
              getToken={session.getToken}
            />
          </section>
          <section className="staff-panel">
            <NotificationOperations session={session} />
          </section>
        </>
      )}
    </StaffShell>
  );
}
function StaffQueue({ session }: { session: Session }) {
  const { search, update } = useStaffNavigation();
  const client = useQueryClient();
  const status =
    providerStatuses.find((value) => value === search.status) ?? "pending";
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState(search.q ?? "");
  const [images, setImages] = useState<Record<string, string>>({});
  useBlocker({
    shouldBlockFn: () =>
      busy ||
      (editing &&
        !window.confirm(
          "Leave the listing editor? Unsaved changes will be lost.",
        )),
    enableBeforeUnload: editing || busy,
  });
  const detailKey = [
    "staff-provider",
    session.scope,
    "mobility",
    search.record,
  ];
  const queue = useQuery({
    queryKey: [
      "staff-providers",
      session.scope,
      "mobility",
      status,
      search.cursor,
    ],
    queryFn: () =>
      businessRequest(
        `/staff/mobility/applications?status=${status}${search.cursor ? `&cursor=${encodeURIComponent(search.cursor)}` : ""}`,
        applicationPage,
        session.getToken,
      ),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const detail = useQuery({
    queryKey: detailKey,
    queryFn: () =>
      businessRequest(
        `/staff/mobility/applications/${search.record}`,
        applicationResponse,
        session.getToken,
      ),
    enabled: Boolean(search.record),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const selected = detail.isError ? null : (detail.data?.application ?? null);
  const ready = !detail.isFetching;
  const items =
    queue.data?.items.filter((item) =>
      [item.payload["name"], item.slug, item.id]
        .join(" ")
        .toLowerCase()
        .includes((search.q ?? "").toLowerCase()),
    ) ?? [];
  const cursor = queue.data?.nextCursor;
  function setSelected(value: SavedApplication | null) {
    if (!value) update({ record: undefined });
    else client.setQueryData(detailKey, { application: value });
  }
  async function load() {
    await queue.refetch();
    await client.invalidateQueries({
      queryKey: ["staff-provider-preview", session.scope, "mobility"],
    });
  }
  useEffect(() => {
    setEditing(false);
    setReason("");
    setImages({});
    setMessage("");
  }, [search.record]);
  useEffect(() => {
    setDraft(search.q ?? "");
  }, [search.q]);
  async function act(action: string, decision?: string) {
    if (busy || !selected || !reason.trim()) return;
    if (
      action === "unpublish" &&
      !window.confirm(
        "Unpublish this provider profile? The reason will be recorded.",
      )
    )
      return;
    if (
      action === "force-publish" &&
      !window.confirm(
        "Approve and publish this listing with a fee exemption and any verified photos?",
      )
    )
      return;
    if (
      action === "revoke-exemption" &&
      !window.confirm("Remove the exemption and reapply the normal fee rules?")
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      const token = session.getToken;

      await businessRequest(
        `/staff/mobility/applications/${selected.id}/${action}`,
        z.unknown(),
        token,
        "POST",
        {
          expectedVersion: selected.version,
          reason,
          ...(decision ? { decision } : {}),
        },
      );
      setSelected(
        (
          await businessRequest(
            `/staff/mobility/applications/${selected.id}`,
            applicationResponse,
            token,
          )
        ).application,
      );
      await load();
      setReason("");
      setMessage(
        action === "force-publish"
          ? "Listing approved and published with a fee exemption."
          : action === "revoke-exemption"
            ? "Fee exemption removed."
            : action === "publish"
              ? "Published. Review and payment status are tracked separately."
              : action === "unpublish"
                ? "Profile unpublished."
                : "Review decision saved. Approval does not publish a profile.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The staff action failed. Refresh the application before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {!search.record && (
        <section className="staff-panel" aria-label="Provider applications">
          <h2>Provider applications</h2>
          <form
            className="staff-toolbar"
            onSubmit={(event) => {
              event.preventDefault();
              update({ q: draft || undefined });
            }}
          >
            <label>
              Application status
              <select
                value={status}
                onChange={(event) =>
                  update({
                    status: event.target.value as typeof status,
                    cursor: undefined,
                    q: undefined,
                  })
                }
              >
                {providerStatuses.map((value) => (
                  <option key={value} value={value}>
                    {staffLabel(value)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Search this page
              <input
                value={draft}
                maxLength={120}
                placeholder="Provider or reference"
                onChange={(event) => setDraft(event.target.value)}
              />
            </label>
            <button className="button secondary" type="submit">
              Search
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={queue.isFetching}
              onClick={() => void load()}
            >
              Refresh queue
            </button>
          </form>
          {queue.isPending && <p role="status">Loading providers…</p>}
          {queue.isError && (
            <div role="alert">
              <p>Provider queue could not load. {queue.error.message}</p>
              <button className="button secondary" onClick={() => void load()}>
                Retry provider queue
              </button>
            </div>
          )}
          {queue.data && !queue.isError && (
            <>
              {!items.length && (
                <p>
                  {search.q
                    ? "No matching providers on this page."
                    : "No providers in this queue."}
                </p>
              )}
              <ul className="staff-list">
                {items.map((application) => (
                  <li className="staff-row" key={application.id}>
                    <div>
                      <h3>
                        {String(
                          application.payload["name"] || "Untitled provider",
                        )}
                      </h3>
                      <p className="staff-reference">
                        {application.slug ?? application.id}
                      </p>
                      <span className="staff-status">
                        {staffLabel(application.status)}
                      </span>
                    </div>
                    <button
                      className="button secondary"
                      onClick={() => update({ record: application.id })}
                    >
                      Review provider
                    </button>
                    <DeleteListingButton
                      baseUrl={apiBaseUrl}
                      kind="mobility"
                      id={application.id}
                      reference={application.slug ?? application.id}
                      title={String(
                        application.payload["name"] ||
                          application.slug ||
                          application.id,
                      )}
                      getToken={session.getToken}
                      onDeleted={() => {
                        void load();
                      }}
                    />
                  </li>
                ))}
              </ul>
              <div className="staff-toolbar">
                {search.cursor && (
                  <button
                    className="button secondary"
                    onClick={() => update({ cursor: undefined })}
                  >
                    First page
                  </button>
                )}
                {cursor && (
                  <button
                    className="button secondary"
                    onClick={() => update({ cursor })}
                  >
                    Next page
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      )}
      {search.record && (
        <>
          <button
            className="button secondary"
            onClick={() => update({ record: undefined })}
          >
            Back to providers
          </button>
          <button
            className="button secondary"
            disabled={busy || editing || detail.isFetching}
            onClick={() => void detail.refetch()}
          >
            Refresh provider
          </button>
          {detail.isPending && <p role="status">Loading provider details…</p>}
          {detail.isError && (
            <div role="alert">
              <p>
                This provider could not load or is no longer accessible.{" "}
                {detail.error.message}
              </p>
              <button
                className="button secondary"
                onClick={() => void detail.refetch()}
              >
                Retry provider details
              </button>
            </div>
          )}
        </>
      )}
      {selected && (
        <>
          {["bike-operator", "taxi-operator"].includes(
            String(selected.payload["type"]),
          ) && (
            <OperatorControls
              key={selected.id + selected.version}
              id={selected.id}
              session={session}
            />
          )}
          <article className="review-panel">
            <h2>{String(selected.payload["name"] || "Application details")}</h2>
            <p className="staff-reference">{selected.slug ?? selected.id}</p>
            <span className="staff-status">{staffLabel(selected.status)}</span>
            <p>
              Publication:{" "}
              {selected.publication?.published ? "Published" : "Not published"}.
              Review approval does not confirm payment or availability.
            </p>
            <DeleteListingButton
              baseUrl={apiBaseUrl}
              kind="mobility"
              id={selected.id}
              reference={selected.slug ?? selected.id}
              title={String(
                selected.payload["name"] || selected.slug || selected.id,
              )}
              getToken={session.getToken}
              onDeleted={() => {
                setSelected(null);
                void load();
              }}
            />
            <dl className="facts">
              {Object.entries(selected.payload)
                .filter(([key]) => key !== "offerings")
                .map(([key, value]) => (
                  <div key={key}>
                    <dt>
                      {staffLabel(key.replace(/([a-z])([A-Z])/g, "$1 $2"))}
                    </dt>
                    <dd>
                      {Array.isArray(value) ? value.join(", ") : String(value)}
                    </dd>
                  </div>
                ))}
            </dl>
            <h3>Application photos</h3>
            {selected.media.map((media) => (
              <div key={media.id}>
                <p>
                  {media.originalFilename} Ã‚Â· {media.status}
                </p>
                {images[media.id] ? (
                  <img
                    src={images[media.id]}
                    alt={media.originalFilename}
                    className="detail-image"
                    loading="lazy"
                    onError={() => {
                      setImages((previous) => {
                        const next = { ...previous };
                        delete next[media.id];
                        return next;
                      });
                      setMessage(
                        "Photo preview failed. Use View private photo to retry.",
                      );
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="text-action"
                    disabled={busy || media.status !== "uploaded"}
                    onClick={() => {
                      void (async () => {
                        try {
                          const token = session.getToken;

                          const image = await businessRequest(
                            `/staff/mobility/applications/${selected.id}/media/${media.id}/read`,
                            z.object({ url: z.string().url() }),
                            token,
                          );
                          setImages((previous) => ({
                            ...previous,
                            [media.id]: image.url,
                          }));
                        } catch (error) {
                          setMessage(
                            error instanceof Error
                              ? error.message
                              : "Photo unavailable.",
                          );
                        }
                      })();
                    }}
                  >
                    View private photo
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="button secondary"
              disabled={busy || detail.isFetching}
              onClick={() => {
                if (
                  !editing ||
                  window.confirm(
                    "Close the editor and discard unsaved changes?",
                  )
                )
                  setEditing((value) => !value);
              }}
            >
              {editing ? "Close editor" : "Edit listing"}
            </button>
            {editing && (
              <StaffApplicationEditor
                key={`${selected.id}:${selected.version}`}
                application={selected}
                session={session}
                onSaved={(updated) => {
                  setSelected(updated);
                  setEditing(false);
                  void load();
                  setMessage("Listing changes saved.");
                }}
              />
            )}
            <fieldset disabled={!ready || busy}>
              <label>
                Decision / publication reason
                <textarea
                  maxLength={500}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
              <div className="application-actions">
                {selected.status === "pending" &&
                  (
                    [
                      ["approve", "Approve application"],
                      ["request_changes", "Request changes"],
                      ["reject", "Reject application"],
                    ] as const
                  ).map(([decision, label]) => (
                    <button
                      type="button"
                      className={
                        decision === "approve" ? "button" : "button secondary"
                      }
                      disabled={!reason.trim()}
                      key={decision}
                      onClick={() => void act("review", decision)}
                    >
                      {label}
                    </button>
                  ))}
                {selected.status === "approved" && (
                  <button
                    type="button"
                    className="button"
                    disabled={!reason.trim()}
                    onClick={() => void act("publish")}
                  >
                    Publish after payment checks
                  </button>
                )}
                <button
                  type="button"
                  className="button secondary"
                  disabled={!reason.trim() || !selected.publication?.published}
                  onClick={() => void act("unpublish")}
                >
                  Unpublish existing profile
                </button>
              </div>
              {selected.status !== "rejected" &&
                selected.publication?.published !== false &&
                !selected.publication?.feeExempt && (
                  <button
                    type="button"
                    className="button secondary"
                    disabled={!reason.trim()}
                    onClick={() => void act("force-publish")}
                  >
                    Force approve and publish
                  </button>
                )}
              {selected.publication?.feeExempt && (
                <button
                  type="button"
                  className="button secondary"
                  disabled={!reason.trim()}
                  onClick={() => void act("revoke-exemption")}
                >
                  Revoke fee exemption
                </button>
              )}
            </fieldset>
            <details>
              <summary>Application audit history</summary>
              {selected.events.map((event, index) => (
                <p key={index}>
                  {event.action} Ã‚Â· {event.reason || ""} Ã‚Â·{" "}
                  {new Date(event.createdAt).toLocaleString("en-GB", {
                    timeZone: "Africa/Blantyre",
                  })}
                </p>
              ))}
            </details>
          </article>
          <details className="staff-panel">
            <summary>Billing and payments</summary>
            <BusinessBillingPanel
              key={selected.businessId}
              businessId={selected.businessId}
              session={session}
              staff
            />{" "}
          </details>
        </>
      )}
      {busy && <p role="status">Loading staff workspaceÃ¢â‚¬Â¦</p>}
      {message && <p role="status">{message}</p>}
    </>
  );
}
