import { createFileRoute } from "@tanstack/react-router";
import { StaffBusinessPage } from "../components/staff-business-page";
import { parseStaffSearch } from "../lib/staff-search";
export const Route = createFileRoute("/staff_/businesses/$businessId")({
  validateSearch: parseStaffSearch,
  head: () => ({ meta: [{ name: "robots", content: "noindex,nofollow" }] }),
  component: StaffBusinessPage,
});
