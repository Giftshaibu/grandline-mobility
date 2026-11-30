import { createFileRoute } from "@tanstack/react-router";
import { StaffApplications } from "../components/staff-applications";
import { parseStaffSearch } from "../lib/staff-search";
export const Route = createFileRoute("/staff-rides")({
  validateSearch: (value) =>
    parseStaffSearch({ ...value, section: "bookings", view: "coordination" }),
  head: () => ({
    meta: [
      { title: "Ride operations | Grandline Mobility" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: StaffApplications,
});
