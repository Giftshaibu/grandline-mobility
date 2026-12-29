import { StaffWorkspace } from "@grandline/ui";
import { RideRow } from "./ride-record";
import { useEffect, useState } from "react";
import { AuthSession, type Session } from "./auth-session";
import { businessRequest } from "../lib/business-api";
import { liveRides } from "../lib/config";
import { rideCapability, ridePage, type Ride } from "../lib/ride-api";
export function MyRides() {
  return (
    <StaffWorkspace personal>
      <section className="staff-workspace">
        <h1 className="mb-7 font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
          My ride requests
        </h1>
        <p>
          <a href="/ride">Plan a bike, Kabaza or taxi journey</a>
        </p>
        {liveRides ? (
          <AuthSession>
            {(session) => <Requests session={session} />}
          </AuthSession>
        ) : (
          <p>Saved ride requests are not enabled on this deployment.</p>
        )}
      </section>
    </StaffWorkspace>
  );
}
function Requests({ session }: { session: Session }) {
  const [items, setItems] = useState<Ride[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function load(next?: string) {
    setBusy(true);
    setError("");
    try {
      if (!(await rideCapability()))
        throw new Error("Ride requests are not enabled yet.");
      const token = await session.getToken();
      if (!token) throw new Error("Sign in again.");
      const page = await businessRequest(
        `/rides${next ? `?cursor=${encodeURIComponent(next)}` : ""}`,
        ridePage,
        token,
      );
      setItems((current) => (next ? [...current, ...page.items] : page.items));
      setCursor(page.nextCursor);
    } catch (value) {
      setError(
        value instanceof Error
          ? value.message
          : "Your requests could not load.",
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
      <button
        type="button"
        className="button secondary"
        disabled={busy}
        onClick={() => void load()}
      >
        Refresh requests
      </button>
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">Loading requests…</p>}
      {!busy && !error && !items.length && (
        <p>
          No requests yet. Prepare a journey and request a staff quote when
          ready.
        </p>
      )}
      <ul className="grandline-record-list">
        {items.map((ride) => (
          <li key={ride.id}>
            <a href={`/ride?type=${ride.kind}&request=${ride.id}`}>
              <RideRow ride={ride} />
            </a>
          </li>
        ))}
      </ul>
      {cursor && (
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={() => void load(cursor)}
        >
          Load more requests
        </button>
      )}
    </>
  );
}
