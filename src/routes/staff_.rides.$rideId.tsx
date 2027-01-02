import { createFileRoute } from "@tanstack/react-router";
import { StaffApplications } from "../components/staff-applications";
import { parseStaffSearch } from "../lib/staff-search";
export const Route = createFileRoute("/staff_/rides/$rideId")({
  validateSearch: parseStaffSearch,
  head: () => ({ meta: [{ name: "robots", content: "noindex,nofollow" }] }),
  component: StaffApplications,
});
