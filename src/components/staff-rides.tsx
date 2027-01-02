import { RecordHeader, RecordRefresh, DetailFacts } from "@grandline/ui";
import { RideFacts } from "./ride-record";
import { Link, useBlocker } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "./auth-session";
import { businessRequest } from "../lib/business-api";
import { ridePage, rideResponse, malawiTime, type Ride } from "../lib/ride-api";
import { StaffRideAssignment } from "./staff-ride-assignment";
import { rideStatuses, staffLabel } from "../lib/staff-search";
import { useStaffNavigation } from "./staff-navigation";
export function Operations({ session }: { session: Session }) {
  const { search, update } = useStaffNavigation();
  const client = useQueryClient();
  const status =
    rideStatuses.find((value) => value === search.status) ?? "requested";
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [draft, setDraft] = useState(search.q ?? "");
  useBlocker({
    shouldBlockFn: () =>
      busy ||
      (Boolean(reason.trim()) &&
        !window.confirm("Leave this request and discard the unsaved action?")),
    enableBeforeUnload: busy || Boolean(reason.trim()),
  });
  const detailKey = ["staff-ride", session.scope, search.record];
  const queue = useQuery({
    queryKey: ["staff-rides", session.scope, status, search.cursor],
    queryFn: () =>
      businessRequest(
        `/staff/rides?status=${status}${search.cursor ? `&cursor=${encodeURIComponent(search.cursor)}` : ""}`,
        ridePage,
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
        `/staff/rides/${search.record}`,
        rideResponse,
        session.getToken,
      ),
    enabled: Boolean(search.record),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const selected = detail.isError ? null : (detail.data?.ride ?? null);
  const ready = !detail.isFetching;
  const items =
    queue.data?.items.filter((ride) =>
      [
        ride.id,
        ride.contactName,
        ride.phone,
        ride.pickup.address,
        ride.destination.address,
        ride.assignment?.vehicleLabel,
        ride.assignment?.driverName,
      ]
        .join(" ")
        .toLowerCase()
        .includes((search.q ?? "").toLowerCase()),
    ) ?? [];
  function setSelected(ride: Ride) {
    client.setQueryData(detailKey, { ride });
  }
  async function token() {
    const value = await session.getToken({ skipCache: true });
    if (!value) throw new Error("Sign in again.");
    return value;
  }
  useEffect(() => {
    setReason("");
    setMessage("");
  }, [search.record]);
  useEffect(() => {
    setDraft(search.q ?? "");
  }, [search.q]);
  async function act(action: string, body: Record<string, unknown>) {
    if (busy || !selected || !reason.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await businessRequest(
        `/staff/rides/${selected.id}/${action}`,
        rideResponse,
        session.getToken,
        "POST",
        { ...body, expectedVersion: selected.version, reason },
      );
      setSelected(result.ride);
      await queue.refetch();
      setReason("");
      setMessage("Saved. The current request state is shown below.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Action not confirmed. Refresh before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  const can = (states: string[]) =>
    !!selected && states.includes(selected.status);
  return (
    <>
      {!search.record && (
        <section className="staff-panel" aria-label="Ride coordination">
          <form
            className="staff-toolbar"
            onSubmit={(event) => {
              event.preventDefault();
              update({ q: draft || undefined });
            }}
          >
            <label>
              Request status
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
                {rideStatuses.map((value) => (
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
                placeholder="Reference, customer or route"
                onChange={(event) => setDraft(event.target.value)}
              />
            </label>
            <button className="button secondary" type="submit">
              Search
            </button>
            <RecordRefresh
              label="Refresh requests"
              disabled={queue.isFetching}
              onRefresh={() => void queue.refetch()}
            />
          </form>
          {queue.isPending && <p role="status">Loading ride requests…</p>}
          {queue.isError && (
            <div role="alert">
              <p>Ride requests could not load. {queue.error.message}</p>
              <button
                className="button secondary"
                onClick={() => void queue.refetch()}
              >
                Retry requests
              </button>
            </div>
          )}
          {queue.data && !queue.isError && (
            <>
              {!items.length && (
                <p>
                  {search.q
                    ? "No matching requests on this page."
                    : "No requests in this queue."}
                </p>
              )}
              <div className="staff-card-grid">
                {items.map((ride) => (
                  <article
                    className="staff-record-card staff-card-content"
                    key={ride.id}
                  >
                    <h3>{ride.pickup.address}</h3>
                    <p>To {ride.destination.address}</p>
                    <p className="staff-card-status">
                      {staffLabel(ride.status)}
                    </p>
                    <p>
                      {staffLabel(ride.kind)} · {malawiTime(ride.createdAt)}
                    </p>
                    <a className="button" href={`/staff/rides/${ride.id}`}>
                      Manage ride
                    </a>
                  </article>
                ))}
              </div>
              <div className="grandline-record-pages">
                {search.cursor && (
                  <button
                    className="button secondary"
                    onClick={() => update({ cursor: undefined })}
                  >
                    First page
                  </button>
                )}
                {queue.data.nextCursor && (
                  <button
                    className="button secondary"
                    onClick={() =>
                      update({ cursor: queue.data.nextCursor ?? undefined })
                    }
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
          <RecordHeader
            back={
              <Link
                to="/staff"
                aria-label="Back to ride requests"
                search={{ ...search, record: undefined }}
              >
                Back to ride requests
              </Link>
            }
            refreshLabel="Refresh selected request"
            disabled={busy || detail.isFetching}
            onRefresh={() => void detail.refetch()}
          />
          {detail.isPending && <p role="status">Loading request details…</p>}
          {detail.isError && (
            <div role="alert">
              <p>
                This request could not load or is no longer accessible.{" "}
                {detail.error.message}
              </p>
              <button
                className="button secondary"
                onClick={() => void detail.refetch()}
              >
                Retry request details
              </button>
            </div>
          )}
        </>
      )}
      {selected && (
        <article className="review-panel ride-review">
          <h2>{staffLabel(selected.kind)} request</h2>
          <span className="staff-status">{staffLabel(selected.status)}</span>
          <RideFacts ride={selected} />
          <DetailFacts
            items={[
              ["Customer", selected.contactName],
              ["Phone", <a href={"tel:" + selected.phone}>{selected.phone}</a>],
            ]}
          />
          {selected.quote && (
            <DetailFacts
              items={[
                [
                  "Current fare",
                  "MK " + selected.quote.amount.toLocaleString("en-MW"),
                ],
                ["Includes", selected.quote.inclusions],
                selected.quote.acceptedAt
                  ? ["Accepted", malawiTime(selected.quote.acceptedAt)]
                  : ["Quote expiry", malawiTime(selected.quote.expiresAt)],
              ]}
            />
          )}
          <p>Payment is arranged offline.</p>
          {selected.assignment && (
            <section>
              <h3>Confirmed assignment</h3>
              <DetailFacts
                items={[
                  [
                    "Vehicle",
                    selected.assignment.vehicleLabel +
                      " · " +
                      selected.assignment.registration,
                  ],
                  ["Driver", selected.assignment.driverName],
                  [
                    "Driver phone",
                    <a href={"tel:" + selected.assignment.driverPhone}>
                      {selected.assignment.driverPhone}
                    </a>,
                  ],
                  [
                    "Operational window",
                    malawiTime(selected.assignment.startsAt) +
                      " – " +
                      malawiTime(selected.assignment.endsAt),
                  ],
                ]}
              />
            </section>
          )}
          {!can(["completed", "cancelled"]) && (
            <fieldset
              className="grandline-record-decisions"
              disabled={!ready || busy}
            >
              <label>
                Staff action reason
                <textarea
                  value={reason}
                  maxLength={500}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
              {can(["requested"]) && (
                <button
                  type="button"
                  className="button secondary"
                  disabled={!reason.trim()}
                  onClick={() =>
                    void act("status", { status: "availability-check" })
                  }
                >
                  Begin availability check
                </button>
              )}
              {can([
                "requested",
                "availability-check",
                "quoted",
                "accepted",
              ]) && (
                <details open={!selected.quote}>
                  <summary>
                    {selected.quote
                      ? "Replace fare quote"
                      : "Manual fare quote"}
                  </summary>
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      void act("quote", {
                        amount: Number(form.get("amount")),
                        inclusions: form.get("inclusions"),
                      });
                    }}
                  >
                    <label>
                      Fare in whole MWK
                      <input
                        name="amount"
                        type="number"
                        min={1}
                        max={2147483647}
                        required
                      />
                    </label>
                    <label>
                      Fare inclusions
                      <textarea name="inclusions" required maxLength={2000} />
                    </label>
                    <p>
                      A new quote replaces the previous quote and requires
                      customer acceptance.
                    </p>
                    <button
                      type="submit"
                      className="button"
                      disabled={!reason.trim()}
                    >
                      Issue fare quote
                    </button>
                  </form>
                </details>
              )}
              {can(["accepted"]) && selected.quote?.acceptedAt && (
                <StaffRideAssignment
                  key={selected.id + ":" + selected.version}
                  ride={selected}
                  reason={reason}
                  token={token}
                  act={act}
                  setMessage={setMessage}
                />
              )}
              {can(["assigned"]) && (
                <button
                  type="button"
                  className="button"
                  disabled={!reason.trim()}
                  onClick={() => void act("status", { status: "in-progress" })}
                >
                  Record trip started
                </button>
              )}
              {can(["in-progress"]) && (
                <button
                  type="button"
                  className="button"
                  disabled={!reason.trim()}
                  onClick={() => void act("status", { status: "completed" })}
                >
                  Record trip completed
                </button>
              )}
            </fieldset>
          )}
          <details>
            <summary>Request activity</summary>
            {selected.events.map((event, index) => (
              <p key={index}>
                {staffLabel(event.action)} · {malawiTime(event.createdAt)}
              </p>
            ))}
          </details>
          {can([
            "requested",
            "availability-check",
            "quoted",
            "accepted",
            "assigned",
            "in-progress",
          ]) && (
            <div className="grandline-record-danger">
              <button
                type="button"
                className="text-action"
                disabled={!ready || busy || !reason.trim()}
                onClick={() => {
                  if (
                    window.confirm(
                      "Cancel this request? The reason will be recorded.",
                    )
                  )
                    void act("status", { status: "cancelled" });
                }}
              >
                Record cancellation
              </button>
            </div>
          )}
        </article>
      )}
      {message && <p role="status">{message}</p>}
    </>
  );
}
