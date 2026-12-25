import { useState } from "react";
import { z } from "zod";
import { businessRequest } from "../lib/business-api";
import { malawiToUtc } from "../lib/ride-draft";
import type { Ride } from "../lib/ride-api";

const resources = z.object({
  drivers: z.array(
    z.object({ id: z.string(), name: z.string(), status: z.string() }),
  ),
  vehicles: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      status: z.string(),
      kind: z.string(),
      passengers: z.number(),
    }),
  ),
});

export function StaffRideAssignment({
  ride,
  reason,
  token,
  act,
  setMessage,
}: {
  ride: Ride;
  reason: string;
  token: () => Promise<string>;
  act: (action: string, body: Record<string, unknown>) => Promise<void>;
  setMessage: (message: string) => void;
}) {
  const [applicationId, setApplicationId] = useState("");
  const [loading, setLoading] = useState(false);
  const [eligible, setEligible] = useState<z.infer<typeof resources> | null>(
    null,
  );
  async function loadResources() {
    setMessage("");
    setEligible(null);
    if (!z.string().uuid().safeParse(applicationId).success) {
      setMessage("Enter a valid operator application ID.");
      return;
    }
    setLoading(true);
    try {
      const result = await businessRequest(
        "/staff/rides/resources/" + applicationId,
        resources,
        await token(),
      );
      setEligible({
        drivers: result.drivers.filter((row) => row.status === "approved"),
        vehicles: result.vehicles.filter(
          (row) =>
            row.status === "approved" &&
            row.kind === ride.kind &&
            row.passengers >= ride.passengers,
        ),
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Resources unavailable.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <h3>Assign an approved driver and vehicle</h3>
      <label>
        Approved operator application ID
        <input
          value={applicationId}
          disabled={loading}
          onChange={(event) => {
            setEligible(null);
            setApplicationId(event.target.value.trim());
          }}
        />
      </label>
      <button
        type="button"
        className="button secondary"
        disabled={loading}
        onClick={() => void loadResources()}
      >
        Load operator resources
      </button>
      {eligible &&
        (!eligible.drivers.length || !eligible.vehicles.length ? (
          <p role="status">
            No eligible driver and vehicle pair for this request.
          </p>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              try {
                const form = new FormData(event.currentTarget);
                void act("assign", {
                  driverId: form.get("driverId"),
                  vehicleId: form.get("vehicleId"),
                  startsAt: malawiToUtc(String(form.get("startsAt"))),
                  endsAt: malawiToUtc(String(form.get("endsAt"))),
                });
              } catch (error) {
                setMessage(String(error));
              }
            }}
          >
            <label>
              Driver
              <select name="driverId" required>
                <option value="">Choose an approved driver</option>
                {eligible.drivers.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Vehicle
              <select name="vehicleId" required>
                <option value="">Choose an approved vehicle</option>
                {eligible.vehicles.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Operational window starts (Malawi time)
              <input name="startsAt" type="datetime-local" required />
            </label>
            <label>
              Operational window ends (Malawi time)
              <input name="endsAt" type="datetime-local" required />
            </label>
            <p>
              The window must include pickup and reserve enough time to prevent
              conflicting assignments. It is not a promised arrival time.
            </p>
            <button type="submit" className="button" disabled={!reason.trim()}>
              Confirm assignment
            </button>
          </form>
        ))}
    </>
  );
}
