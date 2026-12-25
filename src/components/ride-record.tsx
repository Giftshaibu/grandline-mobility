import { DetailFacts, RecordRow } from "@grandline/ui";
import { malawiTime, type Ride, type RideLocation } from "../lib/ride-api";
import { staffLabel } from "../lib/staff-search";

export function RideRow({ ride }: { ride: Ride }) {
  return (
    <RecordRow
      title={
        <>
          {ride.pickup.address} → {ride.destination.address}
        </>
      }
      meta={
        <>
          {staffLabel(ride.kind)} ·{" "}
          {ride.scheduledAt
            ? malawiTime(ride.scheduledAt)
            : "Requested " + malawiTime(ride.createdAt)}
        </>
      }
      status={staffLabel(ride.status)}
    />
  );
}

function place(location: RideLocation) {
  return [location.address, location.landmark].filter(Boolean).join(" · ");
}

export function RideFacts({ ride }: { ride: Ride }) {
  return (
    <DetailFacts
      items={[
        ["Pickup", place(ride.pickup)],
        ["Destination", place(ride.destination)],
        [
          "Pickup time",
          ride.scheduledAt
            ? malawiTime(ride.scheduledAt) + " (Malawi time)"
            : "Immediate pickup requested",
        ],
        [
          "Ride",
          <>
            {staffLabel(ride.kind)} · {ride.passengers} passenger
            {ride.passengers === 1 ? "" : "s"}
          </>,
        ],
        Boolean(ride.notes) && ["Notes", ride.notes],
        ["Requested", malawiTime(ride.createdAt)],
        ["Reference", ride.id],
      ]}
    />
  );
}
